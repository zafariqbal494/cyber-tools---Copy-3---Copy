import { getDbPool } from './config/db-helper.js';
import fs from 'fs';
import path from 'path';

// Test script to diagnose issues with helpful votes for admin-created reviews
async function debugHelpfulVotes() {
  try {
    console.log('Starting helpful votes debug script...');
    const pool = await getDbPool();

    // 1. First, let's check the database structure
    console.log('\n--- Checking database structure ---');
    
    // Check if review_helpful table exists and its structure
    const [tables] = await pool.query(`SHOW TABLES LIKE 'review_helpful'`);
    if (tables.length === 0) {
      console.error('ERROR: review_helpful table does not exist!');
      return;
    }
    
    console.log('✅ review_helpful table exists');
    
    // Check the table structure
    const [columns] = await pool.query(`DESCRIBE review_helpful`);
    console.log('Table structure:');
    columns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''} ${col.Key === 'PRI' ? 'PRIMARY KEY' : ''}`);
    });
    
    // 2. Get a course and user for testing
    console.log('\n--- Getting test data ---');
    
    // Get first course
    const [courses] = await pool.query(`SELECT id, name FROM products WHERE type = 'course' LIMIT 1`);
    if (courses.length === 0) {
      console.error('ERROR: No courses found for testing');
      return;
    }
    const course = courses[0];
    console.log(`Using course: ID=${course.id}, Name="${course.name}"`);
    
    // Get user for review author
    const [users] = await pool.query(`SELECT id, email FROM users LIMIT 1`);
    if (users.length === 0) {
      console.error('ERROR: No users found for testing');
      return;
    }
    const user = users[0];
    console.log(`Using author: ID=${user.id}, Email="${user.email}"`);
    
    // 3. Create a test review
    console.log('\n--- Creating test review ---');
    
    const reviewContent = `Debug Test Review - ${new Date().toISOString()}`;
    const [reviewResult] = await pool.query(
      `INSERT INTO course_reviews (course_id, user_id, content, rating, status) VALUES (?, ?, ?, ?, ?)`,
      [course.id, user.id, reviewContent, 5, 'active']
    );
    
    const reviewId = reviewResult.insertId;
    console.log(`✅ Created review with ID=${reviewId}`);
    
    // 4. Get users for helpful votes (excluding the review author)
    console.log('\n--- Adding helpful votes ---');
    
    const helpfulCount = 3; // Number of helpful votes to add
    
    const [voteUsers] = await pool.query(
      `SELECT id FROM users WHERE id != ? LIMIT ?`,
      [user.id, helpfulCount]
    );
    
    if (voteUsers.length === 0) {
      console.log('No users available for helpful votes, creating some...');
      
      // Create users for voting
      for (let i = 0; i < helpfulCount; i++) {
        const [newUser] = await pool.query(
          `INSERT INTO users (email, password, name) VALUES (?, ?, ?)`,
          [`test_voter${i}@example.com`, 'password123', `Test Voter ${i}`]
        );
        voteUsers.push({ id: newUser.insertId });
      }
    }
    
    console.log(`Found ${voteUsers.length} users for helpful votes`);
    
    // 5. Add helpful votes directly (bypassing the transaction logic in controller)
    for (const voteUser of voteUsers) {
      try {
        await pool.query(
          `INSERT INTO review_helpful (review_id, user_id) VALUES (?, ?)`,
          [reviewId, voteUser.id]
        );
        console.log(`✅ Added helpful vote from user ID=${voteUser.id}`);
      } catch (err) {
        console.error(`❌ Failed to add vote from user ID=${voteUser.id}: ${err.message}`);
      }
    }
    
    // 6. Verify the votes were saved
    console.log('\n--- Verifying helpful votes ---');
    
    const [votes] = await pool.query(
      `SELECT COUNT(*) as count FROM review_helpful WHERE review_id = ?`,
      [reviewId]
    );
    
    console.log(`Found ${votes[0].count} helpful votes for review ID=${reviewId}`);
    
    // 7. Check if the review is fetched correctly with its helpful count
    const [reviewWithVotes] = await pool.query(`
      SELECT 
        r.id,
        r.content,
        COALESCE(
          (SELECT COUNT(*) FROM review_helpful WHERE review_id = r.id), 
          0
        ) as helpful_count
      FROM course_reviews r
      WHERE r.id = ?
    `, [reviewId]);
    
    console.log('\nReview with votes from database:');
    console.log(reviewWithVotes[0]);
    
    // 8. Test the transaction approach used in the controller
    console.log('\n--- Testing transaction approach ---');
    
    // Create another test review
    const [reviewResult2] = await pool.query(
      `INSERT INTO course_reviews (course_id, user_id, content, rating, status) VALUES (?, ?, ?, ?, ?)`,
      [course.id, user.id, `Transaction Test Review - ${new Date().toISOString()}`, 4, 'active']
    );
    
    const reviewId2 = reviewResult2.insertId;
    console.log(`✅ Created second review with ID=${reviewId2}`);
    
    // Use a transaction to add helpful votes (similar to controller code)
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // Create temporary table for helpful votes
      await connection.query(`
        CREATE TEMPORARY TABLE temp_helpful (
          review_id INT,
          user_id INT,
          PRIMARY KEY (review_id, user_id)
        )
      `);
      
      // Insert into temporary table
      for (const voteUser of voteUsers) {
        await connection.query(`
          INSERT IGNORE INTO temp_helpful (review_id, user_id) VALUES (?, ?)
        `, [reviewId2, voteUser.id]);
      }
      
      // Insert from temporary table to actual table
      await connection.query(`
        INSERT INTO review_helpful (review_id, user_id)
        SELECT review_id, user_id FROM temp_helpful
        ON DUPLICATE KEY UPDATE review_id = review_id
      `);
      
      await connection.commit();
      console.log('✅ Transaction committed successfully');
    } catch (error) {
      await connection.rollback();
      console.error('❌ Transaction failed:', error.message);
    } finally {
      connection.release();
    }
    
    // Verify transaction results
    const [votes2] = await pool.query(
      `SELECT COUNT(*) as count FROM review_helpful WHERE review_id = ?`,
      [reviewId2]
    );
    
    console.log(`Found ${votes2[0].count} helpful votes for review ID=${reviewId2} after transaction`);
    
    console.log('\nDebug script completed successfully!');
  } catch (error) {
    console.error('Error in debug script:', error);
  }
}

// Execute the debug function
debugHelpfulVotes();

console.log('Starting controller fix script...');

// Path to the review controller file
const controllerPath = path.join(process.cwd(), 'controllers', 'reviewController.js');

try {
  // Read the current file content
  let content = fs.readFileSync(controllerPath, 'utf8');
  
  // Find the problematic section and replace it
  const problematicPattern = /\/\/ Get users for helpful votes \(excluding the review author\)[^]*?\/\/ Batch insert helpful votes for better performance[^]*?return res\.status\(201\)\.json\({/s;
  
  const replacement = `// Get users for helpful votes (excluding the review author)
      const [users] = await pool.query(\`
        SELECT id FROM users WHERE id != ? LIMIT ?
      \`, [userId, helpful_count]);
      
      // Batch insert helpful votes for better performance
      if (users.length > 0) {
        // Simpler approach to insert helpful votes
        try {
          // Insert helpful votes one by one, using direct inserts
          for (const user of users) {
            await pool.query(
              \`INSERT INTO review_helpful (review_id, user_id) VALUES (?, ?)
              ON DUPLICATE KEY UPDATE review_id = review_id\`,
              [reviewId, user.id]
            );
          }
                    
          console.log(\`Successfully added \${users.length} helpful votes for review ID=\${reviewId}\`);
        } catch (error) {
          console.error('Error adding helpful votes:', error);
        }
      }
    }

    return res.status(201).json({`;
  
  // Check if we can find the pattern
  if (!content.match(problematicPattern)) {
    console.error('Could not find the pattern to replace. Manual fix required.');
    process.exit(1);
  }
  
  // Replace the pattern
  const newContent = content.replace(problematicPattern, replacement);
  
  // Write the fixed content back to the file
  fs.writeFileSync(controllerPath, newContent, 'utf8');
  
  console.log('Successfully fixed the reviewController.js file!');
} catch (error) {
  console.error('Error fixing the controller file:', error);
} 
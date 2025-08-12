import mysql from 'mysql2/promise';

async function debugHelpfulVotes() {
  let pool;
  try {
    const dbHost = process.env.DB_HOST || 'localhost';
    const dbUser = process.env.DB_USER || 'root';
    const dbPass = process.env.DB_PASS || '';
    const dbName = process.env.DB_NAME || 'cyber_sanctuary';
    
    console.log('Connecting to database...');
    pool = await mysql.createPool({
      host: dbHost,
      user: dbUser,
      password: dbPass,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10
    });
    
    console.log('Connected to database');
    
    // Check if review_helpful table exists
    console.log('\nChecking if review_helpful table exists...');
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_NAME = 'review_helpful'
      AND TABLE_SCHEMA = DATABASE()
    `);
    
    if (tables.length === 0) {
      console.log('review_helpful table does NOT exist! Creating it...');
      
      await pool.query(`
        CREATE TABLE IF NOT EXISTS review_helpful (
          id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NOT NULL,
          review_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_helpful (user_id, review_id)
        )
      `);
      
      console.log('Table created successfully.');
    } else {
      console.log('review_helpful table exists.');
    }
    
    // Check table structure
    const [structure] = await pool.query('DESCRIBE review_helpful');
    console.log('\nTable structure:');
    structure.forEach(field => {
      console.log(`${field.Field}: ${field.Type} ${field.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${field.Key} ${field.Default ? `DEFAULT ${field.Default}` : ''}`);
    });
    
    // Check for reviews created with helpful_count > 0
    console.log('\nRecently created reviews:');
    const [recentReviews] = await pool.query(`
      SELECT 
        r.id, 
        r.course_id, 
        r.user_id, 
        r.content, 
        r.rating, 
        r.status,
        r.created_at,
        COALESCE((SELECT COUNT(*) FROM review_helpful h WHERE h.review_id = r.id), 0) as helpful_count
      FROM course_reviews r
      ORDER BY r.created_at DESC
      LIMIT 10
    `);
    
    recentReviews.forEach(review => {
      console.log(`Review ID: ${review.id}, Rating: ${review.rating}, Status: ${review.status}, Created: ${review.created_at}, Helpful Count: ${review.helpful_count}`);
    });
    
    // Count current helpful votes
    const [countResult] = await pool.query('SELECT COUNT(*) as total FROM review_helpful');
    console.log(`\nTotal helpful votes in database: ${countResult[0].total}`);
    
    // Count helpful votes by review
    const [helpfulByReview] = await pool.query(`
      SELECT 
        review_id, 
        COUNT(*) as count
      FROM review_helpful
      GROUP BY review_id
      ORDER BY count DESC
    `);
    
    if (helpfulByReview.length === 0) {
      console.log('No helpful votes found for any reviews.');
    } else {
      console.log('\nHelpful votes by review:');
      helpfulByReview.forEach(item => {
        console.log(`Review ID: ${item.review_id}, Helpful count: ${item.count}`);
      });
    }
    
    // Test case: Create a test review with helpful votes
    console.log('\nCreating a test review with helpful votes...');
    
    // Get a course ID
    const [courses] = await pool.query('SELECT id FROM products WHERE type = "course" LIMIT 1');
    if (courses.length === 0) {
      console.log('No courses found. Cannot create test review.');
      return;
    }
    
    const courseId = courses[0].id;
    
    // Create or reuse a test user
    let testUserId;
    const [testUser] = await pool.query('SELECT id FROM users WHERE email = "test-helpful@example.com"');
    
    if (testUser.length > 0) {
      testUserId = testUser[0].id;
    } else {
      const [newUser] = await pool.query(
        'INSERT INTO users (email, password, name) VALUES (?, ?, ?)',
        ['test-helpful@example.com', '$2a$10$testpasswordhash', 'Test Helpful User']
      );
      testUserId = newUser.insertId;
    }
    
    // Create the test review
    const [newReview] = await pool.query(
      'INSERT INTO course_reviews (course_id, user_id, content, rating, status) VALUES (?, ?, ?, ?, ?)',
      [courseId, testUserId, 'This is a test review for helpful votes debugging', 5, 'active']
    );
    
    const reviewId = newReview.insertId;
    console.log(`Created test review with ID: ${reviewId}`);
    
    // Create some helpful votes
    const helpfulCount = 3;
    
    // Get (or create) users for helpful votes
    const helperUserIds = [];
    for (let i = 0; i < helpfulCount; i++) {
      const [helperUser] = await pool.query('SELECT id FROM users WHERE email = ?', [`test-helper-${i}@example.com`]);
      
      if (helperUser.length > 0) {
        helperUserIds.push(helperUser[0].id);
      } else {
        const [newHelper] = await pool.query(
          'INSERT INTO users (email, password, name) VALUES (?, ?, ?)',
          [`test-helper-${i}@example.com`, '$2a$10$testhelperpass', `Test Helper ${i}`]
        );
        helperUserIds.push(newHelper.insertId);
      }
    }
    
    // Add helpful votes
    for (const userId of helperUserIds) {
      try {
        await pool.query(
          'INSERT INTO review_helpful (review_id, user_id) VALUES (?, ?)',
          [reviewId, userId]
        );
      } catch (error) {
        console.error(`Error adding helpful vote for user ${userId}:`, error.message);
      }
    }
    
    // Verify helpful votes were added
    const [finalCount] = await pool.query(
      'SELECT COUNT(*) as count FROM review_helpful WHERE review_id = ?',
      [reviewId]
    );
    
    console.log(`Added ${finalCount[0].count} helpful votes for test review ID ${reviewId}`);
    
    // Check if the helpful votes are properly counted in a query
    const [verifyReview] = await pool.query(`
      SELECT 
        id,
        (SELECT COUNT(*) FROM review_helpful h WHERE h.review_id = ?) as helpful_count
      FROM course_reviews
      WHERE id = ?
    `, [reviewId, reviewId]);
    
    console.log(`Final verification: Review ID ${reviewId} has ${verifyReview[0].helpful_count} helpful votes.`);
    
  } catch (error) {
    console.error('Error:', error.message);
    console.error(error);
  } finally {
    if (pool) {
      await pool.end();
      console.log('\nDatabase connection closed');
    }
  }
}

// Run the script
debugHelpfulVotes(); 
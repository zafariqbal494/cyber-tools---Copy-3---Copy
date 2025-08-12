import { getDbPool } from './config/db-helper.js';

// Test script to directly verify helpful votes functionality without using the API
async function testHelpfulVotesDirect() {
  try {
    console.log('Starting direct helpful votes test...');
    const pool = await getDbPool();
    
    // 1. Get a course for testing
    const [courses] = await pool.query(`
      SELECT id, name FROM products WHERE type = 'course' LIMIT 1
    `);
    
    if (courses.length === 0) {
      console.error('ERROR: No courses found for testing');
      return;
    }
    
    const courseId = courses[0].id;
    console.log(`Using course ID: ${courseId}, Name: "${courses[0].name}"`);
    
    // 2. Create a test user or use existing one
    let userId;
    const testEmail = `test_helpful_direct_${Date.now()}@example.com`;
    const userName = 'Test Helpful Direct User';
    
    // Create new user
    const [userResult] = await pool.query(
      `INSERT INTO users (email, password, name) VALUES (?, ?, ?)`,
      [testEmail, '$2a$10$testpasswordhash', userName]
    );
    
    userId = userResult.insertId;
    console.log(`Created test user with ID: ${userId}, Email: ${testEmail}`);
    
    // 3. Create a review directly in the database
    const reviewContent = `Direct test review for helpful votes - ${new Date().toISOString()}`;
    const [reviewResult] = await pool.query(
      `INSERT INTO course_reviews (course_id, user_id, content, rating, status) VALUES (?, ?, ?, ?, ?)`,
      [courseId, userId, reviewContent, 5, 'active']
    );
    
    const reviewId = reviewResult.insertId;
    console.log(`Created test review with ID: ${reviewId}`);
    
    // 4. Create helpful votes directly
    const helpfulCount = 5;
    const helpfulUserIds = [];
    
    console.log(`Adding ${helpfulCount} helpful votes...`);
    
    // Create users for helpful votes
    for (let i = 0; i < helpfulCount; i++) {
      const voterEmail = `helpful_voter_direct_${Date.now()}_${i}@example.com`;
      const [voterResult] = await pool.query(
        `INSERT INTO users (email, password, name) VALUES (?, ?, ?)`,
        [voterEmail, '$2a$10$voterpasshash', `Helpful Voter ${i}`]
      );
      
      helpfulUserIds.push(voterResult.insertId);
    }
    
    console.log(`Created ${helpfulUserIds.length} users for helpful votes`);
    
    // Add helpful votes one by one
    for (const voterId of helpfulUserIds) {
      await pool.query(
        `INSERT INTO review_helpful (review_id, user_id) VALUES (?, ?)`,
        [reviewId, voterId]
      );
      console.log(`Added helpful vote from user ID: ${voterId}`);
    }
    
    // 5. Verify votes were properly added
    const [voteCount] = await pool.query(
      `SELECT COUNT(*) as count FROM review_helpful WHERE review_id = ?`,
      [reviewId]
    );
    
    console.log(`\nVerification: Found ${voteCount[0].count} helpful votes for review ID ${reviewId}`);
    
    if (voteCount[0].count === helpfulCount) {
      console.log('✅ SUCCESS: All helpful votes were saved correctly!');
    } else {
      console.log(`❌ FAILED: Expected ${helpfulCount} helpful votes, but found ${voteCount[0].count}`);
    }
    
    // 6. Now test the approach used in the controller
    console.log('\nTesting controller approach with another review...');
    
    // Create another review
    const [reviewResult2] = await pool.query(
      `INSERT INTO course_reviews (course_id, user_id, content, rating, status) VALUES (?, ?, ?, ?, ?)`,
      [courseId, userId, `Controller approach test - ${new Date().toISOString()}`, 4, 'active']
    );
    
    const reviewId2 = reviewResult2.insertId;
    console.log(`Created second test review with ID: ${reviewId2}`);
    
    // Add helpful votes using the approach in the fixed controller
    console.log(`Adding ${helpfulCount} helpful votes using controller approach...`);
    
    for (const voterId of helpfulUserIds) {
      await pool.query(
        `INSERT INTO review_helpful (review_id, user_id) VALUES (?, ?)
        ON DUPLICATE KEY UPDATE review_id = review_id`,
        [reviewId2, voterId]
      );
    }
    
    const [voteCount2] = await pool.query(
      `SELECT COUNT(*) as count FROM review_helpful WHERE review_id = ?`,
      [reviewId2]
    );
    
    console.log(`\nVerification: Found ${voteCount2[0].count} helpful votes for review ID ${reviewId2}`);
    
    if (voteCount2[0].count === helpfulCount) {
      console.log('✅ SUCCESS: All helpful votes were saved correctly using controller approach!');
    } else {
      console.log(`❌ FAILED: Expected ${helpfulCount} helpful votes, but found ${voteCount2[0].count}`);
    }
    
    // 7. Verify that these reviews would appear on the course page
    const [courseReviews] = await pool.query(`
      SELECT 
        r.id, 
        r.content, 
        r.status,
        (SELECT COUNT(*) FROM review_helpful WHERE review_id = r.id) as helpful_count
      FROM course_reviews r 
      WHERE r.course_id = ? AND r.status = 'active'
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [courseId]);
    
    console.log('\nRecent reviews that would appear on course page:');
    courseReviews.forEach(review => {
      console.log(`Review ID: ${review.id}, Status: ${review.status}, Helpful count: ${review.helpful_count}`);
      console.log(`Content: ${review.content.substring(0, 50)}...`);
      console.log('---');
    });
    
    // Check if our test reviews are in the results
    const foundReview1 = courseReviews.find(r => r.id === reviewId);
    const foundReview2 = courseReviews.find(r => r.id === reviewId2);
    
    if (foundReview1) {
      console.log(`✅ First test review found with ${foundReview1.helpful_count} helpful votes`);
    } else {
      console.log('❌ First test review not found in course page results');
    }
    
    if (foundReview2) {
      console.log(`✅ Second test review found with ${foundReview2.helpful_count} helpful votes`);
    } else {
      console.log('❌ Second test review not found in course page results');
    }
    
    console.log('\nTest completed successfully!');
    
  } catch (error) {
    console.error('Error in test script:', error);
  }
}

// Run the test
testHelpfulVotesDirect(); 
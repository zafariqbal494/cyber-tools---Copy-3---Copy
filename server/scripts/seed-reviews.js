import { getDbPool } from '../config/db-helper.js';

/**
 * Seed mock reviews data for testing the admin reviews panel
 */
async function seedReviews() {
  try {
    const pool = await getDbPool();
    
    // Get all users except admin
    const [users] = await pool.query(`
      SELECT id, email FROM users WHERE role != 'admin' LIMIT 10
    `);
    
    if (users.length === 0) {
      console.log('No regular users found, creating a test user');
      // Create a test user if none exists
      await pool.query(`
        INSERT INTO users (email, password)
        VALUES ('testuser@example.com', '$2a$10$b6hoIpxsYwGQ5WhQlGIHAOn10KWbfXv6VPtYfURfKR/6L5QFxPejy')
      `);
      console.log('Test user created');
    }
    
    // Get users again after possibly creating one
    const [updatedUsers] = await pool.query(`
      SELECT id, email FROM users WHERE role != 'admin' LIMIT 10
    `);
    
    // Get courses
    const [courses] = await pool.query(`
      SELECT id, name FROM products WHERE type = 'course' LIMIT 10
    `);
    
    if (courses.length === 0) {
      console.log('No courses found. Please create some courses first.');
      process.exit(1);
    }
    
    console.log(`Found ${updatedUsers.length} users and ${courses.length} courses`);
    
    // Clear existing reviews for clean test data - disable foreign key checks temporarily
    await pool.query('SET FOREIGN_KEY_CHECKS = 0');
    await pool.query('TRUNCATE TABLE review_reports');
    await pool.query('TRUNCATE TABLE review_helpful');
    await pool.query('TRUNCATE TABLE course_reviews');
    await pool.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Cleared existing review data');
    
    // Sample review content
    const reviewContents = [
      "This course exceeded my expectations. The instructor explains complex concepts in a way that's easy to understand.",
      "Great content, but I wish there were more practical exercises.",
      "I'm a beginner, and this course was perfect for me. Well-structured and comprehensive.",
      "Excellent course! The instructor's real-world examples helped me understand the material better.",
      "The course was good, but some sections felt rushed. Would appreciate more depth on encryption topics.",
      "Not as technical as I hoped. Good for beginners but not for professionals.",
      "Outstanding course! I learned so much and immediately applied it to my work.",
      "This is my third course from this instructor, and it didn't disappoint. Highly recommended!",
      "Some videos had audio issues, making it hard to follow. Content is solid though.",
      "I was looking for more advanced material, but this is basically an intro course. Good quality but misleading description.",
      "The labs were fantastic and really helped cement the concepts. Great job!",
      "I struggled with some sections due to the lack of prerequisites mentioned. Be aware this isn't truly beginner-friendly.",
      "This course helped me prepare for my certification exam. Thank you!",
      "Would like to see more updates as technology has changed since this was published.",
      "The instructor responds quickly to questions. Great support!"
    ];
    
    // Generate random reviews
    const reviews = [];
    const statuses = ['pending', 'approved', 'rejected'];
    
    // Create at least one pending review
    const firstCourse = courses[0];
    const firstUser = updatedUsers[0];
    reviews.push({
      courseId: firstCourse.id,
      userId: firstUser.id,
      content: "This is a pending review that needs moderation. The content is quite good but could use more hands-on examples.",
      rating: 4,
      status: 'pending'
    });
    
    // Generate random reviews for each course
    for (const course of courses) {
      // Random number of reviews per course (1-5)
      const reviewsCount = Math.floor(Math.random() * 5) + 1;
      
      for (let i = 0; i < reviewsCount; i++) {
        const randomUserIndex = Math.floor(Math.random() * updatedUsers.length);
        const randomContentIndex = Math.floor(Math.random() * reviewContents.length);
        const randomRating = Math.floor(Math.random() * 5) + 1;
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        
        reviews.push({
          courseId: course.id,
          userId: updatedUsers[randomUserIndex].id,
          content: reviewContents[randomContentIndex],
          rating: randomRating,
          status: randomStatus
        });
      }
    }
    
    // Insert reviews
    console.log(`Inserting ${reviews.length} reviews...`);
    
    for (const review of reviews) {
      const [result] = await pool.query(`
        INSERT INTO course_reviews (course_id, user_id, content, rating, status)
        VALUES (?, ?, ?, ?, ?)
      `, [review.courseId, review.userId, review.content, review.rating, review.status]);
      
      const reviewId = result.insertId;
      
      // Add some helpful votes to some reviews (30% chance)
      if (Math.random() < 0.3) {
        const helpfulCount = Math.floor(Math.random() * 10) + 1;
        
        for (let i = 0; i < helpfulCount; i++) {
          const randomUserId = updatedUsers[Math.floor(Math.random() * updatedUsers.length)].id;
          
          try {
            await pool.query(`
              INSERT INTO review_helpful (review_id, user_id)
              VALUES (?, ?)
            `, [reviewId, randomUserId]);
          } catch (error) {
            // Ignore duplicate key errors
            if (!error.message.includes('Duplicate entry')) {
              console.error(`Error adding helpful vote: ${error.message}`);
            }
          }
        }
      }
      
      // Add some reports to some reviews (10% chance)
      if (Math.random() < 0.1) {
        const reportsCount = Math.floor(Math.random() * 3) + 1;
        const reportReasons = [
          "Inappropriate language",
          "Not related to course content",
          "Misleading information",
          "Spam"
        ];
        
        for (let i = 0; i < reportsCount; i++) {
          const randomUserId = updatedUsers[Math.floor(Math.random() * updatedUsers.length)].id;
          const randomReason = reportReasons[Math.floor(Math.random() * reportReasons.length)];
          
          try {
            await pool.query(`
              INSERT INTO review_reports (review_id, user_id, reason)
              VALUES (?, ?, ?)
            `, [reviewId, randomUserId, randomReason]);
          } catch (error) {
            // Ignore duplicate key errors
            if (!error.message.includes('Duplicate entry')) {
              console.error(`Error adding report: ${error.message}`);
            }
          }
        }
      }
    }
    
    console.log('Successfully seeded review data!');
    process.exit(0);
    
  } catch (error) {
    console.error('Error seeding reviews:', error);
    process.exit(1);
  }
}

seedReviews(); 
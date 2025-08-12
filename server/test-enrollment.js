import { getDbPool } from './config/db-helper.js';

/**
 * A script to enroll a test user in a course
 */
async function testEnrollment() {
  try {
    console.log('Connecting to database...');
    const pool = await getDbPool();
    
    // 1. Get the test user
    console.log('\n----- Finding Test User -----');
    const [users] = await pool.query(`
      SELECT id, email, role
      FROM users
      WHERE email = 'user@example.com'
    `);
    
    if (users.length === 0) {
      console.log('Test user not found. Creating test user...');
      
      // Create a test user if one doesn't exist
      const [result] = await pool.query(`
        INSERT INTO users (email, password, role)
        VALUES ('user@example.com', '$2a$10$b6hoIpxsYwGQ5WhQlGIHAOn10KWbfXv6VPtYfURfKR/6L5QFxPejy', 'user')
      `);
      
      console.log(`Created test user with ID: ${result.insertId}`);
      var userId = result.insertId;
    } else {
      console.log(`Found test user: ${users[0].email} (ID: ${users[0].id})`);
      var userId = users[0].id;
    }
    
    // 2. Get available courses
    console.log('\n----- Available Courses -----');
    const [courses] = await pool.query(`
      SELECT id, name, type, created_at
      FROM products
      WHERE type = 'course'
    `);
    
    if (courses.length === 0) {
      console.log('No courses found in the database');
      return;
    } else {
      console.table(courses);
      
      // Choose the first course for testing
      const testCourseId = courses[0].id;
      console.log(`\nUsing course ID ${testCourseId} (${courses[0].name}) for enrollment test`);
      
      // 3. Check if user is already enrolled
      const [enrollment] = await pool.query(`
        SELECT id FROM user_enrollments
        WHERE user_id = ? AND course_id = ?
      `, [userId, testCourseId]);
      
      if (enrollment.length > 0) {
        console.log(`User is already enrolled in course ${testCourseId}`);
      } else {
        // 4. Enroll user in course
        await pool.query(`
          INSERT INTO user_enrollments (user_id, course_id)
          VALUES (?, ?)
        `, [userId, testCourseId]);
        
        console.log(`Successfully enrolled user ${userId} in course ${testCourseId}`);
      }
      
      // 5. Check all enrollments for the user
      console.log('\n----- User Enrollments -----');
      const [enrollments] = await pool.query(`
        SELECT e.id, e.course_id, p.name as course_name, e.enrolled_date, e.last_accessed
        FROM user_enrollments e
        JOIN products p ON e.course_id = p.id
        WHERE e.user_id = ?
      `, [userId]);
      
      if (enrollments.length === 0) {
        console.log(`User ${userId} is not enrolled in any courses`);
      } else {
        console.table(enrollments);
      }
    }
    
  } catch (error) {
    console.error('Error during enrollment test:', error);
  } finally {
    process.exit(0);
  }
}

// Run the test
testEnrollment();
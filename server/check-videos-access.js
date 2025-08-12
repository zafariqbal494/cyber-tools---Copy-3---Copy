import { getDbPool } from './config/db-helper.js';

/**
 * A script to verify video access for a specific user and course
 * 
 * Usage: 
 * node server/check-videos-access.js <userId> <courseId>
 * 
 * Example:
 * node server/check-videos-access.js 24 38
 */
async function checkVideoAccess() {
  try {
    // Get command line args
    const args = process.argv.slice(2);
    const userId = args[0] || 24; // Default to user ID 24 (test user)
    const courseId = args[1] || 38; // Default to course ID 38 (first course)
    
    console.log('Connecting to database...');
    const pool = await getDbPool();
    
    // 1. Check if user exists
    console.log(`\n----- Checking User ID: ${userId} -----`);
    const [users] = await pool.query(`
      SELECT id, email, role, created_at
      FROM users
      WHERE id = ?
    `, [userId]);
    
    if (users.length === 0) {
      console.log(`User ID ${userId} not found in the database!`);
      return;
    }
    
    console.log(`Found user: ${users[0].email} (Role: ${users[0].role})`);
    const isAdmin = users[0].role === 'admin';
    
    // 2. Check if course exists
    console.log(`\n----- Checking Course ID: ${courseId} -----`);
    const [courses] = await pool.query(`
      SELECT id, name, type, created_at
      FROM products
      WHERE id = ? AND type = 'course'
    `, [courseId]);
    
    if (courses.length === 0) {
      console.log(`Course ID ${courseId} not found in the database!`);
      return;
    }
    
    console.log(`Found course: ${courses[0].name}`);
    
    // 3. Check enrollment if not admin
    if (!isAdmin) {
      console.log(`\n----- Checking Enrollment -----`);
      const [enrollment] = await pool.query(`
        SELECT id, enrolled_date, last_accessed
        FROM user_enrollments
        WHERE user_id = ? AND course_id = ?
      `, [userId, courseId]);
      
      if (enrollment.length === 0) {
        console.log(`⚠️ User is NOT enrolled in this course!`);
        console.log(`This will prevent access to course videos!`);
        
        // Offer to create enrollment
        console.log(`\nTo enroll the user, run this SQL command: 
        INSERT INTO user_enrollments (user_id, course_id) VALUES (${userId}, ${courseId});`);
        return;
      }
      
      console.log(`✅ User is enrolled in this course!`);
      console.log(`Enrolled on: ${enrollment[0].enrolled_date}`);
      console.log(`Last accessed: ${enrollment[0].last_accessed || 'Never'}`);
    } else {
      console.log(`\n----- Checking Enrollment -----`);
      console.log(`✅ User is an admin - enrollment check bypassed`);
    }
    
    // 4. Check course sections
    console.log(`\n----- Course Sections -----`);
    const [sections] = await pool.query(`
      SELECT id, title, sequence, created_at
      FROM course_sections
      WHERE course_id = ?
      ORDER BY sequence
    `, [courseId]);
    
    if (sections.length === 0) {
      console.log(`⚠️ No sections found for this course!`);
    } else {
      console.log(`Found ${sections.length} section(s):`);
      sections.forEach(section => {
        console.log(`  - ${section.title} (ID: ${section.id})`);
      });
    }
    
    // 5. Check course videos
    console.log(`\n----- Course Videos -----`);
    const [videos] = await pool.query(`
      SELECT id, title, section_id, video_url, video_type, status, sequence
      FROM videos
      WHERE course_id = ?
      ORDER BY section_id, sequence
    `, [courseId]);
    
    if (videos.length === 0) {
      console.log(`⚠️ No videos found for this course!`);
      console.log(`This is why the user sees 'No videos available'!`);
      return;
    }
    
    // Count total videos and published videos
    const totalVideos = videos.length;
    const publishedVideos = videos.filter(v => v.status === 'published').length;
    
    console.log(`Found ${totalVideos} total video(s), ${publishedVideos} published`);
    
    if (publishedVideos === 0) {
      console.log(`⚠️ No PUBLISHED videos found for this course!`);
      console.log(`This is why the user sees 'No videos available'!`);
      console.log(`\nTo publish a video, run this SQL command:`);
      console.log(`UPDATE videos SET status = 'published' WHERE id = VIDEO_ID;`);
    }
    
    // 6. Show video breakdown
    console.log(`\n----- Video Status Breakdown -----`);
    videos.forEach(video => {
      const sectionTitle = video.section_id 
        ? sections.find(s => s.id === video.section_id)?.title || 'Unknown Section'
        : 'No Section';
        
      const status = video.status === 'published' ? '✅ published' : '❌ ' + video.status;
      
      console.log(`Video ID ${video.id}: "${video.title}"`);
      console.log(`  Section: ${sectionTitle} (ID: ${video.section_id || 'None'})`);
      console.log(`  Status: ${status}`);
      console.log(`  URL: ${video.video_url}`);
      console.log('');
    });
    
    // 7. Conclusion
    console.log(`\n----- Access Check Conclusion -----`);
    
    if (isAdmin) {
      console.log(`User is an admin and should have access to all videos.`);
    } else if (publishedVideos > 0) {
      console.log(`✅ User should be able to access the ${publishedVideos} published video(s) for this course.`);
    } else if (publishedVideos === 0) {
      console.log(`⚠️ User is enrolled but there are no published videos!`);
      console.log(`Fix: Publish at least one video for this course.`);
    } else {
      console.log(`⚠️ User cannot access videos due to an unknown issue!`);
      console.log(`Fix: Check API responses and browser console logs for more details.`);
    }
    
  } catch (error) {
    console.error('Error during video access check:', error);
  } finally {
    process.exit(0);
  }
}

// Run the check
checkVideoAccess(); 
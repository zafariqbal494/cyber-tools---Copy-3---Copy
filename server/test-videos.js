import { getDbPool } from './config/db-helper.js';

/**
 * A script to check video data in the database
 */
async function testVideoData() {
  try {
    console.log('Connecting to database...');
    const pool = await getDbPool();
    
    // 1. Get available courses
    console.log('\n----- Available Courses -----');
    const [courses] = await pool.query(`
      SELECT id, name, type, created_at
      FROM products
      WHERE type = 'course'
    `);
    
    if (courses.length === 0) {
      console.log('No courses found in the database');
    } else {
      console.table(courses);
      
      // Choose the first course for testing
      const testCourseId = courses[0].id;
      console.log(`\nUsing course ID ${testCourseId} (${courses[0].name}) for testing`);
      
      // 2. Check course sections
      console.log('\n----- Course Sections -----');
      const [sections] = await pool.query(`
        SELECT id, title, sequence, created_at
        FROM course_sections
        WHERE course_id = ?
        ORDER BY sequence
      `, [testCourseId]);
      
      if (sections.length === 0) {
        console.log(`No sections found for course ID ${testCourseId}`);
      } else {
        console.table(sections);
      }
      
      // 3. Check videos
      console.log('\n----- Course Videos -----');
      const [videos] = await pool.query(`
        SELECT id, title, section_id, video_url, video_type, status, sequence, created_at
        FROM videos
        WHERE course_id = ?
        ORDER BY sequence
      `, [testCourseId]);
      
      if (videos.length === 0) {
        console.log(`No videos found for course ID ${testCourseId}`);
      } else {
        console.table(videos);
        
        // Detailed info for each video
        for (const video of videos) {
          console.log(`\nVideo ID: ${video.id}`);
          console.log(`Title: ${video.title}`);
          console.log(`Section ID: ${video.section_id || 'None'}`);
          console.log(`URL: ${video.video_url}`);
          console.log(`Type: ${video.video_type}`);
          console.log(`Status: ${video.status}`);
        }
      }
      
      // 4. Check video-section mapping
      console.log('\n----- Video-Section Mapping -----');
      const [mapping] = await pool.query(`
        SELECT 
          s.id as section_id, 
          s.title as section_title, 
          v.id as video_id, 
          v.title as video_title,
          v.video_url
        FROM course_sections s
        LEFT JOIN videos v ON s.id = v.section_id
        WHERE s.course_id = ?
        ORDER BY s.sequence, v.sequence
      `, [testCourseId]);
      
      if (mapping.length === 0) {
        console.log(`No section-video mappings found for course ID ${testCourseId}`);
      } else {
        console.table(mapping);
      }
    }
    
  } catch (error) {
    console.error('Error during database test:', error);
  } finally {
    process.exit(0);
  }
}

// Run the test
testVideoData(); 
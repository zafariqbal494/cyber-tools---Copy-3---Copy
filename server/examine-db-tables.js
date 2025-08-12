import { getDbPool } from './config/db-helper.js';

/**
 * A script to examine database table structure and relationships
 */
async function examineDbTables() {
  try {
    console.log('Connecting to database...');
    const pool = await getDbPool();
    
    // List all tables
    console.log('\n----- All Database Tables -----');
    const [tables] = await pool.query('SHOW TABLES');
    tables.forEach(table => {
      console.log(`- ${Object.values(table)[0]}`);
    });
    
    // Check videos table
    try {
      console.log('\n----- VIDEOS Table Structure -----');
      const [videosColumns] = await pool.query('SHOW COLUMNS FROM videos');
      console.table(videosColumns);
      
      // Count videos
      const [videosCount] = await pool.query('SELECT COUNT(*) as count FROM videos');
      console.log(`Total videos: ${videosCount[0].count}`);
      
      // Sample data
      if (videosCount[0].count > 0) {
        const [videosSample] = await pool.query('SELECT * FROM videos LIMIT 3');
        console.log('Sample video records:');
        console.table(videosSample);
      }
    } catch (err) {
      console.log(`Videos table error: ${err.message}`);
    }
    
    // Check video_sections table
    try {
      console.log('\n----- VIDEO_SECTIONS Table Structure -----');
      const [sectionColumns] = await pool.query('SHOW COLUMNS FROM video_sections');
      console.table(sectionColumns);
      
      // Count sections
      const [sectionsCount] = await pool.query('SELECT COUNT(*) as count FROM video_sections');
      console.log(`Total video sections: ${sectionsCount[0].count}`);
      
      // Sample data
      if (sectionsCount[0].count > 0) {
        const [sectionsSample] = await pool.query('SELECT * FROM video_sections LIMIT 3');
        console.log('Sample video_sections records:');
        console.table(sectionsSample);
      }
    } catch (err) {
      console.log(`Video_sections table error: ${err.message}`);
    }
    
    // Check course_videos table
    try {
      console.log('\n----- COURSE_VIDEOS Table Structure -----');
      const [courseVideosColumns] = await pool.query('SHOW COLUMNS FROM course_videos');
      console.table(courseVideosColumns);
      
      // Count course videos
      const [courseVideosCount] = await pool.query('SELECT COUNT(*) as count FROM course_videos');
      console.log(`Total course_videos: ${courseVideosCount[0].count}`);
      
      // Sample data
      if (courseVideosCount[0].count > 0) {
        const [courseVideosSample] = await pool.query('SELECT * FROM course_videos LIMIT 3');
        console.log('Sample course_videos records:');
        console.table(courseVideosSample);
      }
    } catch (err) {
      console.log(`Course_videos table error: ${err.message}`);
    }
    
    // Check related tables
    try {
      console.log('\n----- COURSE_SECTIONS Table Structure -----');
      const [courseSectionsColumns] = await pool.query('SHOW COLUMNS FROM course_sections');
      console.table(courseSectionsColumns);
    } catch (err) {
      console.log(`Course_sections table error: ${err.message}`);
    }
    
    // Check for relationships - try to detect how these tables relate
    console.log('\n----- Analyzing Table Relationships -----');
    try {
      // Check for videos used in courses
      const [courseVideoUsage] = await pool.query(`
        SELECT 
          p.id as course_id, 
          p.name as course_name,
          COUNT(v.id) as video_count
        FROM products p
        LEFT JOIN videos v ON v.course_id = p.id
        WHERE p.type = 'course'
        GROUP BY p.id
        ORDER BY video_count DESC
        LIMIT 5
      `);
      
      console.log('Course to Videos relationship:');
      console.table(courseVideoUsage);
      
      // Check for videos in sections
      const [videoSectionUsage] = await pool.query(`
        SELECT 
          cs.id as section_id,
          cs.title as section_title,
          COUNT(v.id) as video_count
        FROM course_sections cs
        LEFT JOIN videos v ON v.section_id = cs.id
        GROUP BY cs.id
        ORDER BY video_count DESC
        LIMIT 5
      `);
      
      console.log('Section to Videos relationship:');
      console.table(videoSectionUsage);
      
    } catch (err) {
      console.log(`Relationship analysis error: ${err.message}`);
    }
    
    // Database schema check
    console.log('\n----- Database Schema Analysis -----');
    
    try {
      // Check if all three tables actually exist
      const [existingTables] = await pool.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE()
        AND table_name IN ('videos', 'video_sections', 'course_videos')
      `);
      
      const tableExists = {};
      existingTables.forEach(t => {
        tableExists[t.table_name] = true;
      });
      
      console.log(`Table 'videos' exists: ${tableExists['videos'] ? 'Yes' : 'No'}`);
      console.log(`Table 'video_sections' exists: ${tableExists['video_sections'] ? 'Yes' : 'No'}`);
      console.log(`Table 'course_videos' exists: ${tableExists['course_videos'] ? 'Yes' : 'No'}`);
      
      // Check code references - which tables are used in the code
      console.log('\n----- Code-Database Mismatch Analysis -----');
      console.log('Database has tables: videos, video_sections, course_videos');
      console.log('But code appears to use: videos, course_sections, [possibly user_enrollments to check access]');
      console.log('This mismatch could be causing issues with video accessibility.');
    } catch (err) {
      console.log(`Schema analysis error: ${err.message}`);
    }
    
  } catch (error) {
    console.error('Error during database examination:', error);
  } finally {
    process.exit(0);
  }
}

// Run the analysis
examineDbTables(); 
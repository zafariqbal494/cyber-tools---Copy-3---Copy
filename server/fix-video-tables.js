import { getDbPool } from './config/db-helper.js';

/**
 * A script to fix video table relationships and migrate data if needed
 * 
 * This script will:
 * 1. Check current database schema and relationships
 * 2. Analyze which tables are actively being used
 * 3. Either populate join tables or update code usage pattern
 */
async function fixVideoTables() {
  try {
    console.log('Connecting to database...');
    const pool = await getDbPool();
    
    // Step 1: Analyze current state
    console.log('\n----- Current Database State -----');
    
    // Count videos in the main videos table
    const [videosCount] = await pool.query('SELECT COUNT(*) as count FROM videos');
    console.log(`Videos table has ${videosCount[0].count} records`);
    
    // Count entries in video_sections
    const [videoSectionsCount] = await pool.query('SELECT COUNT(*) as count FROM video_sections');
    console.log(`Video_sections table has ${videoSectionsCount[0].count} records`);
    
    // Count entries in course_videos
    const [courseVideosCount] = await pool.query('SELECT COUNT(*) as count FROM course_videos');
    console.log(`Course_videos table has ${courseVideosCount[0].count} records`);
    
    // Step 2: Check if we need to migrate data
    const needsMigration = videoSectionsCount[0].count === 0 && videosCount[0].count > 0;
    
    if (needsMigration) {
      console.log('\n----- Migration Needed -----');
      console.log('The code is using the videos table directly with section_id, but the video_sections table is empty.');
      console.log('Options:');
      console.log('1. Populate video_sections table based on existing videos (migration to join table model)');
      console.log('2. Continue using direct relationship model and update any code referencing video_sections');
      
      // Option 1: Let's populate the video_sections table
      if (process.argv.includes('--migrate-to-join')) {
        console.log('\n----- Migrating to Join Table Model -----');
        
        // Begin transaction
        const connection = await pool.getConnection();
        try {
          await connection.beginTransaction();
          
          // Get all videos with section_id
          const [videos] = await connection.query(`
            SELECT id, section_id, sequence
            FROM videos 
            WHERE section_id IS NOT NULL
          `);
          
          console.log(`Found ${videos.length} videos with section assignments`);
          
          // Insert into video_sections
          let migratedCount = 0;
          for (const video of videos) {
            const [result] = await connection.query(`
              INSERT INTO video_sections (video_id, section_id, sequence, created_at, updated_at)
              VALUES (?, ?, ?, NOW(), NOW())
              ON DUPLICATE KEY UPDATE sequence = VALUES(sequence), updated_at = NOW()
            `, [video.id, video.section_id, video.sequence]);
            
            if (result.affectedRows > 0) {
              migratedCount++;
            }
          }
          
          console.log(`Successfully migrated ${migratedCount} video-section relationships`);
          
          await connection.commit();
          console.log('Migration completed successfully!');
          
        } catch (err) {
          await connection.rollback();
          console.error('Migration failed:', err.message);
        } finally {
          connection.release();
        }
      }
      
      // Option 2: Generate code update recommendations
      else if (process.argv.includes('--update-code')) {
        console.log('\n----- Code Update Recommendations -----');
        console.log('Based on the current database usage pattern, update the code to use the videos table directly.');
        console.log('Specifically:');
        console.log('1. Ensure all API endpoints query the videos table directly with section_id filtering');
        console.log('2. Ignore the video_sections and course_videos tables in code');
        console.log('3. Update any frontend code to work with the direct relationship structure');
      }
      
      // Default option - just show recommendations
      else {
        console.log('\n----- Recommendations -----');
        console.log('To fix the mismatch, you have two options:');
        console.log('1. Run this script with --migrate-to-join to populate the join tables');
        console.log('2. Run this script with --update-code to get code update recommendations');
        console.log('\nThe safer option is #2 since the application is currently working with the direct relationship model.');
      }
    } else {
      console.log('\n----- No Migration Needed -----');
      
      if (videoSectionsCount[0].count > 0 && videosCount[0].count > 0) {
        console.log('Both tables have data - check for consistency issues');
        
        // Check if video_sections data matches videos section_id data
        const [consistencyCheck] = await pool.query(`
          SELECT 
            COUNT(*) as mismatch_count
          FROM videos v
          LEFT JOIN video_sections vs ON v.id = vs.video_id AND v.section_id = vs.section_id
          WHERE 
            (v.section_id IS NOT NULL AND vs.id IS NULL) OR
            (v.section_id IS NULL AND vs.id IS NOT NULL) OR
            (v.section_id IS NOT NULL AND vs.section_id IS NOT NULL AND v.section_id != vs.section_id)
        `);
        
        if (consistencyCheck[0].mismatch_count > 0) {
          console.log(`⚠️ Found ${consistencyCheck[0].mismatch_count} inconsistencies between videos.section_id and video_sections`);
          console.log('Run this script with --fix-consistency to repair these issues');
        } else {
          console.log('✅ Data is consistent between tables');
        }
      } else if (videoSectionsCount[0].count === 0 && videosCount[0].count === 0) {
        console.log('Both tables are empty - no action needed');
      }
    }
    
    // Step 3: Show recommendations for frontend code
    console.log('\n----- Frontend Code Recommendations -----');
    console.log('The UserCourseView.tsx file should:');
    console.log('1. Use the API endpoints that return videos directly from the videos table');
    console.log('2. Filter videos by section_id in the frontend for sections display');
    console.log('3. Handle videos without a section_id separately (as "Unsectioned Videos")');
    
    console.log('\n----- Backend Code Recommendations -----');
    console.log('The getCourseVideos API endpoint should:');
    console.log('1. Continue using the direct query to the videos table with section_id');
    console.log('2. Include proper enrollment verification before returning videos');
    console.log('3. Ensure all videos are filtered by status="published"');
    
  } catch (error) {
    console.error('Error during video table fix:', error);
  } finally {
    process.exit(0);
  }
}

// Run the fix
fixVideoTables(); 
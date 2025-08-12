import { getDbPool } from '../config/db-helper.js';

async function fixHelpfulCounts() {
  try {
    console.log('Starting helpful counts fix script...');
    
    const pool = await getDbPool();
    
    // Check if the fake_helpful_count column exists
    const [columnCheck] = await pool.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.COLUMNS 
      WHERE 
        TABLE_SCHEMA = DATABASE() AND
        TABLE_NAME = 'course_reviews' AND 
        COLUMN_NAME = 'fake_helpful_count'
    `);
    
    const hasFakeHelpfulCount = columnCheck[0].count > 0;
    
    if (hasFakeHelpfulCount) {
      console.log('fake_helpful_count column exists, dropping it to create fresh');
      
      // Drop the column to start fresh
      await pool.query(`
        ALTER TABLE course_reviews DROP COLUMN fake_helpful_count
      `);
      
      console.log('Dropped fake_helpful_count column successfully');
    }
    
    // Recreate the column with correct definition
    await pool.query(`
      ALTER TABLE course_reviews ADD COLUMN fake_helpful_count INT NOT NULL DEFAULT 0
    `);
    
    console.log('Added fresh fake_helpful_count column');
    
    // Get all reviews
    const [reviews] = await pool.query(`
      SELECT id FROM course_reviews
    `);
    
    console.log(`Found ${reviews.length} reviews to update`);
    
    // Update each review with a random helpful count between 1-10
    for (const review of reviews) {
      const helpfulCount = Math.floor(Math.random() * 10) + 1; // Random 1-10
      
      await pool.query(
        `UPDATE course_reviews SET fake_helpful_count = ? WHERE id = ?`,
        [helpfulCount, review.id]
      );
      
      console.log(`Updated review ID ${review.id} with helpful count: ${helpfulCount}`);
    }
    
    // Verify the updates
    const [verifyStats] = await pool.query(`
      SELECT 
        MIN(fake_helpful_count) as min_count,
        MAX(fake_helpful_count) as max_count,
        AVG(fake_helpful_count) as avg_count,
        COUNT(*) as total_reviews
      FROM course_reviews
    `);
    
    console.log('Update summary:');
    console.log('----------------');
    console.log(`Total reviews updated: ${reviews.length}`);
    console.log(`Min helpful count: ${verifyStats[0].min_count}`);
    console.log(`Max helpful count: ${verifyStats[0].max_count}`);
    console.log(`Avg helpful count: ${verifyStats[0].avg_count}`);
    
    // Check a few reviews
    const [sampleReviews] = await pool.query(`
      SELECT id, fake_helpful_count FROM course_reviews LIMIT 5
    `);
    
    console.log('\nSample reviews after update:');
    console.log(sampleReviews);
    
    console.log('\nScript completed successfully!');
    
  } catch (error) {
    console.error('Error fixing helpful counts:', error);
  } finally {
    process.exit(0);
  }
}

// Run the function
fixHelpfulCounts(); 
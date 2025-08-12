import { getDbPool } from '../config/db-helper.js';

async function removeUniqueConstraint() {
  try {
    const pool = await getDbPool();
    
    console.log('Removing unique_user_review constraint...');
    
    // Check if the constraint exists
    const [indexes] = await pool.query(`
      SHOW INDEXES FROM course_reviews 
      WHERE Key_name = 'unique_user_review'
    `);
    
    if (indexes.length > 0) {
      await pool.query(`
        ALTER TABLE course_reviews 
        DROP INDEX unique_user_review
      `);
      console.log('Successfully removed unique_user_review constraint');
    } else {
      console.log('Constraint does not exist, checking for other unique constraints...');
      
      // Get all indexes on the table
      const [allIndexes] = await pool.query(`SHOW INDEXES FROM course_reviews`);
      
      console.log('All indexes:', allIndexes.map(idx => ({
        name: idx.Key_name,
        column: idx.Column_name,
        unique: idx.Non_unique === 0
      })));
      
      // Find unique indexes
      const uniqueIndexes = allIndexes.filter(idx => idx.Non_unique === 0 && idx.Key_name !== 'PRIMARY');
      
      if (uniqueIndexes.length > 0) {
        console.log('Found unique constraints:', uniqueIndexes.map(idx => idx.Key_name));
        
        // Drop each unique constraint
        for (const idx of uniqueIndexes) {
          await pool.query(`ALTER TABLE course_reviews DROP INDEX \`${idx.Key_name}\``);
          console.log(`Dropped index ${idx.Key_name}`);
        }
      } else {
        console.log('No other unique constraints found');
      }
    }
    
    console.log('Operation completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error removing constraint:', error);
    process.exit(1);
  }
}

removeUniqueConstraint(); 
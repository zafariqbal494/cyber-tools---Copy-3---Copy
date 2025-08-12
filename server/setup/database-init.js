/**
 * Database initialization script with robust error handling
 */
import { getDbPool, createRequiredTables, insertTestData } from '../config/db-helper.js';
import { logger } from '../utils/logger.js';

async function initializeDatabase() {
  console.log('Starting robust database initialization...');
  
  try {
    // Get database connection pool (tries multiple connection options)
    const pool = await getDbPool();
    
    // Create required tables
    await createRequiredTables(pool);
    
    // Insert test data
    await insertTestData(pool);
    
    // Create sections table
    await createSectionsTable(pool);
    
    // Update videos table
    await updateVideosTable(pool);
    
    console.log('✅ Database initialization completed successfully');
    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    return false;
  }
}

// Run if this file is executed directly
if (process.argv[1].endsWith('database-init.js')) {
  initializeDatabase().then(success => {
    process.exit(success ? 0 : 1);
  });
}

// Create sections table
const createSectionsTable = async (connection) => {
  logger.info('Creating course_sections table if not exists...');
  await connection.query(`
    CREATE TABLE IF NOT EXISTS course_sections (
      id INT AUTO_INCREMENT PRIMARY KEY,
      course_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      sequence INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES products(id) ON DELETE CASCADE
    )
  `);
  logger.info('course_sections table check complete');
}

// Update videos table
const updateVideosTable = async (connection) => {
  logger.info('Checking if videos table needs updates...');
  
  // Check if video_type column exists
  const [columns] = await connection.query(`SHOW COLUMNS FROM videos LIKE 'video_type'`);
  
  if (columns.length === 0) {
    logger.info('Adding video_type and section_id columns to videos table...');
    
    await connection.query(`
      ALTER TABLE videos 
      ADD COLUMN video_type ENUM('youtube', 'hosted') DEFAULT 'hosted',
      ADD COLUMN section_id INT,
      ADD CONSTRAINT fk_section FOREIGN KEY (section_id) REFERENCES course_sections(id) ON DELETE SET NULL
    `);
    
    logger.info('Videos table updated successfully');
  } else {
    logger.info('Videos table already has the required columns');
  }
}

export default initializeDatabase; 
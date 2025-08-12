import { getDbPool } from './config/db-helper.js';
import { logger } from './utils/logger.js';

/**
 * This script tests direct database access to create a course
 * Run with: node server/test-course.js
 */
async function createTestCourse() {
  try {
    logger.info('Testing direct course creation to database...');
    
    // Let's check the structure of the products table first
    const pool = await getDbPool();
    
    // Show the current table structure
    logger.info('Checking database table structure...');
    const [columns] = await pool.query(`SHOW COLUMNS FROM products`);
    const columnNames = columns.map(col => col.Field);
    logger.info(`Available columns in products table: ${columnNames.join(', ')}`);
    
    // Insert new course directly to database with only existing columns
    const [result] = await pool.query(`
      INSERT INTO products (name, description, price, type)
      VALUES (?, ?, ?, ?)
    `, [
      'Test Course via Script', 
      'This course was created directly via a test script', 
      99.99,
      'course'
    ]);
    
    logger.info(`Test course created successfully with ID: ${result.insertId}`);
    return result.insertId;
  } catch (error) {
    logger.error('Error creating test course:', error);
    throw error;
  }
}

// Run the function if this script is executed directly
if (process.argv[1].endsWith('test-course.js')) {
  createTestCourse()
    .then(() => {
      logger.info('Test completed');
      process.exit(0);
    })
    .catch(err => {
      logger.error('Test failed:', err);
      process.exit(1);
    });
}

export { createTestCourse }; 
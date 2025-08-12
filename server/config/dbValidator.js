/**
 * Database schema validator - ensures required tables exist
 */
import pool from './db.js';
import { logger } from '../utils/logger.js';

const requiredTables = [
  'users',
  'products',
  'payments',
  'courses',
  'user_course_access',
  'user_product_access',
  'webhooks',
  'webhook_logs'
];

/**
 * Get all tables in the database
 * @returns {Promise<string[]>} List of table names
 */
const getAllTables = async () => {
  try {
    const [rows] = await pool.query('SHOW TABLES');
    return rows.map(row => Object.values(row)[0]);
  } catch (error) {
    logger.error('Error fetching tables:', error);
    throw error;
  }
};

/**
 * Check if payments table has necessary columns
 * @returns {Promise<boolean>} true if table is valid
 */
const validatePaymentsTable = async () => {
  try {
    const [columns] = await pool.query('SHOW COLUMNS FROM payments');
    const columnNames = columns.map(col => col.Field);
    
    const requiredColumns = ['id', 'user_email', 'username', 'product_id', 'amount', 'screenshot_url', 'status', 'transaction_date', 'updated_at'];
    
    const missingColumns = requiredColumns.filter(col => !columnNames.includes(col));
    
    if (missingColumns.length > 0) {
      logger.warn(`Payments table missing columns: ${missingColumns.join(', ')}`);
      return false;
    }
    
    return true;
  } catch (error) {
    logger.error('Error validating payments table:', error);
    return false;
  }
};

/**
 * Validates the database schema by checking if all required tables exist
 * @returns {Promise<{valid: boolean, missingTables: string[]}>} Validation result
 */
export const validateDatabaseSchema = async () => {
  try {
    const existingTables = await getAllTables();
    const missingTables = requiredTables.filter(table => !existingTables.includes(table));
    
    if (missingTables.length > 0) {
      logger.warn(`Missing required tables: ${missingTables.join(', ')}`);
      return { valid: false, missingTables };
    }
    
    // Additional validation for critical tables
    const isPaymentsTableValid = await validatePaymentsTable();
    
    if (!isPaymentsTableValid) {
      logger.warn('Payments table structure is invalid');
      return { valid: false, invalidTables: ['payments'] };
    }
    
    logger.info('Database schema validation passed');
    return { valid: true, missingTables: [] };
  } catch (error) {
    logger.error('Database schema validation failed:', error);
    return { valid: false, error: error.message };
  }
};

/**
 * Creates the payments table if it doesn't exist
 */
export const createPaymentsTable = async () => {
  const sql = `
    CREATE TABLE IF NOT EXISTS payments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_email VARCHAR(255) NOT NULL,
      username VARCHAR(255) NOT NULL,
      product_id INT NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      screenshot_url VARCHAR(255) NOT NULL,
      status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
      transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_email (user_email),
      INDEX idx_username (username),
      INDEX idx_product_id (product_id),
      INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;
  
  try {
    await pool.query(sql);
    logger.info('Payments table created or already exists');
    return true;
  } catch (error) {
    logger.error('Error creating payments table:', error);
    return false;
  }
};

/**
 * Initialize database schema - creates missing tables
 */
export const initializeDatabaseSchema = async () => {
  try {
    const { valid, missingTables } = await validateDatabaseSchema();
    
    if (!valid) {
      logger.warn('Database validation failed, attempting to create missing tables');
      
      if (missingTables.includes('payments')) {
        await createPaymentsTable();
      }
      
      // Re-validate after creating tables
      const result = await validateDatabaseSchema();
      if (!result.valid) {
        logger.error('Database initialization failed');
        return false;
      }
    }
    
    logger.info('Database schema initialization completed successfully');
    return true;
  } catch (error) {
    logger.error('Database initialization error:', error);
    return false;
  }
}; 
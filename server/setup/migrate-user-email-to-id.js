import { getDbPool } from '../config/db-helper.js';
import { logger } from '../utils/logger.js';

/**
 * Migration script to update database schema from user_email to user_id
 * This addresses the inconsistency in foreign key references
 */
async function migrateUserEmailToId() {
  logger.info('Starting migration: user_email to user_id');
  
  const pool = await getDbPool();
  const connection = await pool.getConnection();
  
  try {
    // Start transaction for safety
    await connection.beginTransaction();
    
    logger.info('Creating backup tables...');
    
    // Create backup tables first
    await connection.query('CREATE TABLE IF NOT EXISTS payments_backup LIKE payments');
    await connection.query('INSERT INTO payments_backup SELECT * FROM payments');
    
    await connection.query('CREATE TABLE IF NOT EXISTS user_access_backup LIKE user_access');
    await connection.query('INSERT INTO user_access_backup SELECT * FROM user_access');
    
    await connection.query('CREATE TABLE IF NOT EXISTS user_progress_backup LIKE user_progress');
    await connection.query('INSERT INTO user_progress_backup SELECT * FROM user_progress');
    
    await connection.query('CREATE TABLE IF NOT EXISTS purchase_history_backup LIKE purchase_history');
    await connection.query('INSERT INTO purchase_history_backup SELECT * FROM purchase_history');

    // Check if user_video_progress table exists
    const [tables] = await connection.query("SHOW TABLES LIKE 'user_video_progress'");
    if (tables.length > 0) {
      await connection.query('CREATE TABLE IF NOT EXISTS user_video_progress_backup LIKE user_video_progress');
      await connection.query('INSERT INTO user_video_progress_backup SELECT * FROM user_video_progress');
      logger.info('Backed up user_video_progress table');
    }

    logger.info('Altering user_access table...');
    
    // Step 1: Add user_id column to user_access
    await connection.query('ALTER TABLE user_access ADD COLUMN user_id INT');
    
    // Step 2: Update user_id based on email
    await connection.query(`
      UPDATE user_access ua
      JOIN users u ON ua.user_email = u.email
      SET ua.user_id = u.id
    `);
    
    // Step 3: Drop foreign key constraints (if any) and recreate
    await connection.query('ALTER TABLE user_access DROP COLUMN user_email');
    await connection.query('ALTER TABLE user_access ADD FOREIGN KEY (user_id) REFERENCES users(id)');
    await connection.query('ALTER TABLE user_access DROP INDEX unique_user_product');
    await connection.query('ALTER TABLE user_access ADD UNIQUE KEY unique_user_product (user_id, product_id)');
    
    logger.info('Altering user_progress table...');
    
    // Step 1: Add user_id column to user_progress
    await connection.query('ALTER TABLE user_progress ADD COLUMN user_id INT');
    
    // Step 2: Update user_id based on email
    await connection.query(`
      UPDATE user_progress up
      JOIN users u ON up.user_email = u.email
      SET up.user_id = u.id
    `);
    
    // Step 3: Drop constraints and recreate with user_id
    await connection.query('ALTER TABLE user_progress DROP COLUMN user_email');
    await connection.query('ALTER TABLE user_progress ADD FOREIGN KEY (user_id) REFERENCES users(id)');
    await connection.query('ALTER TABLE user_progress DROP INDEX unique_user_content');
    await connection.query('ALTER TABLE user_progress ADD UNIQUE KEY unique_user_content (user_id, content_id)');
    
    logger.info('Altering purchase_history table...');
    
    // Step 1: Add user_id column to purchase_history
    await connection.query('ALTER TABLE purchase_history ADD COLUMN user_id INT');
    
    // Step 2: Update user_id based on email
    await connection.query(`
      UPDATE purchase_history ph
      JOIN users u ON ph.user_email = u.email
      SET ph.user_id = u.id
    `);
    
    // Step 3: Drop and recreate constraints
    await connection.query('ALTER TABLE purchase_history DROP COLUMN user_email');
    await connection.query('ALTER TABLE purchase_history ADD FOREIGN KEY (user_id) REFERENCES users(id)');
    
    // If user_video_progress table exists, update it too
    if (tables.length > 0) {
      logger.info('Altering user_video_progress table...');
      
      // Step 1: Add user_id column
      await connection.query('ALTER TABLE user_video_progress ADD COLUMN user_id INT');
      
      // Step 2: Update user_id based on email
      await connection.query(`
        UPDATE user_video_progress uvp
        JOIN users u ON uvp.user_email = u.email
        SET uvp.user_id = u.id
      `);
      
      // Step 3: Drop email column and add constraints
      await connection.query('ALTER TABLE user_video_progress DROP COLUMN user_email');
      await connection.query('ALTER TABLE user_video_progress ADD FOREIGN KEY (user_id) REFERENCES users(id)');
    }
    
    logger.info('Altering payments table...');
    
    // The payments table is special since we might have emails from users who haven't registered yet
    // Step 1: Add user_id column to payments
    await connection.query('ALTER TABLE payments ADD COLUMN user_id INT');
    
    // Step 2: Update user_id based on email for existing users
    await connection.query(`
      UPDATE payments p
      JOIN users u ON p.user_email = u.email
      SET p.user_id = u.id
    `);
    
    // Step 3: We keep the user_email column in payments for now, as it might contain emails
    // from users who haven't registered yet
    await connection.query('ALTER TABLE payments ADD INDEX idx_user_id (user_id)');
    
    // Commit transaction
    await connection.commit();
    logger.info('Migration completed successfully');
    
    // Log tables where email is still used
    logger.info('Note: user_email is still kept in the payments table for backward compatibility');
    
  } catch (error) {
    // Rollback transaction on error
    await connection.rollback();
    logger.error(`Migration failed: ${error.message}`);
    logger.info('Rolling back changes. Original data can be restored from backup tables if needed.');
    throw error;
  } finally {
    // Release connection
    connection.release();
  }
}

// Execute the migration
migrateUserEmailToId()
  .then(() => {
    logger.info('Migration script completed');
    process.exit(0);
  })
  .catch(error => {
    logger.error(`Migration script failed: ${error.stack}`);
    process.exit(1);
  }); 
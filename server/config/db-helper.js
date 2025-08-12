/**
 * Database helper functions with robust connection handling
 */
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

dotenv.config();

// Connection configuration options with fallbacks
const DEFAULT_CONFIG = {
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'cyber_sanctuary',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let pool = null;
let connectionAttempts = 0;
const MAX_CONNECTION_ATTEMPTS = 5;
const CONNECTION_RETRY_DELAY = 5000; // 5 seconds

/**
 * Create and get a database connection pool with robust error handling
 */
export const getDbPool = async () => {
  // If pool already exists, return it
  if (pool) {
    try {
      const connection = await pool.getConnection();
      connection.release();
      connectionAttempts = 0;
      return pool;
    } catch (error) {
      logger.warn('Existing pool connection failed, will create new pool', error);
      pool = null;
    }
  }

  connectionAttempts++;
  if (connectionAttempts > MAX_CONNECTION_ATTEMPTS) {
    logger.error('All database connection attempts failed. Exiting...');
    throw new Error('Maximum database connection attempts exceeded');
  }

  try {
    logger.info('Attempting to connect using environment variables');
    const config = {
      host: process.env.DB_HOST || DEFAULT_CONFIG.host,
      user: process.env.DB_USER || DEFAULT_CONFIG.user,
      password: process.env.DB_PASSWORD || DEFAULT_CONFIG.password,
      database: process.env.DB_NAME || DEFAULT_CONFIG.database,
      waitForConnections: true,
      connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10'),
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      connectTimeout: 10000,
      namedPlaceholders: true
    };
    
    pool = mysql.createPool(config);
    const connection = await pool.getConnection();
    connection.release();
    logger.info('Database connection established successfully');
    return pool;
  } catch (error) {
    logger.error(`Database connection attempt failed (${MAX_CONNECTION_ATTEMPTS - connectionAttempts} retries left)`);
    
    if (connectionAttempts < MAX_CONNECTION_ATTEMPTS) {
      logger.info(`Retrying database connection in ${CONNECTION_RETRY_DELAY/1000} seconds...`);
      await new Promise(resolve => setTimeout(resolve, CONNECTION_RETRY_DELAY));
      return getDbPool();
    }
    
    throw error;
  }
};

/**
 * Execute database operations within a transaction
 */
export const withTransaction = async (callback) => {
  const pool = await getDbPool();
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Check database connection health
 */
export const checkDatabaseHealth = async () => {
  try {
    const pool = await getDbPool();
    const [result] = await pool.query('SELECT 1 AS health_check');
    return result[0].health_check === 1;
  } catch (error) {
    logger.error('Database health check failed:', error);
    return false;
  }
};

/**
 * Create required database tables if they don't exist
 */
export const createRequiredTables = async (pool) => {
  try {
    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('user', 'admin') DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_role (role)
      )
    `);
    
    // Products table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type ENUM('course', 'tool') NOT NULL,
        price DECIMAL(10, 2) DEFAULT 0,
        slug VARCHAR(255) NOT NULL UNIQUE,
        image_url VARCHAR(255),
        purchases INT DEFAULT 0,
        short_description TEXT,
        specifications TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        last_update TIMESTAMP NULL,
        INDEX idx_type (type)
      )
    `);
    
    // Payments table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_email VARCHAR(255) NOT NULL,
        product_id INT NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        screenshot_url VARCHAR(255),
        transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        INDEX idx_user_email (user_email),
        INDEX idx_status (status)
      )
    `);
    
    // User access table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_access (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_email VARCHAR(255) NOT NULL,
        product_id INT NOT NULL,
        granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        UNIQUE KEY unique_access (user_email, product_id)
      )
    `);
    
    logger.info('Database tables created successfully');
  } catch (error) {
    logger.error('Error creating tables:', error);
    throw error;
  }
};

/**
 * Execute a query with retry capability
 */
export const query = async (sql, params = [], retries = 3) => {
  const pool = await getDbPool();
  let attempts = 0;
  let lastError = null;
  
  while (attempts <= retries) {
    try {
      const [results] = await pool.execute(sql, params);
      return results;
    } catch (error) {
      lastError = error;
      attempts++;
      
      // Log the error details
      logger.error(`Query error (attempt ${attempts}/${retries + 1}): ${error.message}`, {
        sql: sql.substring(0, 100), // Only log part of the query to avoid sensitive data
        error: error.code
      });
      
      // Don't retry certain errors
      if (
        error.code === 'ER_DUP_ENTRY' || 
        error.code === 'ER_NO_SUCH_TABLE' ||
        error.code === 'ER_BAD_FIELD_ERROR' ||
        error.code === 'ER_PARSE_ERROR'
      ) {
        throw error;
      }
      
      if (attempts <= retries) {
        // Gradually increase wait time between retries (exponential backoff)
        const delay = Math.min(100 * Math.pow(2, attempts), 2000);
        logger.info(`Retrying query in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
};

/**
 * Insert test data if tables are empty
 */
export const insertTestData = async (pool) => {
  try {
    // Check if any products exist
    const [products] = await pool.query('SELECT COUNT(*) as count FROM products');
    
    // Check if any users exist besides admin
    const [users] = await pool.query('SELECT COUNT(*) as count FROM users WHERE role != "admin"');
    
    logger.info('Current data counts:', {
      products: products[0].count,
      users: users[0].count
    });
    
    // Only proceed if no data exists
    if (products[0].count === 0) {
      logger.info('No products found, skipping test data insertion');
    }
    
  } catch (error) {
    logger.error('Error inserting test data:', error);
    throw error;
  }
};

export async function ensureCourseCommentsTable() {
  const pool = await getDbPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS course_comments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      course_id INT NOT NULL,
      user_id INT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      likes INT NOT NULL DEFAULT 0,
      FOREIGN KEY (course_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

export async function ensureCourseReviewsTable() {
  const pool = await getDbPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS course_reviews (
      id INT AUTO_INCREMENT PRIMARY KEY,
      course_id INT NOT NULL,
      user_id INT NOT NULL,
      display_name VARCHAR(100) NULL,
      content TEXT NOT NULL,
      rating INT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  
  // Check if display_name column exists, add it if it doesn't
  try {
    const [columns] = await pool.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'course_reviews' 
      AND COLUMN_NAME = 'display_name'
    `);
    
    if (columns.length === 0) {
      await pool.query(`
        ALTER TABLE course_reviews 
        ADD COLUMN display_name VARCHAR(100) NULL AFTER user_id
      `);
      console.log('Added display_name column to course_reviews table');
    }
  } catch (error) {
    console.error('Error checking/adding display_name column:', error);
  }
}
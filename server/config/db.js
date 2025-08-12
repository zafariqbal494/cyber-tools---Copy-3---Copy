import mysql from 'mysql2/promise';
import { DatabaseError } from '../utils/errors.js';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

dotenv.config();

// Database configuration from environment variables
// DATABASE_URL format: mysql://user:password@host:port/database
const dbUrl = process.env.DATABASE_URL;
let poolConfig;

try {
  if (dbUrl) {
    // Parse the DATABASE_URL
    const url = new URL(dbUrl);
    
    poolConfig = {
      host: url.hostname,
      port: url.port || 3306,
      user: url.username,
      password: url.password || process.env.DB_PASSWORD || '',
      database: url.pathname.substring(1), // Remove leading '/'
      waitForConnections: true,
      connectionLimit: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT) : 25,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000, // 10 seconds
      connectTimeout: 10000, // 10 seconds
      acquireTimeout: 10000, // 10 seconds
    };
    
    logger.info(`Configured database connection to: ${url.hostname}:${url.port || 3306}/${url.pathname.substring(1)}`);
  } else {
    // Use individual environment variables
    poolConfig = {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'cyber_sanctuary',
      waitForConnections: true,
      connectionLimit: process.env.DB_CONNECTION_LIMIT ? parseInt(process.env.DB_CONNECTION_LIMIT) : 25,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000, // 10 seconds
      connectTimeout: 10000, // 10 seconds
      acquireTimeout: 10000, // 10 seconds
    };
    
    logger.info(`Configured database connection using environment variables`);
  }
} catch (error) {
  logger.error('Error parsing database configuration:', error.message);
  throw new Error('Database configuration failed');
}

// Create connection pool
const pool = mysql.createPool(poolConfig);

// Handle pool errors
pool.on('error', (err) => {
  logger.error('Unexpected database pool error:', err);
  
  // Critical errors should restart the application
  if (err.code === 'PROTOCOL_CONNECTION_LOST' || 
      err.code === 'ECONNREFUSED' ||
      err.code === 'ETIMEDOUT') {
    logger.error('Fatal database connection error. Restarting application...');
    process.exit(1); // PM2 or other process manager should restart
  }
});

// Initialize connection to verify configuration
(async () => {
  let retries = 5;
  
  while (retries > 0) {
    try {
      const connection = await pool.getConnection();
      logger.info('Database connection established successfully');
      
      // Test the connection with a simple query
      await connection.query('SELECT 1');
      connection.release();
      break;
    } catch (error) {
      logger.error(`Database connection attempt failed (${retries} retries left):`, error.message);
      retries--;
      
      if (retries === 0) {
        logger.error('All database connection attempts failed. Exiting...');
        process.exit(1);
      }
      
      // Wait 5 seconds before retrying
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
})();

/**
 * Execute database operations within a transaction
 * @param {Function} callback - Async function that receives a connection
 * @returns {Promise<any>} - The result from the callback
 */
export const withTransaction = async (callback) => {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        logger.error('Transaction rollback failed:', rollbackError);
      }
    }
    throw new DatabaseError(error.message, error.code);
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

/**
 * Execute a simple query with retry capability
 * @param {string} sql - SQL query string 
 * @param {Array} params - Query parameters
 * @param {number} retries - Number of retries (default: 1)
 * @returns {Promise<Array>} - Query results
 */
export const query = async (sql, params = [], retries = 1) => {
  let lastError;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const [results] = await pool.execute(sql, params);
      return results;
    } catch (error) {
      lastError = error;
      
      // Don't retry on some errors
      if (error.code === 'ER_DUP_ENTRY' || error.code === 'ER_NO_SUCH_TABLE') {
        throw new DatabaseError(error.message, error.code);
      }
      
      // Wait before retrying
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }
  
  // If we get here, all retries failed
  throw new DatabaseError(lastError.message, lastError.code);
};

// Export connection pool for direct access when needed
export default pool; 
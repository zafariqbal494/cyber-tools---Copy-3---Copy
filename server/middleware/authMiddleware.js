import { getDbPool } from '../config/db-helper.js';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger.js';

/**
 * Authentication middleware
 * Verifies the JWT token from cookies or authorization header
 */
export const authenticate = async (req, res, next) => {
  try {
    // Get token from cookie or authorization header
    const token = req.cookies?.token || 
                 (req.headers.authorization && req.headers.authorization.startsWith('Bearer') 
                  ? req.headers.authorization.split(' ')[1] 
                  : null);
    
    if (!token) {
      logger.warn('Authentication failed: No token provided');
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret_for_development');
      
      // Extract user ID from decoded token
      // The token contains { id: user_id } based on generateToken in auth.js
      const userId = decoded.id;
      
      if (!userId) {
        throw new Error('Invalid token payload: Missing user ID');
      }
      
      // Get database connection
      const pool = await getDbPool();
      
      // Fetch the user from the database
      const [users] = await pool.query(
        'SELECT id, email, role FROM users WHERE id = ?',
        [userId]
      );
      
      if (users.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'User not found or session expired. Please log in again.'
        });
      }
      
      // Set user in request
      req.user = users[0];
      
      next();
    } catch (error) {
      logger.warn(`Authentication failed: Invalid token - ${error.message}`);
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token. Please log in again.'
      });
    }
  } catch (error) {
    logger.error(`Error in authenticate middleware: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication'
    });
  }
};

/**
 * Admin authorization middleware
 * Checks if the authenticated user has admin role
 */
export const isAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      logger.warn('Admin check failed: User not authenticated');
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }
    
    if (req.user.role !== 'admin') {
      logger.warn(`Admin access attempt by non-admin user: ${req.user.id} (${req.user.email})`);
      return res.status(403).json({
        success: false,
        message: 'Admin access required. You do not have sufficient permissions.'
      });
    }
    
    next();
  } catch (error) {
    logger.error(`Error in isAdmin middleware: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Server error during authorization'
    });
  }
}; 
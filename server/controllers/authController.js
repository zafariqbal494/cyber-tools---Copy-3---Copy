import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { generateToken } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';
import { AppError } from '../utils/errors.js';

// Standard error response function
const sendErrorResponse = (res, statusCode, message, error = null) => {
  logger.error(message, error);
  return res.status(statusCode).json({
    success: false,
    message
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    // Use sanitized body from middleware
    const { email, password } = req.sanitizedBody || req.body;

    // Check if user already exists
    const [existingUsers] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const [result] = await pool.execute(
      'INSERT INTO users (email, password) VALUES (?, ?)',
      [email, hashedPassword]
    );

    if (result.affectedRows > 0) {
      // Get created user
      const [rows] = await pool.execute(
        'SELECT id, email, role FROM users WHERE id = ?',
        [result.insertId]
      );

      const user = rows[0];

      // Generate token
      const token = generateToken(user.id);

      // Set HTTP-only cookie
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      return res.status(201).json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          role: user.role,
          token
        }
      });
    } else {
      return next(new AppError('Failed to create user', 500));
    }
  } catch (error) {
    return next(new AppError('Error registering user', 500, error));
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    logger.info('Login attempt', { email: req.body.email });
    // Use sanitized body from middleware
    const { email, password } = req.sanitizedBody || req.body;

    // Check if user exists
    let users;
    try {
      logger.debug('Querying database for user');
      [users] = await pool.execute(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      logger.debug('Database query completed', { userFound: users.length > 0 });
    } catch (dbError) {
      logger.error('Database error during login', { error: dbError.message });
      return next(new AppError('Database error during authentication', 500, dbError));
    }

    const user = users[0];

    if (!user) {
      logger.warn('Login attempt with invalid email', { email });
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if password matches
    let isMatch;
    try {
      logger.debug('Comparing passwords');
      isMatch = await bcrypt.compare(password, user.password);
      logger.debug('Password comparison completed');
    } catch (bcryptError) {
      logger.error('Password comparison error', { error: bcryptError.message });
      return next(new AppError('Authentication error', 500, bcryptError));
    }

    if (!isMatch) {
      logger.warn('Login attempt with invalid password', { email });
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user.id);

    // Set HTTP-only cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    
    // Record login history
    try {
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
      const userAgent = req.headers['user-agent'];
      
      await pool.execute(
        'INSERT INTO user_login_history (user_id, ip_address, user_agent) VALUES (?, ?, ?)',
        [user.id, ip, userAgent]
      );
      logger.debug('Recorded login history', { userId: user.id });
    } catch (historyError) {
      // Don't fail the login if recording history fails
      logger.error('Failed to record login history', { error: historyError.message });
    }

    logger.info('User logged in successfully', { userId: user.id });
    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        token
      }
    });
  } catch (error) {
    logger.error('Login error', { error: error.message, stack: error.stack });
    return next(new AppError('Authentication failed', 500, error));
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logoutUser = (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
  
  logger.info('User logged out', { userId: req.user.id });
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
export const getCurrentUser = async (req, res, next) => {
  try {
    const user = req.user;
    
    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    logger.error('Get current user error:', error);
    return next(new AppError('Error retrieving user data', 500, error));
  }
};

// @desc    Refresh JWT token
// @route   POST /api/auth/refresh-token
// @access  Private
export const refreshToken = async (req, res, next) => {
  try {
    // User is already validated by the protect middleware
    const user = req.user;
    
    // Generate new token
    const token = generateToken(user.id);
    
    // Set HTTP-only cookie with new token
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    
    logger.info('Token refreshed successfully', { userId: user.id });
    return res.status(200).json({
      success: true,
      token
    });
  } catch (error) {
    logger.error('Token refresh error:', error);
    return next(new AppError('Error refreshing token', 500, error));
  }
};
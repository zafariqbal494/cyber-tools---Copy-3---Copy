import { logger } from '../utils/logger.js';
import { AppError } from '../utils/errors.js';

/**
 * Global error handling middleware for Express
 */
export const errorHandler = (err, req, res, next) => {
  // Log the error
  logger.error(`${err.name}: ${err.message}`, { 
    stack: err.stack,
    path: req.originalUrl,
    method: req.method
  });

  // Handle custom application errors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors && { errors: err.errors })
    });
  }
  
  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired'
    });
  }
  
  // Handle Multer errors (file uploads)
  if (err.name === 'MulterError') {
    let message = 'File upload error';
    
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        message = 'File is too large';
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Too many files uploaded';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Unexpected field';
        break;
      default:
        message = err.message;
    }
    
    return res.status(400).json({
      success: false,
      message
    });
  }
  
  // Handle database errors
  if (err.code && err.code.startsWith('ER_')) {
    // MySQL error codes start with ER_
    let message = 'Database error';
    
    // Map common MySQL errors to user-friendly messages
    switch (err.code) {
      case 'ER_DUP_ENTRY':
        message = 'Duplicate entry for unique field';
        break;
      case 'ER_NO_REFERENCED_ROW':
      case 'ER_NO_REFERENCED_ROW_2':
        message = 'Referenced record does not exist';
        break;
      default:
        message = 'Database operation failed';
    }
    
    return res.status(500).json({
      success: false,
      message
    });
  }
  
  // Default server error
  const statusCode = err.statusCode || 500;
  
  // In development, send the error details
  if (process.env.NODE_ENV === 'development') {
    return res.status(statusCode).json({
      success: false,
      message: err.message,
      stack: err.stack
    });
  }
  
  // In production, send a generic message
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Internal server error' : err.message
  });
}; 
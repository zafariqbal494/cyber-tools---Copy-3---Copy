import { logger } from '../utils/logger.js';
import xss from 'xss';

/**
 * Middleware to sanitize request inputs to prevent XSS attacks
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeInputs = (req, res, next) => {
  // Skip sanitization for file uploads and multipart form data
  if (req.is('multipart/form-data')) {
    return next();
  }

  try {
    // Create sanitized body object
    req.sanitizedBody = {};

    // Process body for POST/PUT/PATCH requests
    if (req.body && Object.keys(req.body).length > 0) {
      for (const [key, value] of Object.entries(req.body)) {
        req.sanitizedBody[key] = sanitizeValue(value);
      }
    }

    // Process query parameters
    if (req.query && Object.keys(req.query).length > 0) {
      req.sanitizedQuery = {};
      for (const [key, value] of Object.entries(req.query)) {
        req.sanitizedQuery[key] = sanitizeValue(value);
      }
    }

    // Continue to next middleware
    next();
  } catch (error) {
    logger.error('Input sanitization error:', error);
    next(error);
  }
};

/**
 * Sanitize a value (recursively if needed)
 * @param {any} value - Value to sanitize
 * @returns {any} - Sanitized value
 */
const sanitizeValue = (value) => {
  // Handle null or undefined
  if (value === null || value === undefined) {
    return value;
  }

  // Handle strings - apply XSS filtering
  if (typeof value === 'string') {
    return xss(value);
  }

  // Handle arrays - sanitize each element
  if (Array.isArray(value)) {
    return value.map(item => sanitizeValue(item));
  }

  // Handle objects - sanitize each property
  if (typeof value === 'object') {
    const sanitizedObj = {};
    for (const [key, val] of Object.entries(value)) {
      sanitizedObj[key] = sanitizeValue(val);
    }
    return sanitizedObj;
  }

  // Return numbers, booleans, etc. as is
  return value;
};

/**
 * Middleware factory for validating request schema
 * @param {Object} schema - Validation schema
 * @returns {Function} - Express middleware
 */
export const validateSchema = (schema) => {
  return (req, res, next) => {
    try {
      // Use sanitized body if available, otherwise use regular body
      const dataToValidate = req.sanitizedBody || req.body;
      
      const validatedData = schema.safeParse(dataToValidate);
      
      if (!validatedData.success) {
        const errors = validatedData.error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message
        }));
        
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors
        });
      }
      
      // Replace req.body with validated data
      req.validatedData = validatedData.data;
      next();
    } catch (error) {
      logger.error('Schema validation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal validation error'
      });
    }
  };
};

export default {
  sanitizeInputs,
  validateSchema
}; 
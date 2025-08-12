import { logger } from '../utils/logger.js';

/**
 * Middleware to validate request body using Zod schema
 * @param {Object} schema - Zod schema to validate against
 */
export const validateBody = (schema) => (req, res, next) => {
  try {
    // Parse and validate the request body
    const validatedData = schema.parse(req.body);
    
    // Replace request body with validated data
    req.body = validatedData;
    next();
  } catch (error) {
    logger.warn('Body validation failed:', error.errors);
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message
      }))
    });
  }
};

/**
 * Middleware to validate URL parameters using Zod schema
 * @param {Object} schema - Zod schema to validate against
 */
export const validateParams = (schema) => (req, res, next) => {
  try {
    // Parse and validate URL parameters
    const validatedData = schema.parse(req.params);
    
    // Replace request params with validated data
    req.params = validatedData;
    next();
  } catch (error) {
    logger.warn('Params validation failed:', error.errors);
    
    return res.status(400).json({
      success: false,
      message: 'Invalid parameters',
      errors: error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message
      }))
    });
  }
};

/**
 * Middleware to validate query string parameters using Zod schema
 * @param {Object} schema - Zod schema to validate against
 */
export const validateQuery = (schema) => (req, res, next) => {
  try {
    // Parse and validate query parameters
    const validatedData = schema.parse(req.query);
    
    // Replace request query with validated data
    req.query = validatedData;
    next();
  } catch (error) {
    logger.warn('Query validation failed:', error.errors);
    
    return res.status(400).json({
      success: false,
      message: 'Invalid query parameters',
      errors: error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message
      }))
    });
  }
}; 
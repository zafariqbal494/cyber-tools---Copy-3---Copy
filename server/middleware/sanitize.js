import xss from 'xss';

/**
 * Recursive function to sanitize objects
 * @param {Object|Array|string} data - Data to sanitize
 * @returns {Object|Array|string} Sanitized data
 */
const sanitizeData = (data) => {
  if (typeof data === 'string') {
    return xss(data);
  }
  
  if (Array.isArray(data)) {
    return data.map(item => sanitizeData(item));
  }
  
  if (data !== null && typeof data === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(data)) {
      sanitized[key] = sanitizeData(value);
    }
    return sanitized;
  }
  
  return data;
};

/**
 * Middleware to sanitize request body
 */
export const sanitizeBody = (req, res, next) => {
  if (req.body) {
    req.body = sanitizeData(req.body);
  }
  next();
};

/**
 * Middleware to sanitize request params
 */
export const sanitizeParams = (req, res, next) => {
  if (req.params) {
    req.params = sanitizeData(req.params);
  }
  next();
};

/**
 * Middleware to sanitize request query
 */
export const sanitizeQuery = (req, res, next) => {
  if (req.query) {
    req.query = sanitizeData(req.query);
  }
  next();
};

/**
 * Combined middleware to sanitize all request data
 */
export const sanitizeAll = (req, res, next) => {
  if (req.body) {
    req.body = sanitizeData(req.body);
  }
  
  if (req.params) {
    req.params = sanitizeData(req.params);
  }
  
  if (req.query) {
    req.query = sanitizeData(req.query);
  }
  
  next();
}; 
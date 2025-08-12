import rateLimit from 'express-rate-limit';
import { logger } from '../utils/logger.js';

// Create base rate limiter
const createRateLimiter = (options) => {
  return rateLimit({
    windowMs: options.windowMs || 15 * 60 * 1000, // Default: 15 minutes
    max: options.max || 100, // Default: 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Use forwarded IP if available (for proxies) or request IP
      return req.headers['x-forwarded-for'] || req.ip;
    },
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === '/health' || req.path === '/api/health';
    },
    handler: (req, res, next, options) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        path: req.originalUrl,
        method: req.method,
        remaining: options.remaining,
        limit: options.limit,
      });
      return res.status(429).json({
        success: false,
        message: options.message || 'Too many requests, please try again later.'
      });
    },
    ...options,
  });
};

// Auth routes limiter (login, register)
export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Increased from 10 to 20 requests per 15 minutes window
  message: 'Too many login attempts, please try again after 15 minutes',
});

// API general limiter
export const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // Increased from 60 to 120 requests per minute
});

// Admin routes limiter
export const adminLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // Increased from 30 to 60 requests per minute
});

// High-volume endpoints limiter (like search, list operations)
export const highVolumeLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 300, // Allow 300 requests per minute for high-volume endpoints
});

// Export all limiters
export default {
  authLimiter,
  apiLimiter,
  adminLimiter,
  highVolumeLimiter
}; 
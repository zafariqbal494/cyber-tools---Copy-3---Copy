import express from 'express';
import { logger } from '../utils/logger.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiter to prevent abuse
const errorLogLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 50, // Limit each IP to 50 requests per windowMs
  message: { error: 'Too many error logs from this IP, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Client-side error logging endpoint
 */
router.post('/client-error', errorLogLimiter, (req, res) => {
  try {
    const { message, stack, componentName, additionalInfo, userAgent, url, timestamp } = req.body;
    
    // Log with structured data
    logger.error('Client Error', {
      message,
      stack,
      component: componentName,
      userAgent,
      url,
      timestamp,
      ip: req.ip,
      clientError: true,
      ...additionalInfo
    });
    
    res.status(200).json({ success: true });
  } catch (error) {
    logger.error('Error in client error logging endpoint', { error });
    res.status(500).json({ success: false });
  }
});

export default router; 
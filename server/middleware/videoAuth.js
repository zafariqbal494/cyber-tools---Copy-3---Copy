import crypto from 'crypto-js';
import dotenv from 'dotenv';
import { ForbiddenError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

dotenv.config();

// Secret key for video URL signing
const SECRET_KEY = process.env.VIDEO_SIGNING_SECRET || 'your-secret-key-change-in-production';

/**
 * Middleware to validate signed video URLs
 * Extracts signature, expiration and user from query params and validates them
 */
export const validateVideoSignature = (req, res, next) => {
  try {
    const { signature, expires, user } = req.query;
    
    // Check if all required parameters are present
    if (!signature || !expires || !user) {
      logger.warn('Missing required parameters for video access', { 
        path: req.path,
        ip: req.ip 
      });
      throw new ForbiddenError('Invalid video access parameters');
    }
    
    // Check if URL has expired
    const expiryTime = parseInt(expires, 10);
    const currentTime = Math.floor(Date.now() / 1000);
    
    if (expiryTime < currentTime) {
      logger.warn('Expired video access attempt', { 
        user,
        expiryTime,
        currentTime,
        ip: req.ip
      });
      throw new ForbiddenError('Video access link has expired');
    }
    
    // Verify signature
    const videoUrl = req.path; // The original video path without query params
    const data = `${videoUrl}|${user}|${expires}`;
    const expectedSignature = crypto.HmacSHA256(data, SECRET_KEY).toString();
    
    if (signature !== expectedSignature) {
      logger.warn('Invalid signature for video access', { 
        user,
        path: req.path,
        ip: req.ip
      });
      throw new ForbiddenError('Invalid video access signature');
    }
    
    // If we get here, the signature is valid
    logger.debug('Valid video access signature', { user, path: req.path });
    
    // Add user to request for potential further checks
    req.videoUser = decodeURIComponent(user);
    
    next();
  } catch (error) {
    next(error);
  }
}; 
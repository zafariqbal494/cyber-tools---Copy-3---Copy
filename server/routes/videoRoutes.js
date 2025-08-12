import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { validateVideoSignature } from '../middleware/videoAuth.js';
import { logger } from '../utils/logger.js';
import { NotFoundError } from '../utils/errors.js';

const router = express.Router();

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define videos directory path
const videosDir = path.join(__dirname, '../../uploads/videos');

/**
 * Route to serve video files with signature validation
 * All video access must include valid signature, expiration, and user params
 */
router.get('/:videoFile', validateVideoSignature, (req, res, next) => {
  try {
    const { videoFile } = req.params;
    const videoPath = path.join(videosDir, videoFile);
    
    // Check if file exists
    if (!fs.existsSync(videoPath)) {
      logger.warn('Video file not found', { videoFile, user: req.videoUser });
      throw new NotFoundError('Video file not found');
    }
    
    // Log access
    logger.info('Video access granted', { 
      videoFile, 
      user: req.videoUser,
      ip: req.ip
    });
    
    // Serve the video file using Express static sending
    res.sendFile(videoPath);
  } catch (error) {
    next(error);
  }
});

export default router; 
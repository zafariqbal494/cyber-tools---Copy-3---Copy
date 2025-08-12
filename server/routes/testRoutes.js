import express from 'express';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Simple test endpoint
router.get('/ping', (req, res) => {
  logger.info('Test ping endpoint called');
  res.status(200).json({ 
    success: true, 
    message: 'pong',
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({ 
    success: true, 
    status: 'healthy',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

// Echo endpoint
router.post('/echo', (req, res) => {
  logger.info('Test echo endpoint called');
  res.status(200).json({
    success: true,
    data: req.body,
    timestamp: new Date().toISOString()
  });
});

export default router; 
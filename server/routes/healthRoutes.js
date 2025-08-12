import express from 'express';
import pool from '../config/db.js';

const router = express.Router();

// @desc    Check API and database health
// @route   GET /health
// @access  Public
router.get('/', async (req, res) => {
  const healthcheck = {
    uptime: process.uptime(),
    timestamp: Date.now(),
    status: 'ok',
    services: {
      database: 'unknown'
    }
  };

  try {
    // Check database connection
    await pool.query('SELECT 1');
    healthcheck.services.database = 'up';
  } catch (error) {
    healthcheck.services.database = 'down';
    healthcheck.status = 'error';
  }

  // Send response based on overall status
  if (healthcheck.status === 'ok') {
    res.status(200).json(healthcheck);
  } else {
    res.status(503).json(healthcheck);
  }
});

export default router;
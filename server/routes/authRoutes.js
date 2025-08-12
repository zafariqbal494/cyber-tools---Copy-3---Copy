import express from 'express';
import { registerUser, loginUser, logoutUser, getCurrentUser, refreshToken } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validateSchema } from '../middleware/inputValidation.js';
import { validateLogin, validateRegister } from '../validations/authValidation.js';
import { authenticate, isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes with rate limiting and validation
router.post('/register', authLimiter, validateSchema(validateRegister), registerUser);
router.post('/login', authLimiter, validateSchema(validateLogin), loginUser);

// Protected routes
router.post('/logout', protect, logoutUser);
router.get('/me', protect, getCurrentUser);
router.post('/refresh-token', protect, refreshToken);

// Add a test route to check admin status
router.get('/check-admin', authenticate, isAdmin, (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'User is an admin',
    user: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role
    }
  });
});

export default router; 
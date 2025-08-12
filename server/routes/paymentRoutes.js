import express from 'express';
import { submitPayment, getPendingPayments, getAllPayments, updatePaymentStatus } from '../controllers/paymentController.js';
import { protect, admin } from '../middleware/auth.js';
import upload, { uploadErrorHandler } from '../middleware/upload.js';

const router = express.Router();

// Debug middleware to log request information
const debugPaymentRequest = (req, res, next) => {
  console.log('💡 Payment request received');
  console.log('- Headers:', JSON.stringify(req.headers));
  console.log('- Body keys:', Object.keys(req.body));
  console.log('- File:', req.file ? `${req.file.filename} (${req.file.size} bytes)` : 'No file attached');
  next();
};

// Middleware to handle both file uploads and base64 data
const handlePaymentData = (req, res, next) => {
  console.log('Processing payment data...', req.body);
  
  // If data is already processed or there's no file, continue
  if (req.file) {
    console.log('File upload detected:', req.file.filename);
    // If we have a file upload, set screenshot_url to the filename
    req.body.screenshot_url = req.file.filename;
  } else if (req.body.screenshot_url) {
    // We already have a screenshot_url from the frontend
    console.log('Screenshot URL provided in request body');
    
    // If screenshot_url is just a placeholder, provide a default
    if (req.body.screenshot_url === 'payment-screenshot') {
      console.log('Using default placeholder image');
      req.body.screenshot_url = 'placeholder-screenshot.png';
    }
  } else {
    console.log('No screenshot provided in any form');
    return res.status(400).json({
      success: false,
      message: 'Payment screenshot is required'
    });
  }
  
  // Verify other required fields
  if (!req.body.user_email) {
    return res.status(400).json({
      success: false,
      message: 'Email address is required'
    });
  }
  
  if (!req.body.product_id) {
    return res.status(400).json({
      success: false,
      message: 'Product ID is required'
    });
  }
  
  if (!req.body.amount) {
    return res.status(400).json({
      success: false,
      message: 'Payment amount is required'
    });
  }
  
  // Log all processed data at the end
  console.log('Payment data processed successfully:', {
    user_email: req.body.user_email,
    product_id: req.body.product_id,
    amount: req.body.amount,
    screenshot_url: req.body.screenshot_url
  });
  
  next();
};

// Error catching wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Public routes
router.post('/', 
  debugPaymentRequest,
  upload.single('screenshot'),
  uploadErrorHandler,
  handlePaymentData, 
  asyncHandler(submitPayment)
);

// Admin routes
router.get('/pending', protect, admin, asyncHandler(getPendingPayments));
router.get('/', protect, admin, asyncHandler(getAllPayments));
router.put('/:id/status', protect, admin, asyncHandler(updatePaymentStatus));

export default router; 
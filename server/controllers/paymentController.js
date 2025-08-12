import { getDbPool } from '../config/db-helper.js';
import { notifyAllWebhooks } from '../services/webhookService.js';
import { 
  sendAdminNotification, 
  sendPaymentPendingEmail, 
  sendPaymentApprovedEmail,
  sendPaymentRejectedEmail 
} from '../services/emailService.js';
import { generatePassword } from '../utils/passwordGenerator.js';
import { NotFoundError, DatabaseError, BadRequestError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import bcrypt from 'bcryptjs';
import { coursesCache } from '../utils/cache.js';

// @desc    Submit a new payment
// @route   POST /api/payments
// @access  Public
export const submitPayment = async (req, res) => {
  try {
    logger.info('Payment submission started', { body: req.body ? Object.keys(req.body) : 'no body' });
    
    // Check if we have the file in the request
    if (req.file) {
      logger.info('File received:', { filename: req.file.filename });
    }
    
    // Get required data from the request body
    const { user_email, username, product_id, amount, screenshot_url } = req.body;
    
    // Validate required fields
    if (!user_email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required for payment submission'
      });
    }
    
    if (!username) {
      return res.status(400).json({
        success: false,
        message: 'Username is required for payment submission'
      });
    }
    
    if (!product_id) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required for payment submission'
      });
    }
    
    if (!amount) {
      return res.status(400).json({
        success: false,
        message: 'Amount is required for payment submission'
      });
    }
    
    if (!screenshot_url && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Payment screenshot is required'
      });
    }
    
    // Use the uploaded file name if available, otherwise use the provided screenshot_url
    const finalScreenshotUrl = req.file ? req.file.filename : screenshot_url;
    
    try {
      // Get database connection pool with robust error handling
      const pool = await getDbPool();
      
      // Check if the product exists
      logger.info('Processing payment submission', { product_id });
      const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [product_id]);
      
      // If no product found by ID
      if (products.length === 0) {
        logger.warn('Product not found during payment submission', { product_id });
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }
      
      // We found the product
      const product = products[0];
      
      // Get user ID if user exists
      let userId = null;
      const [existingUsers] = await pool.query('SELECT id FROM users WHERE email = ?', [user_email]);
      if (existingUsers.length > 0) {
        userId = existingUsers[0].id;
      }
      
      // Insert payment record - include username field
      const [result] = await pool.query(
        'INSERT INTO payments (user_email, username, product_id, amount, screenshot_url) VALUES (?, ?, ?, ?, ?)',
        [user_email, username, product_id, amount, finalScreenshotUrl]
      );
      
      if (result.affectedRows > 0) {
        const paymentId = result.insertId;
        
        // Send email notifications if possible (don't block on this)
        try {
          // Make sure we have all required data before calling the email functions
          const paymentData = { 
            id: paymentId, 
            user_email, 
            username,
            amount, 
            screenshot_url: finalScreenshotUrl 
          };
          
          // Send notification to admin if the email service is available
          if (typeof sendAdminNotification === 'function') {
            await sendAdminNotification(paymentData, product);
            logger.info('Admin notification sent successfully', { payment_id: paymentId });
          }
          
          // Send confirmation to customer
          if (typeof sendPaymentPendingEmail === 'function') {
            await sendPaymentPendingEmail(paymentData, product);
            logger.info('Customer notification sent successfully', { payment_id: paymentId });
          }
        } catch (emailError) {
          logger.error('Email notification error', { 
            message: emailError.message, 
            payment_id: paymentId 
          });
          // Don't fail the request if email fails
        }
        
        return res.status(201).json({
          success: true,
          message: 'Payment submitted successfully. Awaiting admin approval.',
          data: {
            paymentId: paymentId
          }
        });
      } else {
        throw new DatabaseError('Failed to insert payment record');
      }
    } catch (dbError) {
      logger.error('Database operation error', { message: dbError.message, stack: dbError.stack });
      
      return res.status(500).json({
        success: false,
        message: 'Database error while processing payment. Please try again.'
      });
    }
  } catch (error) {
    logger.error('Unhandled payment submission error', { message: error.message, stack: error.stack });
    
    return res.status(500).json({
      success: false,
      message: 'An unexpected error occurred. Please try again or contact support.'
    });
  }
};

// @desc    Get all pending payments
// @route   GET /api/admin/payments/pending
// @access  Admin
export const getPendingPayments = async (req, res, next) => {
  try {
    const pool = await getDbPool();
    
    const [payments] = await pool.query(`
      SELECT p.id, p.user_email, p.amount, p.status, p.screenshot_url, 
             p.transaction_date, p.updated_at, pr.id as product_id, 
             pr.name as product_name, pr.type as product_type
      FROM payments p
      JOIN products pr ON p.product_id = pr.id
      WHERE p.status = 'pending'
      ORDER BY p.transaction_date DESC
    `);
    
    logger.info(`Admin retrieved ${payments.length} pending payments`);
    
    return res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    logger.error(`Error fetching pending payments: ${error.message}`);
    next(error);
  }
};

// @desc    Get all payments (with optional filtering)
// @route   GET /api/admin/payments
// @access  Admin
export const getAllPayments = async (req, res, next) => {
  try {
    const pool = await getDbPool();
    const { status, email } = req.query;
    
    let queryStr = `
      SELECT p.id, p.user_email, p.amount, p.status, p.screenshot_url, 
             p.transaction_date, p.updated_at, pr.id as product_id, 
             pr.name as product_name, pr.type as product_type
      FROM payments p
      JOIN products pr ON p.product_id = pr.id
    `;
    
    const queryParams = [];
    const conditions = [];
    
    if (status) {
      conditions.push('p.status = ?');
      queryParams.push(status);
    }
    
    if (email) {
      conditions.push('p.user_email LIKE ?');
      queryParams.push(`%${email}%`);
    }
    
    if (conditions.length > 0) {
      queryStr += ' WHERE ' + conditions.join(' AND ');
    }
    
    queryStr += ' ORDER BY p.transaction_date DESC';
    
    const [payments] = await pool.query(queryStr, queryParams);
    
    logger.info(`Admin retrieved ${payments.length} payments`);
    
    return res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    logger.error(`Error fetching payments: ${error.message}`);
    next(error);
  }
};

/**
 * Check if a user exists in the database
 * @param {string} email - User email
 * @returns {Promise<boolean>} True if user exists
 */
const checkUserExists = async (email) => {
  const pool = await getDbPool();
  const [users] = await pool.query(
    'SELECT * FROM users WHERE email = ?',
    [email]
  );
  return users.length > 0;
};

// @desc    Approve or reject a payment
// @route   PUT /api/payments/:id/status
// @access  Admin
export const updatePaymentStatus = async (req, res, next) => {
  try {
    logger.info('Payment status update started', { payment_id: req.params.id });
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status || !['approved', 'rejected'].includes(status)) {
      throw new BadRequestError('Invalid status provided');
    }
    
    // Get database connection
    const pool = await getDbPool();
    
    // Start a transaction
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      // Get payment details
      const [payments] = await connection.query(
        'SELECT * FROM payments WHERE id = ?',
        [id]
      );
      
      if (payments.length === 0) {
        throw new NotFoundError('Payment not found');
      }
      
      const payment = payments[0];
      logger.info('Processing payment status update', { payment_id: payment.id, new_status: status });
      
      // Get product details
      const [products] = await connection.query(
        'SELECT * FROM products WHERE id = ?',
        [payment.product_id]
      );
      
      if (products.length === 0) {
        throw new NotFoundError('Product not found');
      }
      
      const product = products[0];
      
      // Update payment status
      await connection.query(
        'UPDATE payments SET status = ? WHERE id = ?',
        [status, id]
      );
      
      let userId = null;
      const credentials = { email: payment.user_email };
      
      if (status === 'approved') {
        // Check if user exists
        const [users] = await connection.query(
          'SELECT * FROM users WHERE email = ?',
          [payment.user_email]
        );
        
        // Create user account if doesn't exist
        if (users.length === 0) {
          // Generate secure password for new user
          const password = generatePassword(12);
          const hashedPassword = await bcrypt.hash(password, 10);
          
          // Create user account
          const [userResult] = await connection.query(
            'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
            [payment.user_email, hashedPassword, 'user']
          );
          
          userId = userResult.insertId;
          
          // Add password to credentials for email
          credentials.password = password;
          logger.info('New user account created', { user_id: userId, email: payment.user_email });
        } else {
          userId = users[0].id;
        }
        
        // First, increment the product purchase count
        await connection.query(
          'UPDATE products SET purchases = purchases + 1 WHERE id = ?',
          [payment.product_id]
        );
        
        // Then, enroll the user in the course if it's a course
        if (product.type === 'course') {
          // Add to user_enrollments table, now using user_id instead of email
          await connection.query(
            'INSERT INTO user_enrollments (user_id, course_id, enrolled_date) VALUES (?, ?, CURRENT_TIMESTAMP) ON DUPLICATE KEY UPDATE enrolled_date = CURRENT_TIMESTAMP',
            [userId, payment.product_id]
          );
          
          // Invalidate the user's enrolled courses cache to ensure they see their new course immediately
          if (coursesCache && typeof coursesCache.delete === 'function') {
            coursesCache.delete(`enrolled_courses_${userId}`);
            logger.info(`Invalidated enrollment cache for user ${userId} after course enrollment`);
          }
          
          logger.info('User enrolled in course', { user_id: userId, course_id: payment.product_id });
        } else {
          // If it's a tool, add to user_access table
          await connection.query(
            'INSERT INTO user_access (user_id, product_id, granted_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON DUPLICATE KEY UPDATE granted_at = CURRENT_TIMESTAMP',
            [userId, payment.product_id]
          );
          
          logger.info('User granted access to tool', { user_id: userId, product_id: payment.product_id });
        }
        
        // Add to purchase history for recommendation engine
        await connection.query(
          'INSERT INTO purchase_history (user_id, product_id, purchase_date) VALUES (?, ?, CURRENT_TIMESTAMP)',
          [userId, payment.product_id]
        );
      }
      
      // Commit the transaction
      await connection.commit();
      
      // Send email notifications
      let emailSent = false;
      try {
        if (status === 'approved') {
          await sendPaymentApprovedEmail(payment, product, credentials);
          emailSent = true;
        } else if (status === 'rejected') {
          await sendPaymentRejectedEmail(payment, product);
          emailSent = true;
        }
      } catch (emailError) {
        logger.error('Email notification error', { message: emailError.message });
        // Don't fail the request if email fails
      }
      
      // Send webhook notification
      let webhookSent = false;
      try {
        const notificationPayload = {
          payment_id: payment.id,
          user_id: userId,
          user_email: payment.user_email,
          amount: payment.amount,
          product_id: payment.product_id,
          product_name: product.name,
          product_type: product.type,
          status: status,
          updated_at: new Date().toISOString()
        };
        
        // Notify webhooks about payment status change
        await notifyAllWebhooks(`payment.${status}`, notificationPayload);
        webhookSent = true;
      } catch (webhookError) {
        // Log webhook error but don't fail the request
        logger.error('Webhook notification failed', { message: webhookError.message });
      }
      
      return res.status(200).json({
        success: true,
        message: `Payment ${status === 'approved' ? 'approved' : 'rejected'} successfully`,
        data: {
          paymentId: id,
          status,
          credentials: status === 'approved' && credentials.password ? {
            email: credentials.email,
            password_generated: true
          } : null,
          notifications: {
            email: emailSent,
            webhook: webhookSent
          }
        }
      });
    } catch (error) {
      // Rollback transaction on error
      await connection.rollback();
      throw error;
    } finally {
      // Release connection back to the pool
      connection.release();
    }
  } catch (error) {
    logger.error('Payment status update error', { message: error.message });
    next(error);
  }
}; 
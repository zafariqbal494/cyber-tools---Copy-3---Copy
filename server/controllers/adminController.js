import { getDbPool } from '../config/db-helper.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Check if csv-writer is available
let createObjectCsvWriter;
try {
  const csvWriter = await import('csv-writer');
  createObjectCsvWriter = csvWriter.createObjectCsvWriter;
} catch (error) {
  logger.warn('csv-writer package is not available. Install it with: npm install csv-writer');
}

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/stats
// @access  Admin
export const getAdminStats = async (req, res, next) => {
  try {
    const pool = await getDbPool();

    // Get total courses
    const [coursesResult] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE type = "course"'
    );

    // Get total users
    const [usersResult] = await pool.query(
      'SELECT COUNT(*) as count FROM users WHERE role = "user"'
    );

    // Get total revenue
    const [revenueResult] = await pool.query(
      'SELECT SUM(amount) as total FROM payments WHERE status = "approved"'
    );

    // Get pending approvals
    const [pendingResult] = await pool.query(
      'SELECT COUNT(*) as count FROM payments WHERE status = "pending"'
    );

    // Get recent purchases - use user_id instead of user_email
    const [recentPurchases] = await pool.query(`
      SELECT p.id, u.id as user_id, u.email as user_email, p.amount, p.transaction_date as date, 
             pr.name as course_name, pr.id as course_id
      FROM payments p
      JOIN users u ON p.user_email = u.email
      JOIN products pr ON p.product_id = pr.id
      WHERE p.status = "approved"
      ORDER BY p.transaction_date DESC
      LIMIT 5
    `);

    // Get popular courses
    const [popularCourses] = await pool.query(`
      SELECT p.id, p.name, 
             COUNT(ue.id) as enrollment_count
      FROM products p
      LEFT JOIN user_enrollments ue ON p.id = ue.course_id
      WHERE p.type = "course"
      GROUP BY p.id
      ORDER BY enrollment_count DESC
      LIMIT 6
    `);

    logger.info(`Admin dashboard statistics retrieved by user ID: ${req.user.id}`);

    return res.status(200).json({
      success: true,
      data: {
        totalCourses: coursesResult[0]?.count || 0,
        totalUsers: usersResult[0]?.count || 0,
        totalRevenue: revenueResult[0]?.total || 0,
        pendingApprovals: pendingResult[0]?.count || 0,
        recentPurchases: recentPurchases || [],
        popularCourses: popularCourses || []
      }
    });
  } catch (error) {
    logger.error(`Error getting admin stats: ${error.message}`);
    next(error);
  }
};

// @desc    Get users enrolled in a course
// @route   GET /api/admin/courses/:courseId/users
// @access  Admin
export const getEnrolledUsers = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    
    // Validate courseId
    if (!courseId || isNaN(parseInt(courseId))) {
      throw new BadRequestError('Valid course ID is required');
    }

    const pool = await getDbPool();

    // Check if course exists
    const [courses] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND type = "course"',
      [courseId]
    );

    if (courses.length === 0) {
      throw new NotFoundError('Course not found');
    }

    // Get enrolled users with progress data - using user_id consistently
    const [users] = await pool.query(`
      SELECT u.id, u.email, u.role, u.created_at,
             ue.enrolled_date, ue.last_accessed,
             COUNT(DISTINCT uvp.video_id) as completed_videos,
             (SELECT COUNT(*) FROM course_videos cv 
              JOIN course_sections cs ON cv.section_id = cs.id 
              WHERE cs.course_id = ?) as total_videos
      FROM users u
      JOIN user_enrollments ue ON u.id = ue.user_id
      LEFT JOIN user_video_progress uvp ON u.id = uvp.user_id AND uvp.is_completed = TRUE
      WHERE ue.course_id = ?
      GROUP BY u.id
      ORDER BY ue.enrolled_date DESC
    `, [courseId, courseId]);

    // Calculate progress percentage for each user
    const usersWithProgress = users.map(user => {
      const progress = user.total_videos > 0 
        ? Math.round((user.completed_videos / user.total_videos) * 100) 
        : 0;

      return {
        ...user,
        progress
      };
    });

    logger.info(`Enrolled users for course ID ${courseId} retrieved by admin ID: ${req.user.id}`);

    return res.status(200).json({
      success: true,
      count: usersWithProgress.length,
      data: usersWithProgress
    });
  } catch (error) {
    logger.error(`Error getting enrolled users: ${error.message}`);
    next(error);
  }
};

// @desc    Export enrolled users to CSV
// @route   GET /api/admin/courses/:courseId/users/export
// @access  Admin
export const exportUsers = async (req, res, next) => {
  try {
    // Check if csv-writer is available
    if (!createObjectCsvWriter) {
      return res.status(500).json({
        success: false,
        message: 'CSV export functionality not available. Contact administrator.'
      });
    }

    const { courseId } = req.params;
    
    // Validate courseId
    if (!courseId || isNaN(parseInt(courseId))) {
      throw new BadRequestError('Valid course ID is required');
    }
    
    const pool = await getDbPool();

    // Check if course exists
    const [courses] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND type = "course"',
      [courseId]
    );

    if (courses.length === 0) {
      throw new NotFoundError('Course not found');
    }

    const course = courses[0];

    // Get enrolled users with consistent use of user_id
    const [users] = await pool.query(`
      SELECT u.id, u.email, ue.enrolled_date, ue.last_accessed,
             COUNT(DISTINCT uvp.video_id) as completed_videos,
             (SELECT COUNT(*) FROM course_videos cv 
              JOIN course_sections cs ON cv.section_id = cs.id 
              WHERE cs.course_id = ?) as total_videos
      FROM users u
      JOIN user_enrollments ue ON u.id = ue.user_id
      LEFT JOIN user_video_progress uvp ON u.id = uvp.user_id AND uvp.is_completed = TRUE
      WHERE ue.course_id = ?
      GROUP BY u.id
      ORDER BY ue.enrolled_date DESC
    `, [courseId, courseId]);

    // Prepare data for CSV
    const csvData = users.map(user => {
      const progress = user.total_videos > 0 
        ? Math.round((user.completed_videos / user.total_videos) * 100) 
        : 0;

      return {
        id: user.id,
        email: user.email,
        enrolled_date: user.enrolled_date ? new Date(user.enrolled_date).toLocaleDateString() : 'N/A',
        last_accessed: user.last_accessed ? new Date(user.last_accessed).toLocaleDateString() : 'Never',
        completed_videos: user.completed_videos || 0,
        total_videos: user.total_videos || 0,
        progress: `${progress}%`
      };
    });

    try {
      // Create uploads directory if it doesn't exist
      const uploadsDir = path.join(__dirname, '../uploads/exports');
      await fs.mkdir(uploadsDir, { recursive: true });

      // Sanitize course name for filename
      const sanitizedCourseName = course.name.replace(/[^a-zA-Z0-9]/g, '_');
      
      // Generate CSV filename
      const timestamp = new Date().toISOString().replace(/:/g, '-');
      const filename = `${sanitizedCourseName}_users_${timestamp}.csv`;
      const filepath = path.join(uploadsDir, filename);

      // Write CSV
      const csvWriter = createObjectCsvWriter({
        path: filepath,
        header: [
          { id: 'id', title: 'ID' },
          { id: 'email', title: 'Email' },
          { id: 'enrolled_date', title: 'Enrollment Date' },
          { id: 'last_accessed', title: 'Last Accessed' },
          { id: 'completed_videos', title: 'Completed Videos' },
          { id: 'total_videos', title: 'Total Videos' },
          { id: 'progress', title: 'Progress' }
        ]
      });

      await csvWriter.writeRecords(csvData);

      logger.info(`CSV export generated for course ID ${courseId} by admin ID: ${req.user.id}`);

      // Send file for download
      res.download(filepath, filename, (err) => {
        if (err) {
          logger.error(`Error sending CSV file: ${err.message}`);
          next(err);
          return;
        }

        // Delete the file after sending
        fs.unlink(filepath).catch(err => {
          logger.error(`Error deleting CSV file: ${err.message}`);
          // Don't fail if file cleanup fails
        });
      });
    } catch (fileError) {
      logger.error(`File operation error: ${fileError.message}`);
      next(new Error('Error generating CSV file. Please try again.'));
    }
  } catch (error) {
    logger.error(`Error exporting users: ${error.message}`);
    next(error);
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Admin
export const getUsers = async (req, res, next) => {
  try {
    const pool = await getDbPool();

    // Check if user_login_history table exists
    const [tables] = await pool.query(`
      SHOW TABLES LIKE 'user_login_history'
    `);
    
    let users;
    
    // Choose query based on whether user_login_history table exists
    if (tables.length > 0) {
      // If table exists, get users with their last login time
      [users] = await pool.query(`
        SELECT id, email, role, created_at, 
              (SELECT MAX(login_time) FROM user_login_history WHERE user_id = users.id) as last_login
        FROM users
        ORDER BY created_at DESC
      `);
    } else {
      // If table doesn't exist yet, get users without login history
      [users] = await pool.query(`
        SELECT id, email, role, created_at, NULL as last_login
        FROM users
        ORDER BY created_at DESC
      `);
    }
    
    logger.info(`Admin fetched all users: ${req.user.id}`);

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    logger.error(`Error getting users: ${error.message}`);
    next(error);
  }
};

// @desc    Create a new user
// @route   POST /api/admin/users
// @access  Admin
export const createUser = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }
    
    // Check if user already exists
    const pool = await getDbPool();
    const [existingUsers] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Create user
    const [result] = await pool.query(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      [email, hashedPassword, role || 'user']
    );
    
    if (result.affectedRows === 0) {
      throw new BadRequestError('Failed to create user');
    }
    
    logger.info(`Admin created new user: ${email}`);
    
    return res.status(201).json({
      success: true,
      message: 'User created successfully'
    });
  } catch (error) {
    logger.error(`Error creating user: ${error.message}`);
    next(error);
  }
};

// @desc    Update a user
// @route   PUT /api/admin/users/:id
// @access  Admin
export const updateUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const { email, password, role } = req.body;
    
    // Check that user exists
    const pool = await getDbPool();
    const [userCheck] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
    
    if (userCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Build update query
    let updateQuery = 'UPDATE users SET ';
    const updateParams = [];
    
    if (email) {
      updateQuery += 'email = ?, ';
      updateParams.push(email);
    }
    
    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      updateQuery += 'password = ?, ';
      updateParams.push(hashedPassword);
    }
    
    if (role) {
      updateQuery += 'role = ?, ';
      updateParams.push(role);
    }
    
    // Remove trailing comma
    updateQuery = updateQuery.slice(0, -2);
    
    // Add WHERE clause
    updateQuery += ' WHERE id = ?';
    updateParams.push(userId);
    
    // Execute update
    const [result] = await pool.query(updateQuery, updateParams);
    
    if (result.affectedRows === 0) {
      return res.status(400).json({
        success: false,
        message: 'Failed to update user'
      });
    }
    
    logger.info(`Admin updated user ID ${userId}`);
    
    return res.status(200).json({
      success: true,
      message: 'User updated successfully'
    });
  } catch (error) {
    logger.error(`Error updating user: ${error.message}`);
    next(error);
  }
};

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
// @access  Admin
export const deleteUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    
    // Don't allow deleting yourself
    if (userId === req.user.id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }
    
    const pool = await getDbPool();
    
    // Delete user
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    logger.info(`Admin deleted user ID ${userId}`);
    
    return res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    logger.error(`Error deleting user: ${error.message}`);
    next(error);
  }
}; 
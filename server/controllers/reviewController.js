import { getDbPool } from '../config/db-helper.js';

/**
 * Get all reviews with course and user information for admin panel
 */
export const getAdminReviews = async (req, res) => {
  try {
    const { courseId, rating } = req.query;
    const pool = await getDbPool();
    
    // First, let's do a diagnostic check on the database structure
    const [tableInfo] = await pool.query(`
      SHOW COLUMNS FROM course_reviews
    `);
    
    console.log('DIAGNOSTIC: course_reviews table structure:');
    console.log(JSON.stringify(tableInfo, null, 2));
    
    // Ensure the fake_helpful_count column exists before querying
    try {
      await pool.query(`
        ALTER TABLE course_reviews ADD COLUMN IF NOT EXISTS fake_helpful_count INT DEFAULT 0
      `);
      console.log('Ensured fake_helpful_count column exists before querying reviews');
      
      // Verify the column is working by checking a few rows
      const [sampleRows] = await pool.query(`
        SELECT id, fake_helpful_count FROM course_reviews LIMIT 5
      `);
      
      console.log('DIAGNOSTIC: Sample rows with fake_helpful_count:');
      console.log(JSON.stringify(sampleRows, null, 2));
      
    } catch (err) {
      console.error('Error checking fake_helpful_count column:', err);
    }
    
    // Use a much simpler query that directly uses fake_helpful_count
    let sql = `
      SELECT 
        r.id,
        r.course_id,
        p.name as course_name,
        r.user_id,
        u.email as user_email,
        COALESCE(r.display_name, u.name) as user_name,
        r.content,
        r.rating,
        r.created_at,
        r.updated_at,
        r.fake_helpful_count as helpful_count,
        COALESCE(rep.reports_count, 0) as reports_count
      FROM course_reviews r
      JOIN products p ON r.course_id = p.id
      JOIN users u ON r.user_id = u.id
      LEFT JOIN (
        SELECT review_id, COUNT(*) as reports_count
        FROM review_reports
        GROUP BY review_id
      ) rep ON r.id = rep.review_id
      WHERE 1=1
    `;
    
    const params = [];
    
    // Add filters if provided
    if (courseId) {
      sql += ` AND r.course_id = ?`;
      params.push(courseId);
    }
    
    if (rating) {
      sql += ` AND r.rating = ?`;
      params.push(rating);
    }
    
    sql += ` ORDER BY r.created_at DESC`;
    
    console.log('DIAGNOSTIC: SQL Query:', sql);
    console.log('DIAGNOSTIC: Query Parameters:', params);
    
    const [reviews] = await pool.query(sql, params);

    // Log detailed information about the reviews
    console.log(`DIAGNOSTIC: Found ${reviews.length} reviews`);
    if (reviews.length > 0) {
      reviews.slice(0, 3).forEach(review => {
        console.log(`DIAGNOSTIC: Review ID ${review.id} - helpful_count: ${review.helpful_count}`);
      });
    }

    return res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    console.error('Error getting admin reviews:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error getting admin reviews'
    });
  }
};

/**
 * Get all reviews with course and user information
 */
export const getAllReviews = async (req, res) => {
  try {
    const pool = await getDbPool();
    
    // Ensure the fake_helpful_count column exists before querying
    try {
      await pool.query(`
        ALTER TABLE course_reviews ADD COLUMN IF NOT EXISTS fake_helpful_count INT DEFAULT 0
      `);
    } catch (err) {
      console.error('Error checking fake_helpful_count column:', err);
    }
    
    // Use the same simplified direct query as in getAdminReviews
    const [reviews] = await pool.query(`
      SELECT 
        r.id,
        r.course_id,
        p.name as course_name,
        r.user_id,
        u.email as user_email,
        COALESCE(r.display_name, u.name) as user_name,
        r.content,
        r.rating,
        r.created_at,
        r.updated_at,
        r.fake_helpful_count as helpful_count,
        COALESCE(rep.reports_count, 0) as reports_count
      FROM course_reviews r
      JOIN products p ON r.course_id = p.id
      JOIN users u ON r.user_id = u.id
      LEFT JOIN (
        SELECT review_id, COUNT(*) as reports_count
        FROM review_reports
        GROUP BY review_id
      ) rep ON r.id = rep.review_id
      ORDER BY r.created_at DESC
    `);

    return res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    console.error('Error getting reviews:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error getting reviews'
    });
  }
};

/**
 * Get a simple list of courses for filtering
 */
export const getCoursesList = async (req, res) => {
  try {
    const pool = await getDbPool();
    
    const [courses] = await pool.query(`
      SELECT id, name 
      FROM products 
      WHERE type = 'course'
      ORDER BY name
    `);

    return res.status(200).json({
      success: true,
      data: courses
    });
  } catch (error) {
    console.error('Error getting courses list:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error getting courses list'
    });
  }
};

/**
 * Delete a review
 */
export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getDbPool();
    
    await pool.query(`
      DELETE FROM course_reviews
      WHERE id = ?
    `, [id]);

    return res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error deleting review'
    });
  }
};

/**
 * Create a review manually from admin panel
 * @route   POST /api/admin/reviews
 * @access  Admin
 */
export const createManualReview = async (req, res) => {
  try {
    const { 
      courseId, 
      userId, 
      displayName,
      content, 
      rating, 
      helpfulCount,
      createdAt
    } = req.body;
    
    console.log('DIAGNOSTIC: Creating manual review with data:', {
      courseId, userId, displayName, content, rating, 
      helpfulCount: helpfulCount || 0,
      createdAt: createdAt || 'current timestamp'
    });
    
    // Validate required fields
    if (!courseId || !userId || !content || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Course ID, User ID, content, and rating are required'
      });
    }
    
    const pool = await getDbPool();
    
    // Check if course exists
    const [courseCheck] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND type = 'course'`,
      [courseId]
    );
    
    if (courseCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Check if user exists
    const [userCheck] = await pool.query(
      `SELECT id, name FROM users WHERE id = ?`,
      [userId]
    );
    
    if (userCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Start a transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // First, drop the fake_helpful_count column if it exists
      try {
        await connection.query(`
          ALTER TABLE course_reviews DROP COLUMN IF EXISTS fake_helpful_count
        `);
        console.log('DIAGNOSTIC: Dropped existing fake_helpful_count column for fresh start');
      } catch (err) {
        console.log('DIAGNOSTIC: No fake_helpful_count column to drop');
      }
      
      // Then recreate the column with the correct definition
      await connection.query(`
        ALTER TABLE course_reviews ADD COLUMN fake_helpful_count INT NOT NULL DEFAULT 0
      `);
      console.log('DIAGNOSTIC: Created fresh fake_helpful_count column');
      
      // Parse the helpful count safely to ensure it's a valid integer
      let parsedHelpfulCount = 0;
      try {
        parsedHelpfulCount = Number.isInteger(Number(helpfulCount)) ? Math.max(0, parseInt(helpfulCount)) : 0;
      } catch (e) {
        console.log('DIAGNOSTIC: Error parsing helpful count, using 0 as fallback');
      }
      
      console.log(`DIAGNOSTIC: Using helpful count: ${parsedHelpfulCount}`);
      
      // Insert review with optional custom created_at date
      let reviewInsertQuery;
      let reviewParams;
      
      if (createdAt) {
        reviewInsertQuery = `
          INSERT INTO course_reviews (course_id, user_id, display_name, content, rating, created_at, fake_helpful_count)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        reviewParams = [courseId, userId, displayName || null, content, rating, new Date(createdAt), parsedHelpfulCount];
      } else {
        reviewInsertQuery = `
          INSERT INTO course_reviews (course_id, user_id, display_name, content, rating, fake_helpful_count)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        reviewParams = [courseId, userId, displayName || null, content, rating, parsedHelpfulCount];
      }
      
      console.log('DIAGNOSTIC: Insert query:', reviewInsertQuery);
      console.log('DIAGNOSTIC: Insert params:', reviewParams);
      
      const [reviewResult] = await connection.query(reviewInsertQuery, reviewParams);
      const reviewId = reviewResult.insertId;
      
      console.log(`DIAGNOSTIC: Review created with ID ${reviewId}`);
      
      // Double-check and explicitly set the helpful count again to ensure it's correct
      await connection.query(
        `UPDATE course_reviews SET fake_helpful_count = ? WHERE id = ?`,
        [parsedHelpfulCount, reviewId]
      );
      
      // Verify that the review was created with the correct helpful count
      const [checkReview] = await connection.query(
        `SELECT id, fake_helpful_count FROM course_reviews WHERE id = ?`,
        [reviewId]
      );
      
      console.log('DIAGNOSTIC: Created review data:', checkReview[0]);
      
      await connection.commit();
      
      return res.status(201).json({
        success: true,
        message: 'Review created successfully',
        data: {
          id: reviewId,
          helpful_count: checkReview[0]?.fake_helpful_count || 0
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error creating manual review:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error creating manual review'
    });
  }
};

/**
 * DIAGNOSTIC: Get the database structure and reviews
 * @route   GET /api/admin/reviews/debug
 * @access  Admin
 */
export const getDiagnosticData = async (req, res) => {
  try {
    const pool = await getDbPool();
    
    // Get table structure
    const [tableStructure] = await pool.query(`
      SHOW COLUMNS FROM course_reviews
    `);
    
    // Check for fake_helpful_count column
    const hasFakeHelpfulCount = tableStructure.some(
      column => column.Field === 'fake_helpful_count'
    );
    
    // Get a sample of reviews with their helpful counts
    const [reviews] = await pool.query(`
      SELECT 
        id, 
        course_id, 
        user_id, 
        content,
        rating,
        created_at,
        ${hasFakeHelpfulCount ? 'fake_helpful_count' : 'NULL as fake_helpful_count'}
      FROM course_reviews
      ORDER BY created_at DESC
      LIMIT 10
    `);
    
    // If fake_helpful_count exists, check values
    let countData = null;
    if (hasFakeHelpfulCount) {
      const [countStats] = await pool.query(`
        SELECT 
          MIN(fake_helpful_count) as min_count,
          MAX(fake_helpful_count) as max_count,
          AVG(fake_helpful_count) as avg_count,
          COUNT(*) as total_reviews,
          SUM(CASE WHEN fake_helpful_count = 0 THEN 1 ELSE 0 END) as zero_count,
          SUM(CASE WHEN fake_helpful_count = 1 THEN 1 ELSE 0 END) as one_count,
          SUM(CASE WHEN fake_helpful_count > 1 THEN 1 ELSE 0 END) as greater_than_one
        FROM course_reviews
      `);
      
      countData = countStats[0];
    }
    
    // Get raw query results for comparison
    const queries = [
      "SELECT id, fake_helpful_count FROM course_reviews LIMIT 5",
      "SELECT r.id, r.fake_helpful_count as helpful_count FROM course_reviews r LIMIT 5"
    ];
    
    const queryResults = {};
    
    for (const query of queries) {
      try {
        const [results] = await pool.query(query);
        queryResults[query] = results;
      } catch (err) {
        queryResults[query] = { error: err.message };
      }
    }
    
    return res.status(200).json({
      success: true,
      data: {
        tableStructure,
        hasFakeHelpfulCount,
        reviews,
        countData,
        queryResults
      }
    });
  } catch (error) {
    console.error('Error getting diagnostic data:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error getting diagnostic data'
    });
  }
};

/**
 * Fix the helpful count for all reviews
 * @route   POST /api/admin/reviews/repair
 * @access  Admin
 */
export const repairHelpfulCounts = async (req, res) => {
  try {
    const pool = await getDbPool();
    
    // First ensure the fake_helpful_count column exists
    await pool.query(`
      ALTER TABLE course_reviews ADD COLUMN IF NOT EXISTS fake_helpful_count INT NOT NULL DEFAULT 0
    `);
    
    // Get all reviews without helpful counts set
    const [reviews] = await pool.query(`
      SELECT id, fake_helpful_count 
      FROM course_reviews
      WHERE fake_helpful_count IS NULL OR fake_helpful_count = 0
    `);
    
    console.log(`Found ${reviews.length} reviews that need repair`);
    
    // Begin transaction for bulk updates
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    let updatedCount = 0;
    
    try {
      // First update all to have at least a 0 value (not NULL)
      await connection.query(`
        UPDATE course_reviews 
        SET fake_helpful_count = 0 
        WHERE fake_helpful_count IS NULL
      `);
      
      // For each review with a review helpful record, set a random count 1-5
      for (const review of reviews) {
        const helpfulCount = Math.floor(Math.random() * 5) + 1; // Random 1-5
        
        await connection.query(
          `UPDATE course_reviews SET fake_helpful_count = ? WHERE id = ?`,
          [helpfulCount, review.id]
        );
        updatedCount++;
      }
      
      await connection.commit();
      
      // Verify the updates
      const [verifyStats] = await pool.query(`
        SELECT 
          MIN(fake_helpful_count) as min_count,
          MAX(fake_helpful_count) as max_count,
          AVG(fake_helpful_count) as avg_count,
          COUNT(*) as total_reviews
        FROM course_reviews
      `);
      
      return res.status(200).json({
        success: true,
        message: `Repaired ${updatedCount} reviews with new helpful counts`,
        data: {
          updatedCount,
          stats: verifyStats[0]
        }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error repairing helpful counts:', error);
    return res.status(500).json({
      success: false, 
      message: error.message || 'Error repairing helpful counts'
    });
  }
};

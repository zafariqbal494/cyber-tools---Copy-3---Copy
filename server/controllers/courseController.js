import { getDbPool } from '../config/db-helper.js';
import { logger } from '../utils/logger.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { coursesCache } from '../utils/cache.js';

// @desc    Get all courses (public)
// @route   GET /api/courses
// @access  Public
export const getCourses = async (req, res, next) => {
  try {
    // Check if data is in cache first
    const cacheKey = 'all_courses';
    const cachedData = coursesCache.get(cacheKey);
    
    if (cachedData) {
      logger.debug('Serving courses from cache');
      return res.status(200).json({
        success: true,
        data: cachedData
      });
    }
    
    const pool = await getDbPool();
    
    const [courses] = await pool.query(`
      SELECT id, name, description, price, image_url, 
             short_description, slug, purchases, specifications, curriculum, type
      FROM products WHERE type = 'course'
      ORDER BY id DESC
    `);
    
    // Store in cache for future requests
    coursesCache.set(cacheKey, courses);
    
    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    logger.error('Error fetching courses:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching courses',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get course by ID or slug
// @route   GET /api/courses/:id
// @access  Public/Private
export const getCourseById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Debug logging
    logger.debug(`Attempting to fetch course with ID/slug: "${id}"`);
    
    const pool = await getDbPool();
    
    // First try exact matches - Ensure curriculum is selected
    const [courses] = await pool.query(
      `SELECT id, name, description, price, image_url, 
              short_description, slug, purchases, specifications, curriculum, type, 
              created_at, updated_at, last_update
       FROM products 
       WHERE (id = ? OR LOWER(slug) = LOWER(?)) AND type = 'course'`,
      [id, id]
    );
    
    logger.debug(`Initial query results for "${id}": ${courses.length} matches`);
    
    if (courses.length === 0) {
      // Try a more flexible search - Ensure curriculum is selected
      logger.debug('No exact match found, trying flexible search');
      const [flexibleResults] = await pool.query(
        `SELECT id, name, description, price, image_url, 
                short_description, slug, purchases, specifications, curriculum, type,
                created_at, updated_at, last_update
         FROM products 
         WHERE type = 'course' 
         AND (
           LOWER(name) LIKE LOWER(?) OR
           LOWER(slug) LIKE LOWER(?) OR
           LOWER(REPLACE(slug, '-', ' ')) LIKE LOWER(?)
         )
         LIMIT 1`,
        [`%${id}%`, `%${id}%`, `%${id.replace(/-/g, ' ')}%`]
      );
      
      if (flexibleResults.length > 0) {
        logger.debug(`Found course through flexible search: ${flexibleResults[0].name}`);
        
        // Process curriculum data before sending
        if (flexibleResults[0].curriculum) {
          try {
            // If it's a string, try to parse it
            if (typeof flexibleResults[0].curriculum === 'string') {
              const parsed = JSON.parse(flexibleResults[0].curriculum);
              flexibleResults[0].curriculum = parsed;
            }
            // If it's already an object but not stringified
            else if (typeof flexibleResults[0].curriculum === 'object') {
              flexibleResults[0].curriculum = JSON.stringify(flexibleResults[0].curriculum);
            }
          } catch (e) {
            logger.error('Failed to process curriculum:', e);
            flexibleResults[0].curriculum = null;
          }
        }
        
        logger.debug('DEBUG - Course data:', {
          ...flexibleResults[0],
          curriculum: flexibleResults[0].curriculum ? 'Present' : 'Not present'
        });
        
        return res.status(200).json({
          success: true,
          data: flexibleResults[0]
        });
      }
      
      logger.debug(`No course found for id/slug: "${id}"`);
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    logger.debug(`Found course through exact match: ${courses[0].name}`);
    
    // Process curriculum data before sending
    if (courses[0].curriculum) {
      try {
        // If it's a string, try to parse it
        if (typeof courses[0].curriculum === 'string') {
          const parsed = JSON.parse(courses[0].curriculum);
          courses[0].curriculum = parsed;
        }
        // If it's already an object but not stringified
        else if (typeof courses[0].curriculum === 'object') {
          courses[0].curriculum = JSON.stringify(courses[0].curriculum);
        }
      } catch (e) {
        logger.error('Failed to process curriculum:', e);
        courses[0].curriculum = null;
      }
    }
    
    logger.debug('DEBUG - Course data:', {
      ...courses[0],
      curriculum: courses[0].curriculum ? 'Present' : 'Not present'
    });
    
    return res.status(200).json({
      success: true,
      data: courses[0]
    });
    
  } catch (error) {
    logger.error(`Error fetching course ${req.params.id}:`, error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching course details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get courses the user is enrolled in
// @route   GET /api/courses/enrolled
// @access  Private
export const getUserEnrolledCourses = async (req, res, next) => {
  try {
    logger.debug(`Attempting to fetch enrolled courses for user: ${req.user?.id}`);
    
    // Validate user is authenticated
    if (!req.user || !req.user.id) {
      logger.warn('User not authenticated when accessing enrolled courses');
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    const userId = req.user.id;
    
    // Check if data is in cache first
    const cacheKey = `enrolled_courses_${userId}`;
    const cachedData = coursesCache?.get ? coursesCache.get(cacheKey) : null;
    
    if (cachedData) {
      logger.debug(`Serving enrolled courses for user ${userId} from cache`);
      return res.status(200).json({
        success: true,
        data: cachedData
      });
    }
    
    const pool = await getDbPool();
    
    // Get courses that the user is enrolled in
    logger.debug(`Querying database for enrolled courses for user: ${userId}`);
    const [courses] = await pool.query(`
      SELECT p.id, p.name, p.description, p.image_url, 
             e.enrolled_date, e.last_accessed
      FROM products p
      JOIN user_enrollments e ON p.id = e.course_id
      WHERE e.user_id = ? AND p.type = 'course'
      ORDER BY e.last_accessed DESC
    `, [userId]);
    
    logger.info(`Found ${courses.length} enrolled courses for user ${userId}`);
    
    // Store in cache with shorter TTL (2 min)
    if (coursesCache && typeof coursesCache.set === 'function') {
      coursesCache.set(cacheKey, courses, 2 * 60 * 1000);
    }
    
    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    logger.error(`Error fetching enrolled courses for user ${req.user?.id || 'unknown'}:`, error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching enrolled courses',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get user's purchased courses
// @route   GET /api/courses/my-courses
// @access  Private
export const getMyCourses = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: []
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course content (sections, videos)
// @route   GET /api/courses/:courseId/content
// @access  Private
export const getCourseContent = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: {
        sections: []
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get video for a lesson
// @route   GET /api/courses/lessons/:lessonId/video
// @access  Private
export const getLessonVideo = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update lesson progress
// @route   POST /api/courses/lessons/:lessonId/progress
// @access  Private
export const updateProgress = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course statistics
// @route   GET /api/courses/:courseId/stats
// @access  Admin
export const getCourseStats = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course sections
// @route   GET /api/admin/courses/:courseId/sections
// @access  Admin
export const getCourseSections = async (req, res, next) => {
  try {
    // Get courseId from req.params.id or req.params.courseId to handle both route parameter names
    const courseId = req.params.id || req.params.courseId;
    const userId = req.user?.id;
    
    // Validate userId
    if (!userId) {
      logger.warn(`Missing or invalid user ID when accessing sections for course ${courseId}`);
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    // Validate courseId
    if (!courseId || isNaN(parseInt(courseId))) {
      return res.status(400).json({
        success: false,
        message: 'Valid course ID is required'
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
    
    // Check if user is admin or enrolled in the course
    const [userRole] = await pool.query(
      `SELECT role FROM users WHERE id = ?`,
      [userId]
    );
    
    const isAdmin = userRole.length > 0 && userRole[0].role === 'admin';
    
    if (!isAdmin) {
      // Check enrollment
      const [enrollmentCheck] = await pool.query(
        `SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?`,
        [userId, courseId]
      );
      
      if (enrollmentCheck.length === 0) {
        logger.warn(`User ${userId} attempted to access sections for course ${courseId} without enrollment`);
        return res.status(403).json({
          success: false,
          message: 'You must be enrolled in this course to access its content'
        });
      }
    }
    
    // Get sections for the course
    const [sections] = await pool.query(`
      SELECT id, course_id, title, description, sequence, created_at, updated_at
      FROM course_sections
      WHERE course_id = ?
      ORDER BY sequence ASC
    `, [courseId]);
    
    logger.info(`Retrieved ${sections.length} sections for course ID ${courseId} for user ${userId}`);
    
    return res.status(200).json({
      success: true,
      count: sections.length,
      data: sections
    });
  } catch (error) {
    logger.error(`Error fetching course sections: ${error.message}`);
    return next(new BadRequestError('Error retrieving course sections', 500, error));
  }
};

// @desc    Create a new section
// @route   POST /api/admin/courses/:courseId/sections
// @access  Admin
export const createSection = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { title, description } = req.body;
    
    // Validate courseId
    if (!courseId || isNaN(parseInt(courseId))) {
      return res.status(400).json({
      success: false, 
        message: 'Valid course ID is required'
      });
    }
    
    // Validate required fields
    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Section title is required'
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
    
    // Get highest sequence number
    const [seqResult] = await pool.query(
      `SELECT MAX(sequence) as maxSeq FROM course_sections WHERE course_id = ?`,
      [courseId]
    );
    
    const nextSequence = seqResult[0].maxSeq ? seqResult[0].maxSeq + 1 : 1;
    
    // Create new section
    const [result] = await pool.query(
      `INSERT INTO course_sections (course_id, title, description, sequence) 
       VALUES (?, ?, ?, ?)`,
      [courseId, title, description || '', nextSequence]
    );
    
    if (result.affectedRows === 0) {
      throw new Error('Failed to create section');
    }
    
    // Get the newly created section
    const [newSection] = await pool.query(
      `SELECT * FROM course_sections WHERE id = ?`,
      [result.insertId]
    );
    
    logger.info(`Created new section with ID ${result.insertId} for course ${courseId}`);
    
    return res.status(201).json({
      success: true,
      message: 'Section created successfully',
      data: newSection[0]
    });
  } catch (error) {
    logger.error(`Error creating section: ${error.message}`);
    return next(new BadRequestError('Error creating section', 500, error));
  }
};

// @desc    Update a section
// @route   PUT /api/admin/courses/:courseId/sections/:sectionId
// @access  Admin
export const updateSection = async (req, res, next) => {
  try {
    const { courseId, sectionId } = req.params;
    const { title, description, sequence } = req.body;
    
    // Validate IDs
    if (!courseId || isNaN(parseInt(courseId)) || !sectionId || isNaN(parseInt(sectionId))) {
      return res.status(400).json({
      success: false, 
        message: 'Valid course ID and section ID are required'
      });
    }
    
    const pool = await getDbPool();
    
    // Check if section exists
    const [sectionCheck] = await pool.query(
      `SELECT * FROM course_sections WHERE id = ? AND course_id = ?`,
      [sectionId, courseId]
    );
    
    if (sectionCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Section not found'
      });
    }
    
    // Prepare update fields
    const updates = [];
    const params = [];
    
    if (title !== undefined) {
      updates.push('title = ?');
      params.push(title);
    }
    
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    
    if (sequence !== undefined) {
      updates.push('sequence = ?');
      params.push(sequence);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update provided'
      });
    }
    
    // Add sectionId and courseId to params
    params.push(sectionId);
    params.push(courseId);
    
    // Update section
    const [result] = await pool.query(
      `UPDATE course_sections SET ${updates.join(', ')} WHERE id = ? AND course_id = ?`,
      params
    );
    
    if (result.affectedRows === 0) {
      throw new Error('Failed to update section');
    }
    
    // Get the updated section
    const [updatedSection] = await pool.query(
      `SELECT * FROM course_sections WHERE id = ?`,
      [sectionId]
    );
    
    logger.info(`Updated section with ID ${sectionId} for course ${courseId}`);
    
    return res.status(200).json({
      success: true,
      message: 'Section updated successfully',
      data: updatedSection[0]
    });
  } catch (error) {
    logger.error(`Error updating section: ${error.message}`);
    return next(new BadRequestError('Error updating section', 500, error));
  }
};

// @desc    Delete a section
// @route   DELETE /api/admin/courses/:courseId/sections/:sectionId
// @access  Admin
export const deleteSection = async (req, res, next) => {
  try {
    const { courseId, sectionId } = req.params;
    
    // Validate IDs
    if (!courseId || isNaN(parseInt(courseId)) || !sectionId || isNaN(parseInt(sectionId))) {
      return res.status(400).json({
      success: false, 
        message: 'Valid course ID and section ID are required'
      });
    }
    
    const pool = await getDbPool();
    
    // Start a transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // Check if section exists
      const [sectionCheck] = await connection.query(
        `SELECT * FROM course_sections WHERE id = ? AND course_id = ?`,
        [sectionId, courseId]
      );
      
      if (sectionCheck.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({
          success: false,
          message: 'Section not found'
        });
      }
      
      // Update videos to remove section_id reference
      await connection.query(
        `UPDATE videos SET section_id = NULL WHERE section_id = ?`,
        [sectionId]
      );
      
      // Delete section
      const [result] = await connection.query(
        `DELETE FROM course_sections WHERE id = ? AND course_id = ?`,
        [sectionId, courseId]
      );
      
      if (result.affectedRows === 0) {
        throw new Error('Failed to delete section');
      }
      
      // Reorder remaining sections
      await connection.query(`
        SET @rank = 0;
        UPDATE course_sections 
        SET sequence = (@rank := @rank + 1) 
        WHERE course_id = ? 
        ORDER BY sequence;
      `, [courseId]);
      
      await connection.commit();
      
      logger.info(`Deleted section with ID ${sectionId} from course ${courseId}`);
      
      return res.status(200).json({
        success: true,
        message: 'Section deleted successfully'
    });
  } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    logger.error(`Error deleting section: ${error.message}`);
    return next(new BadRequestError('Error deleting section', 500, error));
  }
};

// @desc    Get course videos
// @route   GET /api/courses/:courseId/videos
// @access  Private
export const getCourseVideos = async (req, res, next) => {
  try {
    // Get courseId from req.params.id or req.params.courseId to handle both route parameter names
    const courseId = req.params.id || req.params.courseId;
    const userId = req.user?.id;
    
    // Debug logging
    logger.debug(`Attempting to get videos for course ${courseId} by user ${userId}`);
    
    // Validate userId
    if (!userId) {
      logger.warn(`Missing or invalid user ID when accessing videos for course ${courseId}`);
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    // Validate courseId
    if (!courseId || isNaN(parseInt(courseId))) {
      logger.warn(`Invalid course ID provided: ${courseId}`);
      return res.status(400).json({
        success: false,
        message: 'Valid course ID is required'
      });
    }
    
    const pool = await getDbPool();
    
    // Check if course exists
    const [courseCheck] = await pool.query(
      `SELECT id, name FROM products WHERE id = ? AND type = 'course'`,
      [courseId]
    );
    
    if (courseCheck.length === 0) {
      logger.warn(`Course not found: ${courseId}`);
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Check if user is admin or enrolled in the course
    const [userRole] = await pool.query(
      `SELECT role FROM users WHERE id = ?`,
      [userId]
    );
    
    const isAdmin = userRole.length > 0 && userRole[0].role === 'admin';
    
    if (!isAdmin) {
      // Check enrollment
      const [enrollmentCheck] = await pool.query(
        `SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?`,
        [userId, courseId]
      );
      
      if (enrollmentCheck.length === 0) {
        logger.warn(`User ${userId} attempted to access videos for course ${courseId} without enrollment`);
        return res.status(403).json({
          success: false,
          message: 'You must be enrolled in this course to access its content'
        });
      }
      
      // Update last accessed timestamp
      try {
        await pool.query(`
          UPDATE user_enrollments 
          SET last_accessed = CURRENT_TIMESTAMP 
          WHERE user_id = ? AND course_id = ?
        `, [userId, courseId]);
        
        // Clear user's enrollment cache if the cache has a delete method
        if (coursesCache && typeof coursesCache.delete === 'function') {
          coursesCache.delete(`enrolled_courses_${userId}`);
          logger.debug(`Invalidated enrollment cache for user ${userId} after updating last_accessed timestamp`);
        } else if (coursesCache && typeof coursesCache.clear === 'function') {
          // Fallback to clearing the entire cache
          coursesCache.clear();
          logger.debug('Cleared entire course cache as fallback after updating last_accessed timestamp');
        }
        
        logger.debug(`Updated last_accessed timestamp for user ${userId} in course ${courseId}`);
      } catch (error) {
        // Log but don't fail the request if updating timestamp fails
        logger.error(`Error updating last_accessed: ${error.message}`);
      }
    }
    
    // Get videos for the course
    const [videos] = await pool.query(`
      SELECT id, course_id, title, description, video_url, thumbnail_url, 
             duration, status, sequence, created_at, updated_at, section_id, video_type
      FROM videos
      WHERE course_id = ? AND status = 'published'
      ORDER BY section_id, sequence ASC
    `, [courseId]);
    
    logger.info(`Retrieved ${videos.length} videos for course ID ${courseId} (${courseCheck[0].name}) for user ${userId}`);
    
    // Extra debug for empty results
    if (videos.length === 0) {
      // Check if there are any videos at all for this course (including unpublished)
      const [allVideos] = await pool.query(
        `SELECT COUNT(*) as total, 
                SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published
         FROM videos WHERE course_id = ?`,
        [courseId]
      );
      
      if (allVideos[0].total > 0) {
        logger.warn(`Course ${courseId} has ${allVideos[0].total} videos but only ${allVideos[0].published} are published`);
      } else {
        logger.warn(`Course ${courseId} has no videos at all`);
      }
    }
    
    return res.status(200).json({
      success: true,
      count: videos.length,
      data: videos
    });
  } catch (error) {
    logger.error(`Error fetching course videos: ${error.message}`, { stack: error.stack });
    return next(new BadRequestError('Error retrieving course videos', 500, error));
  }
};

export const createVideo = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { 
      title, 
      description, 
      youtubeUrl, 
      sectionId, 
      thumbnailUrl,
      duration
    } = req.body;
    
    // Validate required fields
    if (!title || !youtubeUrl) {
      return res.status(400).json({
      success: false, 
        message: 'Title and YouTube URL are required'
      });
    }
    
    // Validate YouTube URL
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    if (!youtubeRegex.test(youtubeUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid YouTube URL'
      });
    }
    
    // Extract YouTube video ID
    const videoIdMatch = youtubeUrl.match(/([a-zA-Z0-9_-]{11})/);
    const videoId = videoIdMatch ? videoIdMatch[0] : null;
    
    if (!videoId) {
      return res.status(400).json({
        success: false,
        message: 'Could not extract YouTube video ID'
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
    
    // Check if section exists (if provided)
    if (sectionId) {
      const [sectionCheck] = await pool.query(
        `SELECT id FROM course_sections WHERE id = ? AND course_id = ?`,
        [sectionId, courseId]
      );
      
      if (sectionCheck.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Section not found'
        });
      }
    }
    
    // Get highest sequence number
    const [seqResult] = await pool.query(
      `SELECT MAX(sequence) as maxSeq FROM videos WHERE course_id = ?`,
      [courseId]
    );
    
    const nextSequence = seqResult[0].maxSeq ? seqResult[0].maxSeq + 1 : 1;
    
    // Generate YouTube embed URL
    const embedUrl = `https://www.youtube.com/embed/${videoId}`;
    
    // Use default thumbnail if not provided
    const videoThumbnail = thumbnailUrl || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
    
    // Create video
    const [result] = await pool.query(
      `INSERT INTO videos (
        course_id, section_id, title, description, 
        video_url, thumbnail_url, duration, status, 
        sequence, video_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId, 
        sectionId || null, 
        title, 
        description || '', 
        embedUrl,
        videoThumbnail,
        duration || 0,
        'published',
        nextSequence,
        'youtube'
      ]
    );
    
    // Get the newly created video
    const [newVideo] = await pool.query(
      `SELECT * FROM videos WHERE id = ?`,
      [result.insertId]
    );
    
    logger.info(`Created new YouTube video with ID ${result.insertId} for course ${courseId}`);
    
    return res.status(201).json({
      success: true,
      message: 'Video added successfully',
      data: newVideo[0]
    });
  } catch (error) {
    logger.error(`Error creating video: ${error.message}`);
    return next(new BadRequestError('Error creating video', 500, error));
  }
};

// @desc    Update a video
// @route   PUT /api/admin/courses/:courseId/videos/:videoId
// @access  Admin
export const updateVideo = async (req, res, next) => {
  try {
    const { courseId, videoId } = req.params;
    const { 
      title, 
      description, 
      youtubeUrl, 
      sectionId,
      thumbnailUrl,
      duration,
      status
    } = req.body;
    
    // Validate IDs
    if (!courseId || isNaN(parseInt(courseId)) || !videoId || isNaN(parseInt(videoId))) {
      return res.status(400).json({
      success: false, 
        message: 'Valid course ID and video ID are required'
      });
    }
    
    const pool = await getDbPool();
    
    // Check if video exists
    const [videoCheck] = await pool.query(
      `SELECT * FROM videos WHERE id = ? AND course_id = ?`,
      [videoId, courseId]
    );
    
    if (videoCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }
    
    // Prepare update fields
    const updates = [];
    const params = [];
    
    if (title !== undefined) {
      updates.push('title = ?');
      params.push(title);
    }
    
    if (description !== undefined) {
      updates.push('description = ?');
      params.push(description);
    }
    
    if (sectionId !== undefined) {
      // Check if section exists if not null
      if (sectionId) {
        const [sectionCheck] = await pool.query(
          `SELECT id FROM course_sections WHERE id = ? AND course_id = ?`,
          [sectionId, courseId]
        );
        
        if (sectionCheck.length === 0) {
          return res.status(404).json({
            success: false,
            message: 'Section not found'
          });
        }
      }
      
      updates.push('section_id = ?');
      params.push(sectionId || null);
    }
    
    if (thumbnailUrl !== undefined) {
      updates.push('thumbnail_url = ?');
      params.push(thumbnailUrl);
    }
    
    if (duration !== undefined) {
      updates.push('duration = ?');
      params.push(duration);
    }
    
    if (status !== undefined) {
      updates.push('status = ?');
      params.push(status);
    }
    
    // Handle YouTube URL update if provided
    if (youtubeUrl) {
      // Validate YouTube URL
      const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
      if (!youtubeRegex.test(youtubeUrl)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid YouTube URL'
        });
      }
      
      // Extract YouTube video ID
      const videoIdMatch = youtubeUrl.match(/([a-zA-Z0-9_-]{11})/);
      const ytVideoId = videoIdMatch ? videoIdMatch[0] : null;
      
      if (!ytVideoId) {
        return res.status(400).json({
          success: false,
          message: 'Could not extract YouTube video ID'
        });
      }
      
      // Generate YouTube embed URL
      const embedUrl = `https://www.youtube.com/embed/${ytVideoId}`;
      
      updates.push('video_url = ?');
      params.push(embedUrl);
      
      // If thumbnail not explicitly provided but URL changed, update thumbnail too
      if (thumbnailUrl === undefined) {
        updates.push('thumbnail_url = ?');
        params.push(`https://img.youtube.com/vi/${ytVideoId}/mqdefault.jpg`);
      }
    }
    
    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update provided'
      });
    }
    
    // Add videoId and courseId to params
    params.push(videoId);
    params.push(courseId);
    
    // Update video
    const [result] = await pool.query(
      `UPDATE videos SET ${updates.join(', ')} WHERE id = ? AND course_id = ?`,
      params
    );
    
    if (result.affectedRows === 0) {
      throw new Error('Failed to update video');
    }
    
    // Get the updated video
    const [updatedVideo] = await pool.query(
      `SELECT * FROM videos WHERE id = ?`,
      [videoId]
    );
    
    logger.info(`Updated video with ID ${videoId} for course ${courseId}`);
    
    return res.status(200).json({
      success: true,
      message: 'Video updated successfully',
      data: updatedVideo[0]
    });
  } catch (error) {
    logger.error(`Error updating video: ${error.message}`);
    return next(new BadRequestError('Error updating video', 500, error));
  }
};

// @desc    Delete a video
// @route   DELETE /api/admin/courses/:courseId/videos/:videoId
// @access  Admin
export const deleteVideo = async (req, res, next) => {
  try {
    const { courseId, videoId } = req.params;
    
    logger.info(`Attempting to delete video ${videoId} from course ${courseId}`);
    
    // Validate IDs
    if (!courseId || isNaN(parseInt(courseId)) || !videoId || isNaN(parseInt(videoId))) {
      logger.warn(`Invalid video or course ID: courseId=${courseId}, videoId=${videoId}`);
      return res.status(400).json({
        success: false, 
        message: 'Valid course ID and video ID are required'
      });
    }

    // Parse IDs to ensure they're numbers
    const parsedCourseId = parseInt(courseId);
    const parsedVideoId = parseInt(videoId);
    
    const pool = await getDbPool();
    
    // Check if video exists before starting transaction
    const [checkVideo] = await pool.query(
      `SELECT * FROM videos WHERE id = ? AND course_id = ?`,
      [parsedVideoId, parsedCourseId]
    );
    
    if (checkVideo.length === 0) {
      logger.warn(`Video not found: videoId=${parsedVideoId}, courseId=${parsedCourseId}`);
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }
    
    // Start a transaction
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();
      
      // Delete video
      const [result] = await connection.query(
        `DELETE FROM videos WHERE id = ? AND course_id = ?`,
        [parsedVideoId, parsedCourseId]
      );
      
      if (result.affectedRows === 0) {
        throw new Error('Failed to delete video, no rows affected');
      }
      
      // First initialize the rank variable
      await connection.query(`SET @rank = 0;`);
      
      // Then update sequences in a separate query
      await connection.query(
        `UPDATE videos SET sequence = (@rank := @rank + 1) 
         WHERE course_id = ? ORDER BY sequence`,
        [parsedCourseId]
      );
      
      await connection.commit();
      
      logger.info(`Successfully deleted video with ID ${parsedVideoId} from course ${parsedCourseId}`);
      
      return res.status(200).json({
        success: true,
        message: 'Video deleted successfully'
      });
    } catch (error) {
      await connection.rollback();
      logger.error(`Transaction error deleting video: ${error.message}`, { stack: error.stack });
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    logger.error(`Error deleting video: ${error.message}`, { stack: error.stack });
    return res.status(500).json({
      success: false, 
      message: 'Error deleting video'
    });
  }
};

// @desc    Move a video (change section or position)
// @route   PUT /api/admin/courses/:courseId/videos/:videoId/move
// @access  Admin
export const moveVideo = async (req, res, next) => {
  try {
    const { courseId, videoId } = req.params;
    const { sectionId, newPosition } = req.body;
    
    // Validate IDs
    if (!courseId || isNaN(parseInt(courseId)) || !videoId || isNaN(parseInt(videoId))) {
      return res.status(400).json({
      success: false, 
        message: 'Valid course ID and video ID are required'
      });
    }
    
    // Validate that at least one of sectionId or newPosition is provided
    if (sectionId === undefined && newPosition === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Either sectionId or newPosition must be provided'
      });
    }
    
    const pool = await getDbPool();
    
    // Start a transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // Check if video exists
      const [videoCheck] = await connection.query(
        `SELECT id, section_id, sequence FROM videos WHERE id = ? AND course_id = ?`,
        [videoId, courseId]
      );
      
      if (videoCheck.length === 0) {
        await connection.rollback();
        connection.release();
        return res.status(404).json({
          success: false,
          message: 'Video not found'
        });
      }
      
      const currentVideo = videoCheck[0];
      
      // Check if section exists if provided
      if (sectionId !== undefined && sectionId !== null) {
        const [sectionCheck] = await connection.query(
          `SELECT id FROM course_sections WHERE id = ? AND course_id = ?`,
          [sectionId, courseId]
        );
        
        if (sectionCheck.length === 0) {
          await connection.rollback();
          connection.release();
          return res.status(404).json({
            success: false,
            message: 'Section not found'
          });
        }
      }
      
      // If moving to a new section
      if (sectionId !== undefined && sectionId !== currentVideo.section_id) {
        // Update the video with the new section_id
        await connection.query(
          `UPDATE videos SET section_id = ? WHERE id = ?`,
          [sectionId || null, videoId]
        );
        
        // Reorder videos in the old section
        if (currentVideo.section_id) {
          await connection.query(`
            SET @rank = 0;
            UPDATE videos 
            SET sequence = (@rank := @rank + 1) 
            WHERE course_id = ? AND section_id = ? 
            ORDER BY sequence;
          `, [courseId, currentVideo.section_id]);
        }
        
        // Reorder videos in the new section
        if (sectionId) {
          await connection.query(`
            SET @rank = 0;
            UPDATE videos 
            SET sequence = (@rank := @rank + 1) 
            WHERE course_id = ? AND section_id = ? 
            ORDER BY sequence;
          `, [courseId, sectionId]);
        }
      }
      
      // If changing position
      if (newPosition !== undefined) {
        // Get all videos in the same section
        const sectionFilter = sectionId !== undefined ? sectionId : currentVideo.section_id;
        const whereClause = sectionFilter 
          ? 'course_id = ? AND section_id = ?' 
          : 'course_id = ? AND section_id IS NULL';
        const queryParams = sectionFilter 
          ? [courseId, sectionFilter] 
          : [courseId];
          
        const [videosInSection] = await connection.query(
          `SELECT id, sequence FROM videos WHERE ${whereClause} ORDER BY sequence`,
          queryParams
        );
        
        // Remove the current video
        const filteredVideos = videosInSection.filter(v => v.id !== parseInt(videoId));
        
        // Insert the video at the new position
        filteredVideos.splice(newPosition - 1, 0, { id: parseInt(videoId) });
        
        // Update sequences for all videos
        for (let i = 0; i < filteredVideos.length; i++) {
          await connection.query(
            `UPDATE videos SET sequence = ? WHERE id = ?`,
            [i + 1, filteredVideos[i].id]
          );
        }
      }
      
      await connection.commit();
      
      logger.info(`Moved video with ID ${videoId} in course ${courseId}`);
      
      return res.status(200).json({
        success: true,
        message: 'Video moved successfully'
    });
  } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    logger.error(`Error moving video: ${error.message}`);
    return next(new BadRequestError('Error moving video', 500, error));
  }
};

export const getCourseResources = async (req, res, next) => {
  try {
    // Get courseId from req.params.id or req.params.courseId to handle both route parameter names
    const courseId = req.params.id || req.params.courseId;
    const userId = req.user?.id;
    
    // Validate userId
    if (!userId) {
      logger.warn(`Missing or invalid user ID when accessing resources for course ${courseId}`);
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    // Validate courseId
    if (!courseId || isNaN(parseInt(courseId))) {
      return res.status(400).json({
        success: false,
        message: 'Valid course ID is required'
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
    
    // Check if user is admin or enrolled in the course
    const [userRole] = await pool.query(
      `SELECT role FROM users WHERE id = ?`,
      [userId]
    );
    
    const isAdmin = userRole.length > 0 && userRole[0].role === 'admin';
    
    if (!isAdmin) {
      // Check enrollment
      const [enrollmentCheck] = await pool.query(
        `SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?`,
        [userId, courseId]
      );
      
      if (enrollmentCheck.length === 0) {
        logger.warn(`User ${userId} attempted to access resources for course ${courseId} without enrollment`);
        return res.status(403).json({
          success: false,
          message: 'You must be enrolled in this course to access its resources'
        });
      }
    }
    
    // Get resources for the course
    const [resources] = await pool.query(`
      SELECT id, course_id, title, file_url, file_type, created_at
      FROM course_resources
      WHERE course_id = ?
      ORDER BY id DESC
    `, [courseId]);
    
    logger.info(`Retrieved ${resources.length} resources for course ID ${courseId}`);
    
    return res.status(200).json({
      success: true,
      count: resources.length,
      data: resources
    });
  } catch (error) {
    logger.error(`Error fetching course resources: ${error.message}`);
    return next(new BadRequestError('Error retrieving course resources', 500, error));
  }
};

// @desc    Create a course with extended details (sections, videos)
// @route   POST /api/admin/courses/extended
// @access  Admin
export const createCourseExtended = async (req, res, next) => {
  try {
    const { 
      name, 
      description, 
      price, 
      is_available, 
      tags,
      sections = [],
      videos = []
    } = req.body;
    
    // Validate required fields
    if (!name || !description || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, description, and price are required fields'
      });
    }
    
    const pool = await getDbPool();
    
    // Start a transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // 1. Insert the course
      const [courseResult] = await connection.query(`
        INSERT INTO products (name, description, price, type, is_available)
        VALUES (?, ?, ?, 'course', ?)
      `, [
        name, 
        description, 
        price,
        is_available === 'false' ? 0 : 1
      ]);
      
      const courseId = courseResult.insertId;
      
      // 2. Process image upload if any
      if (req.file) {
        await connection.query(
          'UPDATE products SET image_url = ? WHERE id = ?',
          [req.file.filename, courseId]
        );
      }
      
      // 3. Process tags if provided
      if (tags) {
        const tagArray = tags.split(',').map(tag => tag.trim());
        // Implement tag storage based on your database schema
      }
      
      // 4. Create sections
      const createdSections = [];
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const [sectionResult] = await connection.query(
          `INSERT INTO course_sections (course_id, title, description, sequence) 
           VALUES (?, ?, ?, ?)`,
          [courseId, section.title, section.description || '', i + 1]
        );
        
        createdSections.push({
          id: sectionResult.insertId,
          title: section.title,
          originalIndex: i
        });
      }
      
      // 5. Create videos
      for (let i = 0; i < videos.length; i++) {
        const video = videos[i];
        
        // Skip if missing required fields
        if (!video.title || !video.youtubeUrl) {
          continue;
        }
        
        // Validate YouTube URL
        const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        if (!youtubeRegex.test(video.youtubeUrl)) {
          continue;
        }
        
        // Extract YouTube video ID
        const videoIdMatch = video.youtubeUrl.match(/([a-zA-Z0-9_-]{11})/);
        const videoId = videoIdMatch ? videoIdMatch[0] : null;
        
        if (!videoId) {
          continue;
        }
        
        // Find section ID if section index provided
        let sectionId = null;
        if (video.sectionIndex !== undefined && video.sectionIndex >= 0 && video.sectionIndex < sections.length) {
          const section = createdSections.find(s => s.originalIndex === video.sectionIndex);
          if (section) {
            sectionId = section.id;
          }
        }
        
        // Generate YouTube embed URL
        const embedUrl = `https://www.youtube.com/embed/${videoId}`;
        
        // Use default thumbnail if not provided
        const videoThumbnail = video.thumbnailUrl || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
        
        // Create video
        const [result] = await connection.query(
          `INSERT INTO videos (
            course_id, section_id, title, description, 
            video_url, thumbnail_url, duration, status, 
            sequence, video_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            courseId, 
            sectionId, 
            video.title, 
            video.description || '', 
            embedUrl,
            videoThumbnail,
            video.duration || 0,
            'published',
            i + 1,
            'youtube'
          ]
        );
      }
      
      await connection.commit();
      
      // Clear cache
      coursesCache.clear();
      
      logger.info(`Admin created new extended course: ${name} with ID ${courseId}`);
      
      return res.status(201).json({
        success: true,
        message: 'Course created successfully with sections and videos',
        data: {
          id: courseId
        }
    });
  } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    logger.error(`Error creating extended course: ${error.message}`);
    return next(new BadRequestError('Error creating course with extended details', 500, error));
  }
};

// @desc    Update a course with extended details (sections, videos)
// @route   PUT /api/admin/courses/:id/extended
// @access  Admin
export const updateCourseExtended = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { 
      name, 
      description, 
      price, 
      is_available, 
      tags,
      sections = [],
      videos = [],
      deletedSectionIds = [],
      deletedVideoIds = []
    } = req.body;
    
    // Validate the course exists
    const pool = await getDbPool();
    const [courses] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND type = "course"',
      [id]
    );
    
    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Start a transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // 1. Update course basic details if provided
      const updateValues = [];
      const params = [];
      
      if (name) {
        updateValues.push('name = ?');
        params.push(name);
      }
      
      if (description) {
        updateValues.push('description = ?');
        params.push(description);
      }
      
      if (price !== undefined) {
        updateValues.push('price = ?');
        params.push(price);
      }
      
      if (is_available !== undefined) {
        updateValues.push('is_available = ?');
        params.push(is_available === 'false' ? 0 : 1);
      }
      
      // Process image upload if any
      if (req.file) {
        updateValues.push('image_url = ?');
        params.push(req.file.filename);
      }
      
      // Update course if there are values to update
      if (updateValues.length > 0) {
        params.push(id);
        await connection.query(
          `UPDATE products SET ${updateValues.join(', ')} WHERE id = ?`,
          params
        );
      }
      
      // 2. Process tags if provided
      if (tags) {
        const tagArray = tags.split(',').map(tag => tag.trim());
        // Implement tag storage based on your database schema
      }
      
      // 3. Delete sections if requested
      if (deletedSectionIds.length > 0) {
        // First, update videos to remove section_id reference
        for (const sectionId of deletedSectionIds) {
          await connection.query(
            `UPDATE videos SET section_id = NULL WHERE section_id = ? AND course_id = ?`,
            [sectionId, id]
          );
        }
        
        // Then delete the sections
        await connection.query(
          `DELETE FROM course_sections WHERE id IN (?) AND course_id = ?`,
          [deletedSectionIds, id]
        );
      }
      
      // 4. Delete videos if requested
      if (deletedVideoIds.length > 0) {
        await connection.query(
          `DELETE FROM videos WHERE id IN (?) AND course_id = ?`,
          [deletedVideoIds, id]
        );
      }
      
      // 5. Update or create sections
      const existingSectionMap = new Map();
      const [existingSections] = await connection.query(
        `SELECT id, title FROM course_sections WHERE course_id = ?`,
        [id]
      );
      
      existingSections.forEach(section => {
        existingSectionMap.set(section.id, section);
      });
      
      const updatedSections = [];
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        
        if (section.id && existingSectionMap.has(section.id)) {
          // Update existing section
          await connection.query(
            `UPDATE course_sections SET title = ?, description = ?, sequence = ? WHERE id = ? AND course_id = ?`,
            [section.title, section.description || '', i + 1, section.id, id]
          );
          
          updatedSections.push({
            id: section.id,
            title: section.title,
            originalIndex: i
          });
        } else {
          // Create new section
          const [sectionResult] = await connection.query(
            `INSERT INTO course_sections (course_id, title, description, sequence) 
             VALUES (?, ?, ?, ?)`,
            [id, section.title, section.description || '', i + 1]
          );
          
          updatedSections.push({
            id: sectionResult.insertId,
            title: section.title,
            originalIndex: i
          });
        }
      }
      
      // 6. Update or create videos
      const existingVideoMap = new Map();
      const [existingVideos] = await connection.query(
        `SELECT id, title FROM videos WHERE course_id = ?`,
        [id]
      );
      
      existingVideos.forEach(video => {
        existingVideoMap.set(video.id, video);
      });
      
      for (let i = 0; i < videos.length; i++) {
        const video = videos[i];
        
        // Skip if missing required fields
        if (!video.title || (!video.id && !video.youtubeUrl)) {
          continue;
        }
        
        // Find section ID if section index provided
        let sectionId = video.sectionId;
        if (video.sectionIndex !== undefined && video.sectionIndex >= 0 && video.sectionIndex < sections.length) {
          const section = updatedSections.find(s => s.originalIndex === video.sectionIndex);
          if (section) {
            sectionId = section.id;
          }
        }
        
        if (video.id && existingVideoMap.has(video.id)) {
          // Update existing video
          const updates = [];
          const params = [];
          
          updates.push('title = ?');
          params.push(video.title);
          
          updates.push('description = ?');
          params.push(video.description || '');
          
          updates.push('section_id = ?');
          params.push(sectionId || null);
          
          updates.push('sequence = ?');
          params.push(i + 1);
          
          if (video.youtubeUrl) {
            // Validate YouTube URL
            const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
            if (youtubeRegex.test(video.youtubeUrl)) {
              // Extract YouTube video ID
              const videoIdMatch = video.youtubeUrl.match(/([a-zA-Z0-9_-]{11})/);
              const videoId = videoIdMatch ? videoIdMatch[0] : null;
              
              if (videoId) {
                // Generate YouTube embed URL
                const embedUrl = `https://www.youtube.com/embed/${videoId}`;
                
                updates.push('video_url = ?');
                params.push(embedUrl);
                
                // Use default thumbnail if not explicitly provided
                if (!video.thumbnailUrl) {
                  updates.push('thumbnail_url = ?');
                  params.push(`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`);
                }
              }
            }
          }
          
          if (video.thumbnailUrl) {
            updates.push('thumbnail_url = ?');
            params.push(video.thumbnailUrl);
          }
          
          if (video.duration !== undefined) {
            updates.push('duration = ?');
            params.push(video.duration || 0);
          }
          
          if (video.status) {
            updates.push('status = ?');
            params.push(video.status);
          }
          
          params.push(video.id);
          params.push(id);
          
          await connection.query(
            `UPDATE videos SET ${updates.join(', ')} WHERE id = ? AND course_id = ?`,
            params
          );
        } else if (video.youtubeUrl) {
          // Create new video
          // Validate YouTube URL
          const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
          if (!youtubeRegex.test(video.youtubeUrl)) {
            continue;
          }
          
          // Extract YouTube video ID
          const videoIdMatch = video.youtubeUrl.match(/([a-zA-Z0-9_-]{11})/);
          const videoId = videoIdMatch ? videoIdMatch[0] : null;
          
          if (!videoId) {
            continue;
          }
          
          // Generate YouTube embed URL
          const embedUrl = `https://www.youtube.com/embed/${videoId}`;
          
          // Use default thumbnail if not provided
          const videoThumbnail = video.thumbnailUrl || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
          
          // Create video
          await connection.query(
            `INSERT INTO videos (
              course_id, section_id, title, description, 
              video_url, thumbnail_url, duration, status, 
              sequence, video_type
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id, 
              sectionId, 
              video.title, 
              video.description || '', 
              embedUrl,
              videoThumbnail,
              video.duration || 0,
              video.status || 'published',
              i + 1,
              'youtube'
            ]
          );
        }
      }
      
      await connection.commit();
      
      // Clear cache
      coursesCache.clear();
      coursesCache.delete(`course_${id}`);
      logger.debug(`Invalidated cache for course ${id} after update`);
      
      logger.info(`Admin updated extended course ID ${id}`);
      
      return res.status(200).json({
        success: true,
        message: 'Course updated successfully with sections and videos'
    });
  } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    logger.error(`Error updating extended course: ${error.message}`);
    return next(new BadRequestError('Error updating course with extended details', 500, error));
  }
};

// @desc    Get featured courses
// @route   GET /api/courses/featured
// @access  Public
export const getFeaturedCourses = async (req, res, next) => {
  try {
    // Check if data is in cache first
    const cacheKey = 'featured_courses';
    const cachedData = coursesCache.get(cacheKey);
    
    if (cachedData) {
      logger.debug('Serving featured courses from cache');
      return res.status(200).json({
        success: true,
        data: cachedData
      });
    }
    
    const pool = await getDbPool();
    
    const [courses] = await pool.query(`
      SELECT id, name, description, price, image_url
      FROM products WHERE type = 'course'
      ORDER BY id DESC
      LIMIT 6
    `);
    
    // Store in cache for future requests
    coursesCache.set(cacheKey, courses);
    
    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    logger.error('Error fetching featured courses:', error);
    return next(new BadRequestError('Error fetching featured courses', 500, error));
  }
};

// @desc    Get all enrolled courses (alias of getUserEnrolledCourses)
// @route   GET /api/courses/user/enrolled
// @access  Private
export const getEnrolledCourses = async (req, res, next) => {
  return getUserEnrolledCourses(req, res, next);
};

// @desc    Enroll in a course
// @route   POST /api/courses/enroll/:id
// @access  Private
export const enrollCourse = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const courseId = req.params.id;
    
    const pool = await getDbPool();
    
    // Check if course exists
    const [courseCheck] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND type = 'course' AND is_available = 1`,
      [courseId]
    );
    
    if (courseCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not available'
      });
    }
    
    // Check if already enrolled
    const [enrollmentCheck] = await pool.query(
      `SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?`,
      [userId, courseId]
    );
    
    if (enrollmentCheck.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }
    
    // Create enrollment
    await pool.query(
      `INSERT INTO user_enrollments (user_id, course_id) VALUES (?, ?)`,
      [userId, courseId]
    );
    
    // Clear user's enrollment cache
    if (coursesCache && typeof coursesCache.delete === 'function') {
      coursesCache.delete(`enrolled_courses_${userId}`);
      logger.info(`Invalidated enrollment cache for user ${userId} after course enrollment`);
    }
    
    return res.status(201).json({
      success: true,
      message: 'Successfully enrolled in course'
    });
  } catch (error) {
    logger.error(`Error enrolling in course ${req.params.id}:`, error);
    return next(new BadRequestError('Error enrolling in course', 500, error));
  }
};

// @desc    Unenroll from a course
// @route   POST /api/courses/unenroll/:id
// @access  Private
export const unenrollCourse = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const courseId = req.params.id;
    
    const pool = await getDbPool();
    
    // Delete enrollment
    const [result] = await pool.query(
      `DELETE FROM user_enrollments WHERE user_id = ? AND course_id = ?`,
      [userId, courseId]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Not enrolled in this course'
      });
    }
    
    // Clear user's enrollment cache
    if (coursesCache && typeof coursesCache.delete === 'function') {
      coursesCache.delete(`enrolled_courses_${userId}`);
      logger.info(`Invalidated enrollment cache for user ${userId} after course unenrollment`);
    }
    
    return res.status(200).json({
      success: true,
      message: 'Successfully unenrolled from course'
    });
  } catch (error) {
    logger.error(`Error unenrolling from course ${req.params.id}:`, error);
    return next(new BadRequestError('Error unenrolling from course', 500, error));
  }
};

// @desc    Clear course cache
// @route   POST /api/courses/cache/clear
// @access  Admin
export const clearCourseCache = async (req, res, next) => {
  try {
    coursesCache.clear();
    logger.info('Admin cleared course cache');
    return res.status(200).json({
      success: true,
      message: 'Course cache cleared successfully'
    });
  } catch (error) {
    logger.error(`Error clearing course cache: ${error.message}`);
    return next(new BadRequestError('Error clearing course cache', 500, error));
  }
};

// @desc    Update course last update date
// @route   PUT /api/courses/:id/last-update
// @access  Admin
export const updateCourseLastUpdate = async (req, res, next) => {
  try {
    // Get courseId from req.params.id or req.params.courseId to handle both route parameter names
    const id = req.params.id || req.params.courseId;
    const { lastUpdate } = req.body;
    
    let lastUpdateDate;
    
    // If a specific date is provided, use it; otherwise use current date
    if (lastUpdate) {
      lastUpdateDate = new Date(lastUpdate);
      // Validate the date
      if (isNaN(lastUpdateDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid date format'
        });
      }
    } else {
      lastUpdateDate = new Date();
    }
    
    const formattedDate = lastUpdateDate.toISOString().split('T')[0]; // Format as YYYY-MM-DD
    
    const pool = await getDbPool();
    
    // Check if course exists
    const [courses] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND type = "course"',
      [id]
    );
    
    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Update the last_update field
    await pool.query(
      'UPDATE products SET last_update = ? WHERE id = ?',
      [formattedDate, id]
    );
    
    // Clear the cache to reflect changes
    coursesCache.clear();
    
    logger.info(`Admin updated last_update for course ID ${id} to ${formattedDate}`);
    
    return res.status(200).json({
      success: true,
      message: 'Course last update date updated successfully',
      data: {
        id,
        last_update: formattedDate
      }
    });
  } catch (error) {
    logger.error(`Error updating course last update: ${error.message}`);
    return next(new BadRequestError('Error updating course last update', 500, error));
  }
};

// @desc    Get all courses for admin (with enrollments and video counts)
// @route   GET /api/admin/courses
// @access  Admin
export const getAllAdminCourses = async (req, res, next) => {
  try {
    const pool = await getDbPool();
    
    // Debug log before query execution
    logger.info(`Attempting to retrieve admin courses`);
    
    // Get all courses with enrollment and video counts
    // Simplified query without referencing user_enrollments table which might be empty
    const [courses] = await pool.query(`
      SELECT p.*, 
        (SELECT COUNT(*) FROM videos WHERE course_id = p.id) as video_count
      FROM products p
      WHERE p.type = 'course'
      ORDER BY p.created_at DESC
    `);
    
    logger.info(`Retrieved ${courses.length} admin courses`);

    return res.status(200).json({
      success: true,
      data: courses
    });
  } catch (error) {
    logger.error(`Error getting admin courses: ${error.message}`);
    return next(new BadRequestError('Error retrieving courses', 500, error));
  }
};

// @desc    Create a new course 
// @route   POST /api/admin/courses
// @access  Admin
export const createCourse = async (req, res, next) => {
  try {
    const { name, description, tags, short_description, specifications, curriculum } = req.body;
    let { price } = req.body;
    
    // Debug logging
    logger.info(`Creating course with data:`, {
      body: req.body,
      file: req.file ? {
        filename: req.file.filename,
        path: req.file.path,
        mimetype: req.file.mimetype
      } : 'No file uploaded'
    });
    
    // Validate required fields
    if (!name || !description || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, description, and price are required fields'
      });
    }
    
    // Parse numeric fields
    price = parseFloat(price);
    if (isNaN(price)) {
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid number'
      });
    }
    
    const pool = await getDbPool();
    
    // Generate a slug from the course name
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')  // Replace non-alphanumeric chars with hyphens
      .replace(/^-|-$/g, '')        // Remove leading/trailing hyphens
      .substring(0, 200);           // Truncate to safe length
    
    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // Process curriculum data
      let processedCurriculum = null;
      if (curriculum !== undefined) {
        try {
          // If it's already a valid JSON string, validate it
          if (typeof curriculum === 'string') {
            // Try to parse and validate the structure
            const parsed = JSON.parse(curriculum);
            if (Array.isArray(parsed) && parsed.length > 0) {
              processedCurriculum = curriculum; // Use the original string if valid
            } else {
              throw new Error('Invalid curriculum structure');
            }
          } else if (typeof curriculum === 'object') {
            // If it's an object, validate and stringify it
            if (Array.isArray(curriculum) && curriculum.length > 0) {
              processedCurriculum = JSON.stringify(curriculum);
            } else {
              throw new Error('Invalid curriculum structure');
            }
          } else {
            throw new Error('Invalid curriculum format');
          }
        } catch (err) {
          logger.error('Invalid curriculum format:', err);
          throw new BadRequestError('Invalid curriculum format');
        }
      }
      
      // Insert course with all fields including curriculum
      const [result] = await connection.query(`
        INSERT INTO products (
          name,
          description,
          price,
          type,
          slug,
          short_description,
          specifications,
          curriculum
        ) VALUES (?, ?, ?, 'course', ?, ?, ?, ?)
      `, [
        name.trim(),
        description.trim(),
        price,
        slug,
        short_description ? short_description.trim() : null,
        specifications ? specifications.trim() : null,
        processedCurriculum
      ]);
      
      // Handle image upload
      if (req.file) {
        await connection.query(
          'UPDATE products SET image_url = ? WHERE id = ?',
          [`/uploads/courses/${req.file.filename}`, result.insertId]
        );
      }
    
    // Process tags if provided
    if (tags) {
        const tagArray = typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : [];
          for (const tag of tagArray) {
          await connection.query(
            'INSERT INTO course_tags (course_id, tag) VALUES (?, ?)',
            [result.insertId, tag]
          );
        }
      }
      
      await connection.commit();
      connection.release();
    
    // Clear cache
    coursesCache.clear();
    
    return res.status(201).json({
      success: true,
      message: 'Course created successfully',
        data: { id: result.insertId }
    });
    } catch (error) {
      connection.release();
      throw error;
    }
  } catch (error) {
    logger.error(`Error creating course: ${error.message}`);
    return next(new BadRequestError('Error creating course', 500, error));
  }
};

// @desc    Update existing course
// @route   PUT /api/admin/courses/:id
// @access  Admin
export const updateCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, tags, short_description, specifications, curriculum } = req.body;
    let { price } = req.body;
    
    // Debug log
    logger.info(`Updating course ID ${id} with data:`, {
      body: req.body,
      file: req.file ? {
        filename: req.file.filename,
        path: req.file.path,
        mimetype: req.file.mimetype
      } : 'No file uploaded'
    });
    
    const pool = await getDbPool();
    
    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // Validate the course exists
      const [courses] = await connection.query(
      'SELECT * FROM products WHERE id = ? AND type = "course"',
      [id]
    );
    
    if (courses.length === 0) {
        await connection.rollback();
        connection.release();
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
      }
    
      // Build update query
    const updates = [];
    const params = [];
    
    if (name) {
      updates.push('name = ?');
      params.push(name.trim());
    }
    
    if (description) {
      updates.push('description = ?');
      params.push(description.trim());
    }
    
    if (price !== undefined) {
      const numPrice = parseFloat(price);
      if (!isNaN(numPrice)) {
        updates.push('price = ?');
        params.push(numPrice);
      }
    }
    
      if (short_description !== undefined) {
      updates.push('short_description = ?');
      params.push(short_description.trim());
    }
    
      if (specifications !== undefined) {
      updates.push('specifications = ?');
      params.push(specifications.trim());
    }
    
      if (curriculum !== undefined) {
        updates.push('curriculum = ?');
        // Handle curriculum data properly
        try {
          // If it's already a valid JSON string, validate it
          let curriculumToStore;
          if (typeof curriculum === 'string') {
            // Try to parse and validate the structure
            const parsed = JSON.parse(curriculum);
            if (Array.isArray(parsed) && parsed.length > 0) {
              curriculumToStore = curriculum; // Use the original string if valid
            } else {
              throw new Error('Invalid curriculum structure');
            }
          } else if (typeof curriculum === 'object') {
            // If it's an object, validate and stringify it
            if (Array.isArray(curriculum) && curriculum.length > 0) {
              curriculumToStore = JSON.stringify(curriculum);
            } else {
              throw new Error('Invalid curriculum structure');
            }
          } else {
            throw new Error('Invalid curriculum format');
          }
          params.push(curriculumToStore);
        } catch (err) {
          logger.error('Invalid curriculum format:', err);
          throw new BadRequestError('Invalid curriculum format');
        }
      }
    
      if (req.file) {
      updates.push('image_url = ?');
        params.push(`/uploads/courses/${req.file.filename}`);
    }
    
    // Add the ID to params
    params.push(id);
    
    // Execute update if there are fields to update
    if (updates.length > 0) {
        await connection.query(
        `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }
    
    // Update tags if provided
    if (tags) {
        // Remove existing tags
        await connection.query('DELETE FROM course_tags WHERE course_id = ?', [id]);
          
        // Add new tags
        const tagArray = typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : [];
          for (const tag of tagArray) {
          await connection.query(
            'INSERT INTO course_tags (course_id, tag) VALUES (?, ?)',
            [id, tag]
          );
        }
      }
      
      await connection.commit();
    
    // Clear cache
    coursesCache.clear();
    coursesCache.delete(`course_${id}`);
    logger.debug(`Invalidated cache for course ${id} after update`);
    
      logger.info(`Updated course ID ${id} with image: ${req.file ? req.file.filename : 'No file uploaded'}`);
    
    return res.status(200).json({
      success: true,
        message: 'Course updated successfully',
        data: {
          image_url: req.file ? `/uploads/courses/${req.file.filename}` : 'No file uploaded'
        }
      });
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } catch (error) {
    logger.error(`Error updating course: ${error.message}`);
    return next(new BadRequestError('Error updating course', 500, error));
  }
};

// @desc    Delete a course
// @route   DELETE /api/admin/courses/:id
// @access  Admin
export const deleteCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const pool = await getDbPool();
    
    // Check if course exists
    const [courses] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND type = "course"',
      [id]
    );
    
    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    // Delete the course
    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    
    // Clear cache
    coursesCache.clear();
    coursesCache.delete(`course_${id}`);
    logger.debug(`Invalidated cache for course ${id} after deletion`);
    
    logger.info(`Admin deleted course ID ${id}`);
    
    return res.status(200).json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    logger.error(`Error deleting course: ${error.message}`);
    return next(new BadRequestError('Error deleting course', 500, error));
  }
};

// @desc    Update video sequence (reorder videos)
// @route   PUT /api/admin/courses/:courseId/videos/reorder
// @access  Admin
export const reorderVideos = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const { videoOrder } = req.body;
    
    // Validate videoOrder
    if (!Array.isArray(videoOrder) || videoOrder.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Video order array is required'
      });
    }
    
    const pool = await getDbPool();
    
    // Start a transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // Update each video's sequence
      for (let i = 0; i < videoOrder.length; i++) {
        const { id, sequence, sectionId } = videoOrder[i];
        
        await connection.query(
          `UPDATE videos SET sequence = ?, section_id = ? 
           WHERE id = ? AND course_id = ?`,
          [sequence, sectionId || null, id, courseId]
        );
      }
      
      await connection.commit();
      
      logger.info(`Reordered videos for course ${courseId}`);
      
      return res.status(200).json({
        success: true,
        message: 'Videos reordered successfully'
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    logger.error(`Error reordering videos: ${error.message}`);
    return next(new BadRequestError('Error reordering videos', 500, error));
  }
};

// @desc    Update course last access timestamp
// @route   POST /api/courses/:id/access
// @access  Private
export const updateLastAccessed = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    // Get courseId from req.params.id or req.params.courseId to handle both route parameter names
    const courseId = req.params.id || req.params.courseId;
    
    // Validate user and course IDs are available
    if (!userId || !courseId) {
      logger.warn(`Missing userId (${userId}) or courseId (${courseId}) in updateLastAccessed`);
      return res.status(400).json({
        success: false,
        message: 'User ID and Course ID are required'
      });
    }
    
    logger.debug(`Updating last_accessed for user ${userId} in course ${courseId}`);
    
    try {
      const pool = await getDbPool();
      
      // Update last_accessed timestamp
      await pool.query(`
        UPDATE user_enrollments 
        SET last_accessed = CURRENT_TIMESTAMP 
        WHERE user_id = ? AND course_id = ?
      `, [userId, courseId]);
      
      // Clear user's enrollment cache if the cache has a delete method
      if (coursesCache && typeof coursesCache.delete === 'function') {
        coursesCache.delete(`enrolled_courses_${userId}`);
        logger.debug(`Invalidated enrollment cache for user ${userId} after updating last_accessed timestamp`);
      } else if (coursesCache && typeof coursesCache.clear === 'function') {
        // Fallback to clearing the entire cache
        coursesCache.clear();
        logger.debug('Cleared entire course cache as fallback after updating last_accessed timestamp');
      }
      
      return res.status(200).json({
        success: true,
        message: 'Last accessed timestamp updated'
      });
    } catch (error) {
      logger.error(`Database error updating last accessed for course ${courseId}:`, error);
      return res.status(500).json({
        success: false,
        message: 'Error updating last accessed timestamp',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  } catch (error) {
    logger.error(`Error updating last accessed for course ${req.params.id || req.params.courseId}:`, error);
    return next(new BadRequestError('Error updating last accessed timestamp', 500, error));
  }
};

// @desc    Add a comment to a course
// @route   POST /api/courses/:courseId/comments
// @access  Private (enrolled or admin)
export const addCourseComment = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;
    
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Comment content is required' });
    }
    
    const pool = await getDbPool();
    // Check if course exists
    const [courseCheck] = await pool.query('SELECT id FROM products WHERE id = ? AND type = "course"', [courseId]);
    if (courseCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    // Check if user is admin or enrolled
    const [userRole] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
    const isAdmin = userRole.length > 0 && userRole[0].role === 'admin';
    if (!isAdmin) {
      const [enrollmentCheck] = await pool.query('SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?', [userId, courseId]);
      if (enrollmentCheck.length === 0) {
        return res.status(403).json({ success: false, message: 'You must be enrolled in this course to comment' });
      }
    }
    // Insert comment
    const [result] = await pool.query(
      'INSERT INTO course_comments (course_id, user_id, content, created_at) VALUES (?, ?, ?, NOW())',
      [courseId, userId, content.trim()]
    );
    // Get user info
    const [userInfo] = await pool.query('SELECT username FROM users WHERE id = ?', [userId]);
    // Return the new comment
    return res.status(201).json({
      success: true,
      data: {
        id: result.insertId,
        user_name: userInfo[0]?.username || 'User',
        content: content.trim(),
        created_at: new Date().toISOString(),
        likes: 0
      }
    });
  } catch (error) {
    logger.error('Error adding course comment:', error);
    return res.status(500).json({ success: false, message: 'Error adding comment' });
  }
};

// @desc    Add a review to a course
// @route   POST /api/courses/:courseId/reviews
// @access  Private (enrolled or admin)
export const addCourseReview = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { content, rating } = req.body;
    const userId = req.user.id;
    
    // Modified validation - REQUIRE both content AND rating
    if (!content || !content.trim() || !rating || rating <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Both review text and star rating are required' 
      });
    }
    
    const pool = await getDbPool();
    // Check if course exists
    const [courseCheck] = await pool.query('SELECT id FROM products WHERE id = ? AND type = "course"', [courseId]);
    if (courseCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    // Check if user is admin or enrolled
    const [userRole] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
    const isAdmin = userRole.length > 0 && userRole[0].role === 'admin';
    if (!isAdmin) {
      const [enrollmentCheck] = await pool.query('SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?', [userId, courseId]);
      if (enrollmentCheck.length === 0) {
        return res.status(403).json({ success: false, message: 'You must be enrolled in this course to review' });
      }
    }
    
    // Check if user already has a review for this course
    const [existingReview] = await pool.query(
      'SELECT id FROM course_reviews WHERE user_id = ? AND course_id = ?',
      [userId, courseId]
    );
    
    let result;
    const finalRating = rating && rating > 0 ? rating : 1;
    const finalContent = content ? content.trim() : '';
    
    if (existingReview.length > 0) {
      // Update existing review
      [result] = await pool.query(
        'UPDATE course_reviews SET content = ?, rating = ?, updated_at = NOW() WHERE id = ?',
        [finalContent, finalRating, existingReview[0].id]
      );
      result.insertId = existingReview[0].id; // Use existing ID for response
    } else {
      // Insert new review
      [result] = await pool.query(
        'INSERT INTO course_reviews (course_id, user_id, content, rating, created_at) VALUES (?, ?, ?, ?, NOW())',
        [courseId, userId, finalContent, finalRating]
      );
    }
    
    // Get user info
    const [userInfo] = await pool.query('SELECT username FROM users WHERE id = ?', [userId]);
    
    // Return the review
    return res.status(201).json({
      success: true,
      data: {
        id: result.insertId,
        user_name: userInfo[0]?.username || 'User',
        content: finalContent,
        rating: finalRating,
        created_at: new Date().toISOString(),
        updated: existingReview.length > 0
      }
    });
  } catch (error) {
    logger.error('Error adding course review:', error);
    return res.status(500).json({ success: false, message: 'Error adding review' });
  }
};

// @desc    Get all comments for a course
// @route   GET /api/courses/:courseId/comments
// @access  Private (enrolled or admin)
export const getCourseComments = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;
    const pool = await getDbPool();
    // Check if course exists
    const [courseCheck] = await pool.query('SELECT id FROM products WHERE id = ? AND type = "course"', [courseId]);
    if (courseCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    // Check if user is admin or enrolled
    const [userRole] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
    const isAdmin = userRole.length > 0 && userRole[0].role === 'admin';
    if (!isAdmin) {
      const [enrollmentCheck] = await pool.query('SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?', [userId, courseId]);
      if (enrollmentCheck.length === 0) {
        return res.status(403).json({ success: false, message: 'You must be enrolled in this course to view comments' });
      }
    }
    // Fetch comments
    const [comments] = await pool.query(
      `SELECT c.id, u.username as user_name, c.content, c.created_at, c.likes
       FROM course_comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.course_id = ?
       ORDER BY c.created_at DESC`,
      [courseId]
    );
    return res.status(200).json({ success: true, data: comments });
  } catch (error) {
    logger.error('Error fetching course comments:', error);
    return res.status(500).json({ success: false, message: 'Error fetching comments' });
  }
};

// @desc    Get all reviews for a course
// @route   GET /api/courses/:courseId/reviews
// @access  Private (enrolled or admin)
export const getCourseReviews = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;
    const pool = await getDbPool();
    // Check if course exists
    const [courseCheck] = await pool.query('SELECT id FROM products WHERE id = ? AND type = "course"', [courseId]);
    if (courseCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    // Check if user is admin or enrolled
    const [userRole] = await pool.query('SELECT role FROM users WHERE id = ?', [userId]);
    const isAdmin = userRole.length > 0 && userRole[0].role === 'admin';
    if (!isAdmin) {
      const [enrollmentCheck] = await pool.query('SELECT id FROM user_enrollments WHERE user_id = ? AND course_id = ?', [userId, courseId]);
      if (enrollmentCheck.length === 0) {
        return res.status(403).json({ success: false, message: 'You must be enrolled in this course to view reviews' });
      }
    }
    
    let helpfulTable = true;
    
    // Check if review_helpful table exists
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_NAME = 'review_helpful'
      AND TABLE_SCHEMA = DATABASE()
    `);
    
    if (tables.length === 0) {
      // Table doesn't exist, create it
      helpfulTable = false;
      await pool.query(`
        CREATE TABLE IF NOT EXISTS review_helpful (
          id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NOT NULL,
          review_id INT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_helpful (user_id, review_id),
          FOREIGN KEY (review_id) REFERENCES course_reviews(id) ON DELETE CASCADE
        )
      `);
    }
    
    // Fetch reviews with helpful counts and user's helpful status
    let reviews;
    if (helpfulTable) {
      [reviews] = await pool.query(
        `SELECT r.id, COALESCE(r.display_name, u.name) as user_name, r.content, r.rating, r.created_at,
                (SELECT COUNT(*) FROM review_helpful h WHERE h.review_id = r.id) as helpful_count,
                EXISTS(SELECT 1 FROM review_helpful h WHERE h.review_id = r.id AND h.user_id = ?) as marked_helpful
         FROM course_reviews r
         JOIN users u ON r.user_id = u.id
         WHERE r.course_id = ?
         ORDER BY r.created_at DESC`,
        [userId, courseId]
      );
    } else {
      // If table was just created, no helpful counts yet
      [reviews] = await pool.query(
        `SELECT r.id, COALESCE(r.display_name, u.name) as user_name, r.content, r.rating, r.created_at,
                0 as helpful_count,
                0 as marked_helpful
         FROM course_reviews r
         JOIN users u ON r.user_id = u.id
         WHERE r.course_id = ?
         ORDER BY r.created_at DESC`,
        [courseId]
      );
    }
    
    return res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    logger.error('Error fetching course reviews:', error);
    return res.status(500).json({ success: false, message: 'Error fetching reviews' });
  }
};

// @desc    Get public reviews for a course
// @route   GET /api/courses/:courseId/reviews/public
// @access  Public
export const getPublicCourseReviews = async (req, res) => {
  try {
    const { courseId } = req.params;
    const pool = await getDbPool();
    
    // Check if course exists
    const [courseCheck] = await pool.query('SELECT id FROM products WHERE id = ? AND type = "course"', [courseId]);
    if (courseCheck.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    
    // Check if review_helpful table exists
    const [tables] = await pool.query(`
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_NAME = 'review_helpful'
      AND TABLE_SCHEMA = DATABASE()
    `);
    
    // Fetch reviews with helpful counts but no user-specific data
    let reviews;
    if (tables.length > 0) {
      [reviews] = await pool.query(
        `SELECT r.id, COALESCE(r.display_name, u.name) as user_name, r.content, r.rating, r.created_at,
                (SELECT COUNT(*) FROM review_helpful h WHERE h.review_id = r.id) as helpful_count,
                false as marked_helpful
         FROM course_reviews r
         JOIN users u ON r.user_id = u.id
         WHERE r.course_id = ?
         ORDER BY r.created_at DESC`,
        [courseId]
      );
    } else {
      // If helpful table doesn't exist
      [reviews] = await pool.query(
        `SELECT r.id, COALESCE(r.display_name, u.name) as user_name, r.content, r.rating, r.created_at,
                0 as helpful_count,
                false as marked_helpful
         FROM course_reviews r
         JOIN users u ON r.user_id = u.id
         WHERE r.course_id = ?
         ORDER BY r.created_at DESC`,
        [courseId]
      );
    }
    
    return res.status(200).json({ success: true, data: reviews });
  } catch (error) {
    logger.error('Error fetching public course reviews:', error);
    return res.status(500).json({ success: false, message: 'Error fetching reviews' });
  }
};

// @desc    Mark a review as helpful
// @route   POST /api/courses/:courseId/reviews/:reviewId/helpful
// @access  Private
export const markReviewHelpful = async (req, res) => {
  try {
    const { courseId, reviewId } = req.params;
    const userId = req.user.id;
    
    const pool = await getDbPool();
    
    // Check if review exists
    const [reviewCheck] = await pool.query(
      'SELECT id FROM course_reviews WHERE id = ? AND course_id = ?',
      [reviewId, courseId]
    );
    
    if (reviewCheck.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }
    
    // Check if user has already marked this review as helpful
    const [helpfulCheck] = await pool.query(
      'SELECT * FROM review_helpful WHERE user_id = ? AND review_id = ?',
      [userId, reviewId]
    ).catch(async (err) => {
      // If the table doesn't exist, create it
      if (err.code === 'ER_NO_SUCH_TABLE') {
        logger.info('Creating review_helpful table...');
        await pool.query(`
          CREATE TABLE IF NOT EXISTS review_helpful (
            id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT NOT NULL,
            review_id INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY unique_helpful (user_id, review_id),
            FOREIGN KEY (review_id) REFERENCES course_reviews(id) ON DELETE CASCADE
          )
        `);
        return [[]]; // Return empty result to continue
      }
      throw err; // Re-throw if it's a different error
    });
    
    if (helpfulCheck && helpfulCheck.length > 0) {
      // User already marked this review as helpful, so remove it
      await pool.query(
        'DELETE FROM review_helpful WHERE user_id = ? AND review_id = ?',
        [userId, reviewId]
      );
      
      return res.status(200).json({
        success: true,
        message: 'Review unmarked as helpful',
        helpful: false
      });
    }
    
    // Mark review as helpful
    await pool.query(
      'INSERT INTO review_helpful (user_id, review_id) VALUES (?, ?)',
      [userId, reviewId]
    );
    
    // Get total helpful count for this review
    const [helpfulCount] = await pool.query(
      'SELECT COUNT(*) as count FROM review_helpful WHERE review_id = ?',
      [reviewId]
    );
    
    return res.status(200).json({
      success: true,
      message: 'Review marked as helpful',
      helpful: true,
      count: helpfulCount[0].count
    });
  } catch (error) {
    logger.error('Error marking review as helpful:', error);
    return res.status(500).json({
      success: false,
      message: 'Error marking review as helpful'
    });
  }
};

/**
 * Get a simple list of courses for admin panel filtering
 * @route   GET /api/admin/courses/list
 * @access  Admin
 */
export const getCoursesForAdmin = async (req, res) => {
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
    logger.error('Error getting courses list for admin:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error getting courses list'
    });
  }
};
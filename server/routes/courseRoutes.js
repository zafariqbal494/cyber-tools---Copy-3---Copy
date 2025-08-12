import express from 'express';
import { 
  getMyCourses,
  getCourseContent,
  getLessonVideo,
  updateProgress,
  getCourseStats,
  getCourses, getCourseById,
  getCourseSections, createSection, updateSection, deleteSection,
  getCourseVideos, createVideo, updateVideo, deleteVideo, moveVideo,
  getUserEnrolledCourses, getCourseResources,
  createCourseExtended, updateCourseExtended,
  getEnrolledCourses, enrollCourse, unenrollCourse,
  getFeaturedCourses,
  clearCourseCache,
  updateCourseLastUpdate,
  updateLastAccessed,
  createCourse, 
  updateCourse,
  deleteCourse,
  reorderVideos,
  addCourseComment,
  addCourseReview,
  getCourseComments,
  getCourseReviews,
  markReviewHelpful,
  getPublicCourseReviews
} from '../controllers/courseController.js';
import { protect, admin } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { z } from 'zod';
import upload from '../middleware/upload.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Validation schemas
const progressSchema = z.object({
  watchedSeconds: z.number().optional(),
  isCompleted: z.boolean().optional()
}).refine(data => data.watchedSeconds !== undefined || data.isCompleted !== undefined, {
  message: 'Either watchedSeconds or isCompleted must be provided'
});

const courseIdParam = z.object({
  courseId: z.coerce.number().positive()
});

const lessonIdParam = z.object({
  lessonId: z.coerce.number().positive()
});

// Public routes
router.get('/', getCourses);
router.get('/featured', getFeaturedCourses);
router.get('/:id', getCourseById);

// User routes - protected
router.get('/enrolled', protect, getUserEnrolledCourses);
router.get('/user/enrolled', protect, getEnrolledCourses);
router.get('/enrolled-courses', protect, getUserEnrolledCourses);
router.post('/enroll/:id', protect, enrollCourse);
router.delete('/enroll/:id', protect, unenrollCourse);

// Course-specific routes
router.get('/:id/sections', protect, getCourseSections);
router.get('/:id/videos', protect, async (req, res, next) => {
  try {
    await getCourseVideos(req, res, next);
  } catch (err) {
    logger.error(`Unhandled error in course videos endpoint: ${err.message}`, { 
      courseId: req.params.id,
      userId: req.user?.id,
      stack: err.stack
    });
    
    return res.status(500).json({
      success: false,
      message: 'An error occurred while retrieving course videos',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});
router.get('/:id/resources', protect, getCourseResources);
router.post('/:id/access', protect, updateLastAccessed);

// Admin routes
router.post('/', protect, admin, upload.single('image'), createCourse);
router.post('/extended', protect, admin, upload.single('image'), createCourseExtended);
router.put('/:id/extended', protect, admin, upload.single('image'), updateCourseExtended);
router.put('/:id', protect, admin, upload.single('image'), updateCourse);
router.delete('/:id', protect, admin, deleteCourse);
router.post('/:id/sections', protect, admin, createSection);
router.put('/:id/sections/:sectionId', protect, admin, updateSection);
router.delete('/:id/sections/:sectionId', protect, admin, deleteSection);
router.post('/:id/videos', protect, admin, createVideo);
router.put('/:id/videos/:videoId', protect, admin, updateVideo);
router.delete('/:id/videos/:videoId', protect, admin, deleteVideo);
router.post('/:id/videos/:videoId/move', protect, admin, moveVideo);
router.put('/:id/videos/reorder', protect, admin, reorderVideos);

// Cache management
router.post('/cache/clear', protect, admin, clearCourseCache);
router.post('/:id/update-timestamp', protect, admin, updateCourseLastUpdate);

// Add comment to a course
router.post('/:courseId/comments', protect, addCourseComment);
// Add review to a course
router.post('/:courseId/reviews', protect, addCourseReview);

// Fetch all comments for a course
router.get('/:courseId/comments', protect, getCourseComments);
// Fetch all reviews for a course
router.get('/:courseId/reviews', protect, getCourseReviews);

// Fetch public reviews for a course (no auth required)
router.get('/:courseId/reviews/public', getPublicCourseReviews);

// Mark a review as helpful
router.post('/:courseId/reviews/:reviewId/helpful', protect, markReviewHelpful);

export default router;
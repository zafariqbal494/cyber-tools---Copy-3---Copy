import express from 'express';
import { isAdmin, authenticate } from '../middleware/authMiddleware.js';
import { uploadCourseImage, uploadCourseVideo } from '../middleware/fileUpload.js';
import * as adminController from '../controllers/adminController.js';
import * as courseController from '../controllers/courseController.js';
import * as reviewController from '../controllers/reviewController.js';
import * as paymentController from '../controllers/paymentController.js';

const router = express.Router();

// Apply authentication and admin check middleware to all routes
router.use(authenticate, isAdmin);

// Admin dashboard stats
router.get('/stats', adminController.getAdminStats);

// Course management
router.get('/courses', courseController.getAllAdminCourses);
router.get('/courses/list', courseController.getCoursesForAdmin);
router.post('/courses', uploadCourseImage, courseController.createCourse);
router.get('/courses/:id', courseController.getCourseById);
router.put('/courses/:id', uploadCourseImage, courseController.updateCourse);
router.delete('/courses/:id', courseController.deleteCourse);

// Course section and video management
router.get('/courses/:courseId/sections', courseController.getCourseSections);
router.post('/courses/:courseId/sections', courseController.createSection);
router.put('/courses/:courseId/sections/:sectionId', courseController.updateSection);
router.delete('/courses/:courseId/sections/:sectionId', courseController.deleteSection);

// Video content management
router.get('/courses/:courseId/videos', courseController.getCourseVideos);
router.post('/courses/:courseId/videos', uploadCourseVideo, courseController.createVideo);
router.put('/courses/:courseId/videos/:videoId', uploadCourseVideo, courseController.updateVideo);
router.delete('/courses/:courseId/videos/:videoId', courseController.deleteVideo);

// User management
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUsers);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

// Payment management
router.get('/payments', paymentController.getAllPayments);
router.put('/payments/:id/status', paymentController.updatePaymentStatus || ((req, res) => res.status(501).json({ success: false, message: 'Not implemented' })));

// Review management
router.get('/reviews/debug', reviewController.getDiagnosticData);
router.post('/reviews/repair', reviewController.repairHelpfulCounts);
router.get('/reviews', reviewController.getAdminReviews);
router.post('/reviews', reviewController.createManualReview);
router.delete('/reviews/:id', reviewController.deleteReview);

export default router; 
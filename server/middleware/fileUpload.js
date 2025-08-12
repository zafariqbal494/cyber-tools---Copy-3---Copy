import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger.js';

// Define storage engine for course images
const courseStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), 'uploads/courses');
    // Create the directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      logger.info(`Created upload directory: ${uploadDir}`);
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const filename = 'course-' + uniqueSuffix + ext;
    logger.info(`Generated filename for upload: ${filename}`);
    cb(null, filename);
  }
});

// Define storage engine for course videos
const videoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), 'uploads/videos');
    // Create the directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      logger.info(`Created video upload directory: ${uploadDir}`);
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const filename = 'video-' + uniqueSuffix + ext;
    logger.info(`Generated filename for video upload: ${filename}`);
    cb(null, filename);
  }
});

// File filter to ensure only images are uploaded
const imageFilter = (req, file, cb) => {
  const filetypes = /jpeg|jpg|png|gif|webp/;
  const mimetype = filetypes.test(file.mimetype);
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpg, jpeg, png, gif, webp)'), false);
  }
};

// File filter to ensure only videos are uploaded
const videoFilter = (req, file, cb) => {
  const filetypes = /mp4|avi|mov|mkv|webm/;
  const mimetype = filetypes.test(file.mimetype);
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only video files are allowed (mp4, avi, mov, mkv, webm)'), false);
  }
};

// Course image upload middleware
export const uploadCourseImage = multer({
  storage: courseStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: imageFilter
}).single('image');

// Course video upload middleware
export const uploadCourseVideo = multer({
  storage: videoStorage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
  fileFilter: videoFilter
}).single('video');

// Standalone function to ensure uploads directory exists
export const ensureUploadsDir = () => {
  try {
    const uploadDirs = [
      path.join(process.cwd(), 'uploads'),
      path.join(process.cwd(), 'uploads/courses'),
      path.join(process.cwd(), 'uploads/videos')
    ];
    
    for (const dir of uploadDirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        logger.info(`Created upload directory: ${dir}`);
      } else {
        logger.info(`Upload directory exists: ${dir}`);
        
        // Test write permissions
        try {
          const testFile = path.join(dir, '.test-write-access');
          fs.writeFileSync(testFile, 'test');
          fs.unlinkSync(testFile);
          logger.info(`Write permissions confirmed for: ${dir}`);
        } catch (writeErr) {
          logger.error(`No write permission for directory: ${dir}`, writeErr);
        }
      }
    }
    return true;
  } catch (error) {
    logger.error('Error ensuring uploads directory exists:', error);
    return false;
  }
};

// Handle file upload errors
export const handleFileUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // A Multer error occurred when uploading
    logger.error(`Multer error: ${err.code} - ${err.message}`);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size exceeds the 5MB limit'
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`
    });
  } else if (err) {
    // Some other error occurred
    logger.error(`File upload error: ${err.message}`);
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next();
}; 
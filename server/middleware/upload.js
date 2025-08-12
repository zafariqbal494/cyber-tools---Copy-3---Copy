import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { logger } from '../utils/logger.js';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create upload directories
const uploadDir = path.join(__dirname, '../uploads');
const videosDir = path.join(uploadDir, 'videos');
const thumbnailsDir = path.join(uploadDir, 'thumbnails');
const resourcesDir = path.join(uploadDir, 'resources');
const screenshotsDir = path.join(uploadDir, 'screenshots');
const tempDir = path.join(uploadDir, 'temp');

// Ensure directories exist
[uploadDir, videosDir, thumbnailsDir, resourcesDir, screenshotsDir, tempDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      logger.info(`Created directory: ${dir}`);
    } catch (error) {
      logger.error(`Failed to create directory ${dir}:`, error);
    }
  }
});

// File type validation helpers
const validateFileType = (file) => {
  // Define allowed MIME types and extensions by field
  const allowedTypes = {
    video: {
      mimeTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
      extensions: ['.mp4', '.webm', '.mov', '.m4v']
    },
    thumbnail: {
      mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      extensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif']
    },
    image: {
      mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'],
      extensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']
    },
    resource: {
      mimeTypes: [
        'application/pdf', 
        'application/msword', 
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain', 
        'application/zip', 
        'application/x-zip-compressed',
        'application/json',
        'text/csv'
      ],
      extensions: ['.pdf', '.doc', '.docx', '.txt', '.zip', '.json', '.csv']
    },
    screenshot: {
      mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
      extensions: ['.jpg', '.jpeg', '.png', '.webp']
    }
  };
  
  // Get allowed formats for this field
  const allowed = allowedTypes[file.fieldname];
  
  if (!allowed) {
    return {
      valid: false,
      message: `Unknown file field: ${file.fieldname}`
    };
  }
  
  // Check MIME type
  const validMimeType = allowed.mimeTypes.includes(file.mimetype);
  
  // Check file extension
  const ext = path.extname(file.originalname).toLowerCase();
  const validExtension = allowed.extensions.includes(ext);
  
  if (!validMimeType || !validExtension) {
    return {
      valid: false,
      message: `Invalid file type for ${file.fieldname}. Allowed types: ${allowed.extensions.join(', ')}`
    };
  }
  
  return { valid: true };
};

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Store initially in temp directory
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename by removing special characters
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_');
    
    // Generate a unique filename with original extension
    const uniquePrefix = crypto.randomBytes(8).toString('hex');
    const fileExt = path.extname(sanitizedName);
    const timestamp = Date.now();
    
    cb(null, `${uniquePrefix}-${timestamp}${fileExt}`);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Validate the file type
  const validation = validateFileType(file);
  
  if (!validation.valid) {
    logger.warn(`File rejected: ${file.originalname} (${file.mimetype}) - ${validation.message}`);
    return cb(new Error(validation.message), false);
  }
  
  // Accept the file
  cb(null, true);
};

// Create multer upload instance with specific limits per file type
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max file size
    files: 10 // Maximum 10 files per request
  }
});

// Cleanup function for temp files after upload
export const moveUploadedFiles = async (req, res, next) => {
  if (!req.files && !req.file) return next();
  
  const files = req.files || (req.file ? [req.file] : []);
  
  // Flatten the files array if it's an object (multer fields)
  const allFiles = Array.isArray(files) 
    ? files 
    : Object.values(files).flat();
  
  try {
    for (const file of allFiles) {
      let destDir = uploadDir;
      
      // Determine destination directory based on fieldname
      if (file.fieldname === 'video') {
        destDir = videosDir;
      } else if (file.fieldname === 'thumbnail' || file.fieldname === 'image') {
        destDir = thumbnailsDir;
      } else if (file.fieldname === 'resource') {
        destDir = resourcesDir;
      } else if (file.fieldname === 'screenshot') {
        destDir = screenshotsDir;
      }
      
      // Define target path
      const targetPath = path.join(destDir, file.filename);
      
      // Move file from temp to proper directory
      fs.renameSync(file.path, targetPath);
      
      // Update file path in request
      file.path = targetPath;
    }
    next();
  } catch (err) {
    logger.error('Error moving uploaded files:', err);
    // Cleanup any temp files
    for (const file of allFiles) {
      try {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      } catch (cleanupErr) {
        logger.error('Error cleaning up file:', cleanupErr);
      }
    }
    next(new Error('Error processing uploaded files'));
  }
};

// Error handler for multer upload errors
export const uploadErrorHandler = (err, req, res, next) => {
  if (err) {
    logger.error(`File upload error: ${err.message}`);
    
    // Remove any temporary files
    if (req.files || req.file) {
      const files = req.files || (req.file ? [req.file] : []);
      const allFiles = Array.isArray(files) ? files : Object.values(files).flat();
      
      for (const file of allFiles) {
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
            logger.info(`Cleaned up temporary file: ${file.path}`);
          }
        } catch (cleanupErr) {
          logger.error(`Failed to clean up file ${file.path}:`, cleanupErr);
        }
      }
    }
    
    // Return appropriate error response based on error type
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        message: 'File too large. Maximum size is 100MB.'
      });
    }
    
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(413).json({
        success: false,
        message: 'Too many files. Maximum is 10 files per request.'
      });
    }
    
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected file field.'
      });
    }
    
    if (err.message.includes('Invalid file type') || 
        err.message.includes('Unknown file field')) {
      return res.status(415).json({
        success: false,
        message: err.message
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'File upload failed: ' + err.message
    });
  }
  
  next();
};

export default upload;
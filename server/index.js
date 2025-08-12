import express from 'express';
import cors from 'cors';
import path from 'path';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import helmet from 'helmet';
import compression from 'compression';
import csrf from 'csurf';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fs from 'fs';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/authRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import testRoutes from './routes/testRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import logRoutes from './routes/logRoutes.js';

// Import middleware and helpers
import { errorHandler } from './middleware/errorHandler.js';
import { corsOptions } from './config/corsConfig.js';
import initDatabase from './setup/database-init.js';
import { logger } from './utils/logger.js';
import { apiLimiter, adminLimiter } from './middleware/rateLimit.js';
import { sanitizeInputs } from './middleware/inputValidation.js';
import { ensureUploadsDir } from './middleware/fileUpload.js';
import { getDbPool, ensureCourseCommentsTable, ensureCourseReviewsTable } from './config/db-helper.js';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    logger.info(`Created uploads directory at ${uploadsDir}`);
  }
} catch (error) {
  logger.error(`Failed to create uploads directory: ${error.message}`);
}

// Initialize express app
const app = express();
const PORT = process.env.PORT || 5000;

// Ensure uploads directory exists and is writable
ensureUploadsDir();

// Initialize database
initDatabase().catch(error => {
  logger.error('Failed to initialize database:', error);
  process.exit(1);
});

// Ensure course_comments and course_reviews tables exist
ensureCourseCommentsTable().then(() => logger.info('course_comments table ensured')).catch(logger.error);
ensureCourseReviewsTable().then(() => logger.info('course_reviews table ensured')).catch(logger.error);

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", "https://api.example.com"],
    }
  },
  crossOriginEmbedderPolicy: false, // Allow embedding in iframes
}));
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(compression());

// Apply sanitizeInputs middleware for all routes except GET and webhooks
app.use((req, res, next) => {
  if (req.method !== 'GET' && !req.path.startsWith('/api/webhooks')) {
    sanitizeInputs(req, res, next);
  } else {
    next();
  }
});

// Apply general API rate limiting
app.use('/api', apiLimiter);

// CSRF Protection - exclude webhooks and paths that don't need CSRF
const csrfProtection = csrf({ 
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  },
  ignoreMethods: ['GET', 'HEAD', 'OPTIONS'],
  value: (req) => {
    // Check in multiple places for CSRF token
    return req.headers['csrf-token'] || 
           req.headers['x-csrf-token'] || 
           req.body._csrf || 
           req.cookies._csrf;
  }
});

// CSRF Protection Middleware - applied to routes that need it
const csrfMiddleware = (req, res, next) => {
  // Skip CSRF for webhook routes, GET requests, and DELETE requests
  if (req.path.startsWith('/api/webhooks') || req.method === 'GET' || req.method === 'DELETE') {
    console.log(`Skipping CSRF for ${req.method} ${req.path}`);
    return next();
  }
  
  // Skip CSRF for course access endpoints used by users viewing courses
  if ((req.path.match(/\/api\/courses\/\d+\/access/) || 
       req.path.includes('/courses/') && req.path.includes('/access')) && 
      req.method === 'POST') {
    console.log(`[CSRF BYPASS] Skipping CSRF for course access endpoint: ${req.path}`);
    return next();
  }
  
  // Robust bypass for comments, reviews, and likes
  const bypassPaths = [
    /^\/api\/courses\/\d+\/comments\/?$/,
    /^\/api\/courses\/\d+\/reviews\/?$/,
    /^\/api\/comments\/\d+\/like\/?$/,
    /^\/api\/courses\/\d+\/reviews\/\d+\/helpful\/?$/
  ];
  if (
    req.method === 'POST' &&
    bypassPaths.some(rx => rx.test(req.originalUrl))
  ) {
    console.log(`[CSRF BYPASS] Skipping CSRF for course interaction endpoint: ${req.originalUrl}`);
    return next();
  }

  // Debug CSRF issues
  console.log(`CSRF check for ${req.method} ${req.path}`, {
    hasCsrfToken: !!req.cookies._csrf || !!req.body._csrf || !!req.headers['x-csrf-token'] || !!req.headers['csrf-token'],
    contentType: req.headers['content-type'],
    path: req.path,
    origin: req.headers.origin || 'no-origin',
    referer: req.headers.referer || 'no-referer'
  });
  
  // Skip CSRF for file uploads and course section management
  if ((req.path === '/api/admin/courses' && 
      req.method === 'POST' && 
      req.headers['content-type']?.includes('multipart/form-data')) ||
      req.path.includes('/sections')) {
    console.log('Skipping CSRF for course creation or section management');
    return next();
  }
  
  csrfProtection(req, res, next);
};

// Generate and send CSRF token
app.get('/api/csrf-token', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Add request debugging middleware for development
if (process.env.NODE_ENV === 'development') {
  app.use('/api', (req, res, next) => {
    console.log(`[DEBUG] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// Static files (using absolute paths)
app.use(express.static(path.join(__dirname, '../public')));
app.use('/uploads', express.static(path.join(__dirname, './uploads')));

// API Routes with CSRF protection
app.use('/api/auth', csrfMiddleware, authRoutes);
app.use('/api/payments', csrfMiddleware, paymentRoutes);
app.use('/api/webhooks', webhookRoutes); // No CSRF for webhooks
app.use('/api/test', testRoutes);
app.use('/api/courses', csrfMiddleware, courseRoutes);
app.use('/api/admin', adminLimiter, csrfMiddleware, adminRoutes);
app.use('/api/logs', logRoutes); // No CSRF for error logging

// Debug route for admin payments
app.get('/api/admin/payments-debug', (req, res) => {
  res.status(200).json({ 
    success: true, 
    message: 'Debug route working',
    data: [
      { 
        id: 1, 
        user_email: 'test@example.com', 
        product_id: 1, 
        product_name: 'Test Course', 
        product_type: 'course',
        amount: 99.99, 
        status: 'pending', 
        screenshot_url: 'test.jpg',
        transaction_date: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]
  });
});

// Debug route for course videos
app.get('/api/admin/courses/:courseId/videos-debug', (req, res) => {
  const courseId = req.params.courseId;
  res.status(200).json({ 
    success: true, 
    message: 'Debug route working',
    count: 3,
    data: [
      { 
        id: 1, 
        course_id: parseInt(courseId),
        title: 'Introduction to the Course',
        description: 'An overview of what you will learn in this course',
        video_url: 'https://example.com/videos/intro.mp4',
        thumbnail_url: '/uploads/thumbnails/intro.jpg',
        duration: 350, // 5:50
        status: 'published',
        sequence: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      { 
        id: 2, 
        course_id: parseInt(courseId),
        title: 'Chapter 1: Getting Started',
        description: 'Learn the basics and set up your environment',
        video_url: 'https://example.com/videos/chapter1.mp4',
        thumbnail_url: '/uploads/thumbnails/chapter1.jpg',
        duration: 720, // 12:00
        status: 'published',
        sequence: 2,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      { 
        id: 3, 
        course_id: parseInt(courseId),
        title: 'Chapter 2: Advanced Techniques',
        description: 'Dive deeper into advanced concepts',
        video_url: 'https://example.com/videos/chapter2.mp4',
        thumbnail_url: '/uploads/thumbnails/chapter2.jpg',
        duration: 950, // 15:50
        status: 'draft',
        sequence: 3,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]
  });
});

// Debug route for course sections
app.get('/api/admin/courses/:courseId/sections-debug', (req, res) => {
  const courseId = req.params.courseId;
  res.status(200).json({ 
    success: true, 
    message: 'Debug route working',
    count: 2,
    data: [
      { 
        id: 1, 
        course_id: parseInt(courseId),
        title: 'Module 1: Introduction',
        description: 'Foundation concepts for the course',
        sequence: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      { 
        id: 2, 
        course_id: parseInt(courseId),
        title: 'Module 2: Advanced Topics',
        description: 'Deep dive into more complex material', 
        sequence: 2,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ]
  });
});

// Public course endpoints that bypass CSRF for GET requests
app.get('/api/public/courses', async (req, res) => {
  try {
    // Get database connection
    const pool = await getDbPool();
    
    // Log the request
    console.log('Fetching all public courses');
    
    // Directly query courses including the newly added columns
    const [courses] = await pool.query(`
      SELECT id, name, description, price, slug, image_url, 
             type, purchases, specifications, faqs, short_description
      FROM products 
      WHERE type = 'course'
      ORDER BY id DESC
    `);
    
    console.log(`Found ${courses.length} courses`);
    
    // Return success response
    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    console.error('Error in public courses endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching courses',
      error: error.message
    });
  }
});

app.get('/api/public/courses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Public course detail request for: "${id}"`);
    
    const pool = await getDbPool();
    
    // First try exact matches
    const [courses] = await pool.query(`
      SELECT id, name, description, price, slug, image_url, 
             type, purchases, specifications, faqs, short_description
      FROM products 
      WHERE (id = ? OR LOWER(slug) = LOWER(?)) 
      AND type = 'course'
      LIMIT 1
    `, [id, id]);
    
    // If no exact match, try flexible matching
    if (courses.length === 0) {
      console.log('No exact match found, trying flexible search');
      const [flexibleResults] = await pool.query(`
        SELECT id, name, description, price, slug, image_url, 
               type, purchases, specifications, faqs, short_description
        FROM products 
        WHERE type = 'course' 
        AND (
          LOWER(name) LIKE LOWER(?) OR
          LOWER(slug) LIKE LOWER(?) OR
          LOWER(REPLACE(slug, '-', ' ')) LIKE LOWER(?)
        )
        LIMIT 1
      `, [`%${id}%`, `%${id}%`, `%${id.replace(/-/g, ' ')}%`]);
      
      if (flexibleResults.length > 0) {
        console.log(`Found course through flexible search: ${flexibleResults[0].name}`);
        return res.status(200).json({
          success: true,
          data: flexibleResults[0]
        });
      }
    } else {
      console.log(`Found course through exact match: ${courses[0].name}`);
      return res.status(200).json({
        success: true,
        data: courses[0]
      });
    }
    
    // If we get here, no course was found
    console.log('No matching course found');
    return res.status(404).json({
      success: false,
      message: 'Course not found'
    });
    
  } catch (error) {
    console.error('Error in public course detail endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course details',
      error: error.message
    });
  }
});

// Debug endpoint for course details
app.get('/api/debug/courses', async (req, res) => {
  try {
    const pool = await getDbPool();
    
    // Get all courses with all fields
    const [courses] = await pool.query(`
      SELECT * FROM products 
      WHERE type = 'course'
      ORDER BY id ASC
    `);
    
    // Return success response with pretty-printed JSON
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).send(JSON.stringify({
      success: true,
      count: courses.length,
      data: courses
    }, null, 2));
  } catch (error) {
    console.error('Error in debug courses endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching courses',
      error: error.message
    });
  }
});

// Add this new debug endpoint after the other debug endpoints
app.get('/api/debug/routes', (req, res) => {
  try {
    const routes = [];
    
    function print(path, layer) {
      if (layer.route) {
        layer.route.stack.forEach(print.bind(null, path));
      } else if (layer.name === 'router' && layer.handle.stack) {
        layer.handle.stack.forEach(print.bind(null, path + (path ? '' : '/') + (layer.regexp ? layer.regexp.toString().replace('/^\\/?(?=\\/|$)/i', '') : '')));
      } else if (layer.method) {
        routes.push({
          method: layer.method.toUpperCase(),
          path: path + (layer.regexp ? layer.regexp.toString().replace('/^\\/?(?=\\/|$)/i', '') : '')
        });
      }
    }
    
    app._router.stack.forEach(print.bind(null, ''));
    
    // Return all routes sorted by path
    return res.status(200).json({
      success: true,
      count: routes.length,
      data: routes.sort((a, b) => a.path.localeCompare(b.path))
    });
  } catch (error) {
    console.error('Error in debug routes endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching routes',
      error: error.toString()
    });
  }
});

// Add this after the debug routes
app.get('/api/debug/course-slugs', async (req, res) => {
  try {
    const pool = await getDbPool();
    
    // Get all course slugs, names and IDs
    const [courses] = await pool.query(`
      SELECT id, name, slug, type
      FROM products 
      WHERE type = 'course' OR 
            type IS NULL OR 
            name LIKE '%course%' OR 
            name LIKE '%class%' OR
            name LIKE '%training%'
      ORDER BY id ASC
    `);
    
    // Map results to show name, slug and id clearly
    const courseMap = courses.map(c => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      type: c.type,
      url: `/courses/${c.slug || c.id}`
    }));
    
    // Return success response with pretty-printed JSON
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).send(JSON.stringify({
      success: true,
      count: courses.length,
      data: courseMap
    }, null, 2));
  } catch (error) {
    console.error('Error in debug course slugs endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course slugs',
      error: error.message
    });
  }
});

// Debug endpoint for a specific course with detailed field info
app.get('/api/debug/courses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Debug detailed course info request for: "${id}"`);
    
    const pool = await getDbPool();
    
    // Get the course with all columns
    const [courses] = await pool.query(`
      SELECT * FROM products 
      WHERE (id = ? OR slug = ? OR name LIKE ?) AND type = 'course'
      LIMIT 1
    `, [
      isNaN(parseInt(id)) ? 0 : parseInt(id),
      id,
      `%${id}%`
    ]);
    
    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }
    
    const course = courses[0];
    
    // Format the specifications and FAQs for debugging
    let formattedSpecifications = "N/A";
    let formattedFaqs = "N/A";
    
    try {
      if (course.specifications) {
        formattedSpecifications = JSON.parse(course.specifications);
      }
    } catch (e) {
      formattedSpecifications = `Error parsing: ${course.specifications}`;
    }
    
    try {
      if (course.faqs) {
        formattedFaqs = JSON.parse(course.faqs);
      }
    } catch (e) {
      formattedFaqs = `Error parsing: ${course.faqs}`;
    }
    
    // Create a formatted report
    const formattedCourse = {
      ...course,
      specifications_raw: course.specifications,
      specifications_parsed: formattedSpecifications,
      faqs_raw: course.faqs,
      faqs_parsed: formattedFaqs
    };
    
    // Return success response with pretty-printed JSON
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).send(JSON.stringify({
      success: true,
      data: formattedCourse
    }, null, 2));
  } catch (error) {
    console.error('Error in debug course detail endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching course debug info',
      error: error.message
    });
  }
});

// Debug endpoint for API testing
app.get('/api/debug/test-enrolled', async (req, res) => {
  try {
    console.log('Debug test for enrolled courses endpoint');
    
    // Return a response with information about routes
    const enrolledRoutes = app._router.stack
      .filter(r => r.route && r.route.path)
      .filter(r => r.route.path.includes('enrolled'))
      .map(r => ({
        path: r.route.path,
        methods: Object.keys(r.route.methods).join(', '),
        regexp: r.regexp.toString()
      }));
      
    return res.status(200).json({
      success: true,
      message: 'This is a test endpoint for debugging enrolled courses routes',
      environment: process.env.NODE_ENV,
      api_url: `http://localhost:${PORT}/api`,
      enrolled_routes: enrolledRoutes,
      all_routes_count: app._router.stack.filter(r => r.route).length
    });
  } catch (error) {
    console.error('Error in debug test endpoint:', error);
    res.status(500).json({
      success: false,
      message: 'Error in debug test',
      error: error.message
    });
  }
});

if (process.env.NODE_ENV === 'development') {
  app.use('/api/test', testRoutes);
}

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', environment: process.env.NODE_ENV });
});

// API 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'API endpoint not found',
    path: req.originalUrl
  });
});

// Serve React app for all other routes (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use(errorHandler);

// Start server with improved error handling
const server = app.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  logger.info(`API available at http://localhost:${PORT}/api`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(`Port ${PORT} is already in use. Please try a different port or stop the running process.`);
    process.exit(1);
  } else {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    logger.info('HTTP server closed');
  });
}); 
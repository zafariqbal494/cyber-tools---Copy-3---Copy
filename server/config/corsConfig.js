/**
 * CORS configuration for the API
 */
import { logger } from '../utils/logger.js';

// Allowed origins for CORS
const allowedOrigins = [
  'http://localhost:8080',   // Vite default port
  'http://localhost:5173',   // Vite dev server
  'http://localhost:4173',   // Vite preview
  'http://localhost:3000',   // Alt dev port
  'http://localhost:5000',   // Same as API port
  'https://cybersanctuary.com',
  'https://www.cybersanctuary.com',
  'https://dev.cybersanctuary.com',
  'https://staging.cybersanctuary.com'
];

// CORS options for express
export const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, postman)
    if (!origin) {
      logger.debug('Allowing request with no origin');
      return callback(null, true);
    }
    
    // Check if the origin is allowed
    if (allowedOrigins.indexOf(origin) !== -1) {
      logger.debug(`Allowing request from origin: ${origin}`);
      callback(null, true);
    } else {
      // Development mode - allow any origin if in dev mode
      if (process.env.NODE_ENV === 'development') {
        logger.warn(`Allowing unknown origin in development mode: ${origin}`);
        callback(null, true);
      } else {
        // Production mode - disallow unknown origins
        logger.warn(`CORS blocked request from: ${origin}`);
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'CSRF-Token', 'x-csrf-token', 'X-Requested-With', 'X-Requested-By'],
  exposedHeaders: ['Content-Disposition'],
  credentials: true,
  maxAge: 86400, // 24 hours
  preflightContinue: false,
  optionsSuccessStatus: 204
};

export default { corsOptions }; 
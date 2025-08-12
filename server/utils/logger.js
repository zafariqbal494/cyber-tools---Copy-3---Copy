/**
 * Custom logger for the application
 */
import winston from 'winston';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Get __dirname in ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log files
const errorLogPath = path.join(logsDir, 'error.log');
const combinedLogPath = path.join(logsDir, 'combined.log');
const clientErrorLogPath = path.join(logsDir, 'client-error.log');

// Custom format for console output
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    return `${timestamp} ${level}: ${message} ${metaStr}`;
  })
);

// Custom format for file output
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.json()
);

// Define logger
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: fileFormat,
  defaultMeta: { service: 'cyber-sanctuary' },
  transports: [
    // Write all errors to error.log
    new winston.transports.File({ 
      filename: errorLogPath, 
      level: 'error',
      maxFiles: 5,
      maxsize: 5242880, // 5MB
      tailable: true
    }),
    
    // Write client errors to a separate log
    new winston.transports.File({ 
      filename: clientErrorLogPath,
      level: 'error',
      maxFiles: 5,
      maxsize: 5242880, // 5MB
      tailable: true,
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json(),
        winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp'] }),
        winston.format.printf(info => {
          const { timestamp, level, message, metadata } = info;
          // Only log to this file if it's a client error
          if (metadata.clientError) {
            return JSON.stringify({
              timestamp,
              level,
              message,
              ...metadata
            });
          }
          return null;
        })
      )
    }),
    
    // Write all logs to combined.log
    new winston.transports.File({ 
      filename: combinedLogPath,
      maxFiles: 5,
      maxsize: 5242880, // 5MB
      tailable: true
    }),
  ],
});

// Add console output in development environment
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat,
    level: process.env.LOG_LEVEL || 'debug',
  }));
}

// Add simple console logger for non-Winston environments
export const simpleLogger = {
  debug: (message, ...args) => console.debug(`[DEBUG] ${message}`, ...args),
  info: (message, ...args) => console.info(`[INFO] ${message}`, ...args),
  warn: (message, ...args) => console.warn(`[WARN] ${message}`, ...args),
  error: (message, ...args) => console.error(`[ERROR] ${message}`, ...args),
};

// Capture unhandled exceptions and rejections
logger.exceptions.handle(
  new winston.transports.File({ 
    filename: path.join(logsDir, 'exceptions.log'),
    maxFiles: 5,
    maxsize: 5242880 // 5MB
  })
);

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', { 
    promise: promise.toString(), 
    reason: reason instanceof Error ? { message: reason.message, stack: reason.stack } : reason 
  });
});

export default logger; 
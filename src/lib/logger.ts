import { api } from '@/lib/api';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogMessage {
  message: string;
  data?: Record<string, any>;
  timestamp: string;
  level: LogLevel;
}

/**
 * Frontend logger utility for capturing and handling errors in production
 * In a real-world application, this would send logs to a backend service
 */
class Logger {
  private isProduction = import.meta.env.MODE === 'production';
  private logHistory: LogMessage[] = [];
  private maxLogSize = 100; // Maximum number of logs to keep in memory

  /**
   * Log information message
   */
  public info(message: string, data?: Record<string, any>): void {
    this.logWithLevel('info', message, data);
  }

  /**
   * Log warning message
   */
  public warn(message: string, data?: Record<string, any>): void {
    this.logWithLevel('warn', message, data);
  }

  /**
   * Log error message
   */
  public error(message: string, data?: Record<string, any>): void {
    this.logWithLevel('error', message, data);
  }

  /**
   * Log debug message (only in development)
   */
  public debug(message: string, data?: Record<string, any>): void {
    if (!this.isProduction) {
      this.logWithLevel('debug', message, data);
    }
  }

  /**
   * Get logs for debugging purposes
   */
  public getLogs(): LogMessage[] {
    return [...this.logHistory];
  }

  /**
   * Clear log history
   */
  public clearLogs(): void {
    this.logHistory = [];
  }

  /**
   * Internal method to handle logging with different levels
   */
  private logWithLevel(level: LogLevel, message: string, data?: Record<string, any>): void {
    const logMessage: LogMessage = {
      message,
      data,
      timestamp: new Date().toISOString(),
      level,
    };

    // Add to history
    this.logHistory.push(logMessage);
    
    // Keep log size manageable
    if (this.logHistory.length > this.maxLogSize) {
      this.logHistory.shift();
    }

    // Console logging based on environment
    if (!this.isProduction) {
      const consoleMethod = level === 'info' 
        ? console.info 
        : level === 'warn' 
          ? console.warn 
          : level === 'error' 
            ? console.error 
            : console.debug;
      
      consoleMethod(`[${level.toUpperCase()}] ${message}`, data || '');
    } else if (level === 'error') {
      // In production, we might want to send errors to a logging service
      // This is where you would integrate with a service like Sentry, LogRocket, etc.
      console.error(`[${level.toUpperCase()}] ${message}`, data || '');
      
      // Example of sending to a theoretical logging endpoint
      // this.sendToLoggingService(logMessage);
    }
  }

  /**
   * Send logs to a backend service (placeholder implementation)
   */
  private sendToLoggingService(logMessage: LogMessage): void {
    // Implementation would depend on your logging service
    // For example, sending to a backend API endpoint
    // or using a service like Sentry
    
    // Example:
    // fetch('/api/logs', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(logMessage),
    // }).catch(err => console.error('Failed to send log:', err));
  }
}

// Export a singleton instance
export const logger = new Logger();

/**
 * Log an error to both the console and the server
 * @param error The error object
 * @param componentName The component where the error occurred
 * @param additionalInfo Additional context information
 */
export const logError = (
  error: Error | unknown, 
  componentName: string, 
  additionalInfo: Record<string, any> = {}
) => {
  // Always log to console for development
  console.error(`Error in ${componentName}:`, error);
  
  // Prepare error data for logging
  const errorObj = error instanceof Error ? error : new Error(String(error));
  
  // Send to server
  api.post('/api/logs/client-error', {
    message: errorObj.message,
    stack: errorObj.stack,
    componentName,
    additionalInfo,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
    url: window.location.href
  }).catch(e => {
    // Silent failure, but at least log that logging failed
    console.error('Failed to send error to logging service:', e);
  });
};

/**
 * Custom hook to wrap component renders in error boundaries
 * @param componentName Name of the component for logging
 */
export const withErrorLogging = (func: Function, componentName: string) => {
  return (...args: any[]) => {
    try {
      return func(...args);
    } catch (error) {
      logError(error, componentName, { args });
      // Return fallback UI if needed
      return null;
    }
  };
}; 
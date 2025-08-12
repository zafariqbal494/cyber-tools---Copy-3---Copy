/**
 * Custom error classes for the application
 */

export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request') {
    super(message, 400);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource already exists') {
    super(message, 409);
  }
}

export class DatabaseError extends AppError {
  constructor(message = 'Database error') {
    super(message, 500);
  }
}

export class ValidationError extends BadRequestError {
  constructor(message = 'Validation failed', errors = []) {
    super(message);
    this.errors = errors;
  }
}

// Webhook error
export class WebhookError extends AppError {
  constructor(message = 'Webhook operation failed', details = {}) {
    super(message, 500, 'WEBHOOK_ERROR');
    this.details = details;
  }
} 
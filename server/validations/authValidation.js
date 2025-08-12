/**
 * Authentication validation schemas
 */
import { z } from 'zod';
import { loginSchema, registerSchema } from './schemas.js';

/**
 * Validation schema for user login
 * Uses the base loginSchema from schemas.js
 */
export const validateLogin = loginSchema;

/**
 * Validation schema for user registration
 * Uses the base registerSchema from schemas.js
 */
export const validateRegister = registerSchema;

// Additional validation schemas for auth-related functionality
export const validatePasswordReset = z.object({
  email: z.string().email('Invalid email format')
});

export const validatePasswordUpdate = z.object({
  token: z.string().min(20, 'Invalid password reset token'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  passwordConfirm: z.string().min(6, 'Password confirmation must be at least 6 characters')
}).refine(data => data.password === data.passwordConfirm, {
  message: 'Passwords do not match',
  path: ['passwordConfirm']
});

export default {
  validateLogin,
  validateRegister,
  validatePasswordReset,
  validatePasswordUpdate
}; 
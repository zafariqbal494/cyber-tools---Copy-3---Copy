import { z } from 'zod';

// Payment submission schema
export const paymentSchema = z.object({
  email: z.string().email('Invalid email format'),
  username: z.string().min(2, 'Username must be at least 2 characters'),
  productId: z.coerce.number().int().positive('Product ID must be a positive integer'),
  amount: z.coerce.number().positive('Amount must be a positive number').multipleOf(0.01, 'Amount must have at most 2 decimal places')
});

// Webhook schema
export const webhookSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  url: z.string().url('Must be a valid URL'),
  events: z.array(z.string()).nonempty('At least one event is required'),
  isActive: z.boolean().optional().default(true)
});

// Product schema
export const productSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters'),
  description: z.string().optional(),
  price: z.coerce.number().positive('Price must be a positive number'),
  type: z.enum(['tool', 'course'], 'Type must be either "tool" or "course"'),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  imageUrl: z.string().optional()
});

// Auth schemas
export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

export const registerSchema = loginSchema.extend({
  passwordConfirm: z.string().min(6, 'Password confirmation must be at least 6 characters')
}).refine(data => data.password === data.passwordConfirm, {
  message: 'Passwords do not match',
  path: ['passwordConfirm']
});

// Payment status update schema
export const paymentStatusSchema = z.object({
  status: z.enum(['approved', 'rejected'], 'Status must be either "approved" or "rejected"')
});

// Webhook test schema
export const webhookTestSchema = z.object({
  event: z.string().optional()
}); 
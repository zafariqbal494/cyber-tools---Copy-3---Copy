import express from 'express';
import { 
  getWebhooks, 
  getWebhookById, 
  createWebhook, 
  updateWebhook, 
  deleteWebhook, 
  getWebhookEvents,
  testWebhook 
} from '../controllers/webhookController.js';
import { protect, admin } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { webhookSchema, webhookTestSchema } from '../validations/schemas.js';
import { webhookLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// All webhook routes require admin access
router.use(protect, admin);

// Apply rate limiting to webhook routes
router.use(webhookLimiter);

// CRUD routes
router.get('/', getWebhooks);
router.get('/:id', getWebhookById);
router.post('/', validateBody(webhookSchema), createWebhook);
router.put('/:id', validateBody(webhookSchema), updateWebhook);
router.delete('/:id', deleteWebhook);

// Additional routes
router.get('/:id/events', getWebhookEvents);
router.post('/:id/test', validateBody(webhookTestSchema), testWebhook);

export default router; 
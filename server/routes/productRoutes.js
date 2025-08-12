import express from 'express';
import { 
  getProducts, 
  getProductById, 
  getProductBySlug, 
  createProduct, 
  updateProduct, 
  deleteProduct,
  getRecommendationsForProduct,
  getRecommendationsForUser,
  updateRelationships
} from '../controllers/productController.js';
import { protect, admin } from '../middleware/auth.js';
import { cacheMiddleware } from '../middleware/cache.js';

const router = express.Router();

// Cache product routes - these rarely change and are frequently accessed
router.get('/', cacheMiddleware(600), getProducts); // Cache for 10 minutes
router.get('/:id', cacheMiddleware(600), getProductById);
router.get('/slug/:slug', cacheMiddleware(600), getProductBySlug);
router.get('/:id/recommendations', getRecommendationsForProduct);

// Private routes (requires login)
router.get('/recommendations/user', protect, getRecommendationsForUser);

// Admin routes
router.post('/', protect, admin, createProduct);
router.put('/:id', protect, admin, updateProduct);
router.delete('/:id', protect, admin, deleteProduct);
router.post('/relationships/update', protect, admin, updateRelationships);

export default router; 
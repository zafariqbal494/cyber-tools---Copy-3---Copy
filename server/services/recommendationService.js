import { Matrix } from 'ml-matrix';
import pool from '../config/db.js';

/**
 * Update product relationships based on purchase history
 * This calculates the strength of relationships between products
 * based on how frequently they are purchased together
 */
export const updateProductRelationships = async () => {
  try {
    // Get all products
    const [products] = await pool.execute('SELECT id FROM products');
    const productIds = products.map(p => p.id);
    
    // Get purchase history grouped by user
    const [purchaseData] = await pool.execute(`
      SELECT user_email, GROUP_CONCAT(product_id) as product_ids
      FROM purchase_history
      GROUP BY user_email
    `);
    
    // Initialize co-occurrence matrix
    const coOccurrenceMatrix = Array(productIds.length).fill().map(() => 
      Array(productIds.length).fill(0)
    );
    
    // Build co-occurrence matrix
    for (const purchase of purchaseData) {
      const userProducts = purchase.product_ids.split(',').map(Number);
      
      // For each pair of products the user has purchased
      for (let i = 0; i < userProducts.length; i++) {
        for (let j = 0; j < userProducts.length; j++) {
          if (i !== j) {
            const productIndex1 = productIds.indexOf(userProducts[i]);
            const productIndex2 = productIds.indexOf(userProducts[j]);
            
            if (productIndex1 !== -1 && productIndex2 !== -1) {
              coOccurrenceMatrix[productIndex1][productIndex2] += 1;
            }
          }
        }
      }
    }
    
    // Convert to Matrix for calculations
    const matrix = new Matrix(coOccurrenceMatrix);
    
    // Calculate relationship strengths and update database
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      // Clear existing relationships
      await connection.execute('DELETE FROM product_relations');
      
      // Insert new relationships
      for (let i = 0; i < productIds.length; i++) {
        for (let j = 0; j < productIds.length; j++) {
          if (i !== j && matrix.get(i, j) > 0) {
            // Calculate normalized strength (0-1 range)
            const maxCooccurrence = Math.max(...matrix.getRow(i));
            const strength = matrix.get(i, j) / maxCooccurrence;
            
            // Only store relationships with significant strength
            if (strength > 0.1) {
              await connection.execute(
                'INSERT INTO product_relations (product_id, related_product_id, strength) VALUES (?, ?, ?)',
                [productIds[i], productIds[j], strength]
              );
            }
          }
        }
      }
      
      await connection.commit();
      console.log('Product relationships updated successfully');
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Update product relationships error:', error);
    return false;
  }
};

/**
 * Get recommended products for a specific product
 * @param {number} productId - The product ID to get recommendations for
 * @param {number} limit - Maximum number of recommendations to return
 */
export const getProductRecommendations = async (productId, limit = 5) => {
  try {
    // Get related products ordered by relationship strength
    const [recommendations] = await pool.execute(`
      SELECT p.*, pr.strength
      FROM product_relations pr
      JOIN products p ON pr.related_product_id = p.id
      WHERE pr.product_id = ?
      ORDER BY pr.strength DESC
      LIMIT ?
    `, [productId, limit]);
    
    return recommendations;
  } catch (error) {
    console.error('Get product recommendations error:', error);
    return [];
  }
};

/**
 * Get personalized recommendations for a user based on purchase history
 * @param {string} userEmail - The user's email
 * @param {number} limit - Maximum number of recommendations to return
 */
export const getUserRecommendations = async (userEmail, limit = 5) => {
  try {
    // Get user's purchase history
    const [userPurchases] = await pool.execute(`
      SELECT product_id
      FROM purchase_history
      WHERE user_email = ?
    `, [userEmail]);
    
    if (userPurchases.length === 0) {
      // If user has no purchase history, return popular products
      return getPopularProducts(limit);
    }
    
    const userProductIds = userPurchases.map(p => p.product_id);
    
    // Get recommendations based on user's purchase history
    const [recommendations] = await pool.execute(`
      SELECT p.*, SUM(pr.strength) as total_strength
      FROM product_relations pr
      JOIN products p ON pr.related_product_id = p.id
      WHERE pr.product_id IN (${userProductIds.join(',')})
      AND pr.related_product_id NOT IN (${userProductIds.join(',')})
      GROUP BY p.id
      ORDER BY total_strength DESC
      LIMIT ?
    `, [limit]);
    
    return recommendations;
  } catch (error) {
    console.error('Get user recommendations error:', error);
    return [];
  }
};

/**
 * Get popular products based on purchase count
 * @param {number} limit - Maximum number of products to return
 */
export const getPopularProducts = async (limit = 5) => {
  try {
    const [products] = await pool.execute(`
      SELECT *
      FROM products
      ORDER BY purchases DESC
      LIMIT ?
    `, [limit]);
    
    return products;
  } catch (error) {
    console.error('Get popular products error:', error);
    return [];
  }
}; 
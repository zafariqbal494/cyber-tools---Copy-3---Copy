import pool from '../config/db.js';
import { 
  getProductRecommendations, 
  getUserRecommendations, 
  updateProductRelationships
} from '../services/recommendationService.js';

// @desc    Get all products
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res) => {
  try {
    const { type } = req.query;
    
    let query = 'SELECT * FROM products';
    const queryParams = [];
    
    if (type) {
      query += ' WHERE type = ?';
      queryParams.push(type);
    }
    
    query += ' ORDER BY name ASC';
    
    const [products] = await pool.execute(query, queryParams);
    
    return res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    console.error('Get products error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get a single product
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [products] = await pool.execute(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );
    
    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    return res.status(200).json({
      success: true,
      data: products[0]
    });
  } catch (error) {
    console.error('Get product by ID error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get a single product by slug
// @route   GET /api/products/slug/:slug
// @access  Public
export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    
    const [products] = await pool.execute(
      'SELECT * FROM products WHERE slug = ?',
      [slug]
    );
    
    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    return res.status(200).json({
      success: true,
      data: products[0]
    });
  } catch (error) {
    console.error('Get product by slug error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Create a new product
// @route   POST /api/products
// @access  Admin
export const createProduct = async (req, res) => {
  try {
    const { name, description, price, type, slug, imageUrl } = req.body;
    
    // Validate required fields
    if (!name || !price || !type || !slug) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, price, type, and slug'
      });
    }
    
    // Check if slug already exists
    const [existingProducts] = await pool.execute(
      'SELECT * FROM products WHERE slug = ?',
      [slug]
    );
    
    if (existingProducts.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Product with this slug already exists'
      });
    }
    
    // Insert product
    const [result] = await pool.execute(
      'INSERT INTO products (name, description, price, type, slug, image_url) VALUES (?, ?, ?, ?, ?, ?)',
      [name, description || null, price, type, slug, imageUrl || null]
    );
    
    if (result.affectedRows > 0) {
      const [insertedProduct] = await pool.execute(
        'SELECT * FROM products WHERE id = ?',
        [result.insertId]
      );
      
      return res.status(201).json({
        success: true,
        data: insertedProduct[0]
      });
    } else {
      throw new Error('Failed to create product');
    }
  } catch (error) {
    console.error('Create product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Admin
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, type, slug, imageUrl } = req.body;
    
    // Get current product
    const [products] = await pool.execute(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );
    
    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const product = products[0];
    
    // Check if new slug exists (if changed)
    if (slug && slug !== product.slug) {
      const [existingProducts] = await pool.execute(
        'SELECT * FROM products WHERE slug = ? AND id != ?',
        [slug, id]
      );
      
      if (existingProducts.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Product with this slug already exists'
        });
      }
    }
    
    // Update product
    const [result] = await pool.execute(
      `UPDATE products SET 
         name = ?, 
         description = ?, 
         price = ?, 
         type = ?, 
         slug = ?, 
         image_url = ? 
       WHERE id = ?`,
      [
        name || product.name,
        description !== undefined ? description : product.description,
        price || product.price,
        type || product.type,
        slug || product.slug,
        imageUrl !== undefined ? imageUrl : product.image_url,
        id
      ]
    );
    
    if (result.affectedRows > 0) {
      const [updatedProduct] = await pool.execute(
        'SELECT * FROM products WHERE id = ?',
        [id]
      );
      
      return res.status(200).json({
        success: true,
        data: updatedProduct[0]
      });
    } else {
      throw new Error('Failed to update product');
    }
  } catch (error) {
    console.error('Update product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Admin
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if product exists
    const [products] = await pool.execute(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );
    
    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    // Delete product
    const [result] = await pool.execute(
      'DELETE FROM products WHERE id = ?',
      [id]
    );
    
    if (result.affectedRows > 0) {
      return res.status(200).json({
        success: true,
        message: 'Product deleted successfully'
      });
    } else {
      throw new Error('Failed to delete product');
    }
  } catch (error) {
    console.error('Delete product error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get recommended products for a specific product
// @route   GET /api/products/:id/recommendations
// @access  Public
export const getRecommendationsForProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 5 } = req.query;
    
    // Check if product exists
    const [products] = await pool.execute(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );
    
    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }
    
    const recommendations = await getProductRecommendations(id, Number(limit));
    
    return res.status(200).json({
      success: true,
      count: recommendations.length,
      data: recommendations
    });
  } catch (error) {
    console.error('Get product recommendations error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get personalized recommendations for a user
// @route   GET /api/products/recommendations/user
// @access  Private
export const getRecommendationsForUser = async (req, res) => {
  try {
    const userEmail = req.user.email;
    const { limit = 5 } = req.query;
    
    const recommendations = await getUserRecommendations(userEmail, Number(limit));
    
    return res.status(200).json({
      success: true,
      count: recommendations.length,
      data: recommendations
    });
  } catch (error) {
    console.error('Get user recommendations error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update product relationships (for admin use)
// @route   POST /api/products/relationships/update
// @access  Admin
export const updateRelationships = async (req, res) => {
  try {
    const success = await updateProductRelationships();
    
    if (success) {
      return res.status(200).json({
        success: true,
        message: 'Product relationships updated successfully'
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to update product relationships'
      });
    }
  } catch (error) {
    console.error('Update product relationships error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
}; 
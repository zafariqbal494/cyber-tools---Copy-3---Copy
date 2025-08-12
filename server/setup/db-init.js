import { query } from '../config/db.js';
import bcrypt from 'bcryptjs';

/**
 * Initialize database with required tables and test data
 */
const initializeDatabase = async () => {
  console.log('Starting database initialization...');
  
  try {
    // Create users table if not exists
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('user', 'admin') DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_role (role)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Users table created or already exists');
    
    // Create products table if not exists
    await query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type ENUM('tool', 'course') NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        features JSON,
        image_url VARCHAR(255) DEFAULT 'default-product.png',
        download_url VARCHAR(255) DEFAULT NULL,
        is_featured BOOLEAN DEFAULT FALSE,
        is_available BOOLEAN DEFAULT TRUE,
        purchases INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_featured (is_featured),
        INDEX idx_available (is_available)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Products table created or already exists');
    
    // Create payments table if not exists
    await query(`
      CREATE TABLE IF NOT EXISTS payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_email VARCHAR(255) NOT NULL,
        product_id INT NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        screenshot_url VARCHAR(255) NOT NULL,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_email (user_email),
        INDEX idx_product_id (product_id),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('Payments table created or already exists');
    
    // Create user_product_access table if not exists
    await query(`
      CREATE TABLE IF NOT EXISTS user_product_access (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_email VARCHAR(255) NOT NULL,
        product_id INT NOT NULL,
        granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP NULL,
        UNIQUE KEY unique_user_product (user_email, product_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('User product access table created or already exists');
    
    // Check if we need to seed test data
    const [products] = await query('SELECT COUNT(*) as count FROM products');
    
    if (products[0].count === 0) {
      console.log('No products found, seeding test data...');
      
      // Insert test product data
      await query(`
        INSERT INTO products (name, description, type, price, features) VALUES
        ('Network Scanner Pro', 'Advanced network scanning tool', 'tool', 49.99, '["Port scanning", "Vulnerability detection", "Network mapping"]'),
        ('Crypto Fortress', 'Secure your data with advanced encryption', 'tool', 59.99, '["File encryption", "Password management", "Secure messaging"]'),
        ('Ethical Hacking 101', 'Learn the basics of ethical hacking', 'course', 99.99, '["Video tutorials", "Hands-on labs", "Certification"]');
      `);
      console.log('Added test products');
      
      // Insert test admin user
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await query(`
        INSERT INTO users (email, password, role) VALUES
        ('admin@cybersanctuary.com', ?, 'admin');
      `, [hashedPassword]);
      console.log('Added test admin user');
    }
    
    console.log('Database initialization completed successfully');
    return true;
  } catch (error) {
    console.error('Database initialization failed:', error);
    return false;
  }
};

// Run the initialization
initializeDatabase().then(success => {
  if (success) {
    console.log('✅ Database is ready');
  } else {
    console.error('❌ Database setup failed');
  }
  process.exit(0);
}); 
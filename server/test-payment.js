/**
 * Payment submission test script
 */
import { getDbPool } from './config/db-helper.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testPaymentSubmission() {
  try {
    console.log('Starting payment submission test...');
    
    // Get database connection
    const pool = await getDbPool();
    
    // Create payments table if not exists
    await pool.query(`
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
    
    // Get a valid product ID from the database
    const [products] = await pool.query('SELECT id, name, price FROM products LIMIT 1');
    
    if (products.length === 0) {
      throw new Error('No products found in database. Please run database-init.js first.');
    }
    
    const productId = products[0].id;
    const price = products[0].price;
    
    console.log(`Found product: ID=${productId}, Name=${products[0].name}, Price=${price}`);
    
    // Create placeholder image in uploads directory
    const uploadsDir = path.join(__dirname, 'uploads');
    const paymentsDir = path.join(uploadsDir, 'payments');
    
    // Ensure uploads directory exists
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // Ensure payments directory exists
    if (!fs.existsSync(paymentsDir)) {
      fs.mkdirSync(paymentsDir, { recursive: true });
    }
    
    // Create or use placeholder image
    const placeholderImage = path.join(paymentsDir, 'placeholder-screenshot.png');
    
    if (!fs.existsSync(placeholderImage)) {
      // Create a simple 1x1 pixel transparent PNG
      const transparentPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
      fs.writeFileSync(placeholderImage, transparentPng);
      console.log(`Created placeholder image at ${placeholderImage}`);
    } else {
      console.log(`Using existing placeholder image at ${placeholderImage}`);
    }
    
    // Submit a test payment
    const testPayment = {
      user_email: 'test@example.com',
      product_id: productId,
      amount: price,
      screenshot_url: 'placeholder-screenshot.png'
    };
    
    const [result] = await pool.query(
      'INSERT INTO payments (user_email, product_id, amount, screenshot_url) VALUES (?, ?, ?, ?)',
      [testPayment.user_email, testPayment.product_id, testPayment.amount, testPayment.screenshot_url]
    );
    
    console.log(`Test payment inserted successfully with ID ${result.insertId}`);
    
    // Verify payment was inserted
    const [payments] = await pool.query(
      'SELECT * FROM payments WHERE id = ?',
      [result.insertId]
    );
    
    if (payments.length > 0) {
      console.log('✅ Payment verification successful');
      console.log('Payment details:', payments[0]);
    } else {
      console.log('❌ Payment verification failed - payment not found');
    }
    
    // Clean up test data
    await pool.query('DELETE FROM payments WHERE id = ?', [result.insertId]);
    console.log(`Test payment with ID ${result.insertId} cleaned up`);
    
    console.log('✅ Payment submission test completed successfully');
    return true;
  } catch (error) {
    console.error('❌ Payment submission test failed:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    return false;
  }
}

// Run if this file is executed directly
if (process.argv[1].endsWith('test-payment.js')) {
  testPaymentSubmission().then(success => {
    process.exit(success ? 0 : 1);
  });
}

export default testPaymentSubmission; 
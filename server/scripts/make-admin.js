// Simple script to make a user an admin
// Usage: node server/scripts/make-admin.js user@example.com

import { getDbPool } from '../config/db-helper.js';
import dotenv from 'dotenv';

dotenv.config();

async function makeAdmin(email) {
  try {
    console.log(`Attempting to grant admin rights to: ${email}`);
    
    // Get database connection
    const pool = await getDbPool();
    
    // First check if the user exists
    const [users] = await pool.query(
      'SELECT id, email, role FROM users WHERE email = ?',
      [email]
    );
    
    if (users.length === 0) {
      console.error(`User not found: ${email}`);
      process.exit(1);
    }
    
    const user = users[0];
    
    if (user.role === 'admin') {
      console.log(`User ${email} is already an admin.`);
      process.exit(0);
    }
    
    // Update the user's role to admin
    await pool.query(
      'UPDATE users SET role = ? WHERE email = ?',
      ['admin', email]
    );
    
    console.log(`Successfully granted admin rights to ${email}`);
    process.exit(0);
  } catch (error) {
    console.error('Error granting admin rights:', error);
    process.exit(1);
  }
}

// Get email from command line argument
const email = process.argv[2];

if (!email) {
  console.error('Please provide an email address. Usage: node server/scripts/make-admin.js user@example.com');
  process.exit(1);
}

makeAdmin(email); 
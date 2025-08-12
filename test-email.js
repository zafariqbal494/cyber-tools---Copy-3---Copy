/**
 * Email testing script - Verifies that the email configuration is working
 * Run with: node test-email.js
 */
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define email configuration directly from the .env file
let EMAIL_HOST = 'mail.skillsguru.pk';
let EMAIL_PORT = 465;
let EMAIL_SECURE = true;
let EMAIL_USER = 'cybersanctuary@skillsguru.pk';
let EMAIL_PASS = ''; // Will be loaded from .env file
let ADMIN_EMAIL = 'laskani0786@gmail.com'; // Changed recipient email

// Try to load from env file if it exists
try {
  // Path to the .env file in root directory
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    // Parse the .env file content
    const envLines = envContent.split('\n');
    for (const line of envLines) {
      const [key, value] = line.split('=');
      if (key && value) {
        process.env[key.trim()] = value.trim();
      }
    }
    
    EMAIL_HOST = process.env.EMAIL_HOST || EMAIL_HOST;
    EMAIL_PORT = parseInt(process.env.EMAIL_PORT || EMAIL_PORT);
    EMAIL_SECURE = process.env.EMAIL_SECURE === 'true';
    EMAIL_USER = process.env.EMAIL_USER || EMAIL_USER;
    EMAIL_PASS = process.env.EMAIL_PASS || EMAIL_PASS;
    // Keep the new recipient email instead of loading from env
  } else {
    console.log('Warning: .env file not found, using default values');
  }
} catch (err) {
  console.error('Error loading .env file:', err);
}

// Log current configuration (without showing full password)
console.log('Current Email Configuration:');
console.log('- EMAIL_HOST:', EMAIL_HOST);
console.log('- EMAIL_PORT:', EMAIL_PORT);
console.log('- EMAIL_SECURE:', EMAIL_SECURE);
console.log('- EMAIL_USER:', EMAIL_USER);
console.log('- EMAIL_PASS:', EMAIL_PASS ? '[SET]' : '[NOT SET]');
console.log('- RECIPIENT EMAIL:', ADMIN_EMAIL);

// Create email transporter
const transporter = nodemailer.createTransport({
  host: EMAIL_HOST,
  port: EMAIL_PORT,
  secure: EMAIL_SECURE, // true for 465, false for other ports
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS
  },
  debug: true // Enable debug logs
});

// Verify connection configuration
async function verifyConnection() {
  try {
    console.log('\nVerifying connection to mail server...');
    await transporter.verify();
    console.log('✓ Server connection successful');
    return true;
  } catch (error) {
    console.error('✗ Server connection failed:', error.message);
    return false;
  }
}

// Send a test email
async function sendTestEmail() {
  try {
    console.log('\nSending test email...');
    
    const info = await transporter.sendMail({
      from: EMAIL_USER,
      to: ADMIN_EMAIL,
      subject: 'Test Email from Cyber Sanctuary',
      html: `
        <h2>Email Testing Successful</h2>
        <p>This is a test email to verify that your email configuration is working correctly.</p>
        <p>If you received this email, it means your email system is properly configured!</p>
        <p>Time sent: ${new Date().toLocaleString()}</p>
      `
    });
    
    console.log('✓ Test email sent successfully!');
    console.log('- Message ID:', info.messageId);
    
    return true;
  } catch (error) {
    console.error('✗ Failed to send test email:', error.message);
    console.error(error);
    return false;
  }
}

// Run the tests
async function runTests() {
  const isConnected = await verifyConnection();
  
  if (isConnected) {
    await sendTestEmail();
  }
}

runTests(); 
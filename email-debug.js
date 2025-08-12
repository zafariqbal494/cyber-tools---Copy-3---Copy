/**
 * Advanced email debugging script
 * This will test various SMTP configurations to identify the issue
 */
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

// Email settings to test
const configs = [
  {
    name: "Configuration 1: SSL on port 465",
    settings: {
      host: 'mail.skillsguru.pk',
      port: 465,
      secure: true,
      auth: {
        user: 'cybersanctuary@skillsguru.pk',
        pass: process.env.EMAIL_PASS || 'Gmail1436???'
      },
      tls: {
        rejectUnauthorized: false
      },
      debug: true
    }
  },
  {
    name: "Configuration 2: TLS on port 587",
    settings: {
      host: 'mail.skillsguru.pk',
      port: 587,
      secure: false,
      auth: {
        user: 'cybersanctuary@skillsguru.pk',
        pass: process.env.EMAIL_PASS || 'Gmail1436???'
      },
      tls: {
        rejectUnauthorized: false
      },
      debug: true
    }
  },
  {
    name: "Configuration 3: SMTP on port 25",
    settings: {
      host: 'mail.skillsguru.pk',
      port: 25,
      secure: false,
      auth: {
        user: 'cybersanctuary@skillsguru.pk',
        pass: process.env.EMAIL_PASS || 'Gmail1436???'
      },
      tls: {
        rejectUnauthorized: false
      },
      debug: true
    }
  }
];

// The test recipient
const testRecipient = 'laskani0786@gmail.com';

// Test each configuration
async function testConfigurations() {
  console.log('=====================================================');
  console.log('SMTP Configuration Test Starting');
  console.log('=====================================================');
  console.log(`Email password length: ${(process.env.EMAIL_PASS || 'Gmail1436???').length} characters`);
  
  for (const config of configs) {
    console.log('\n-----------------------------------------------------');
    console.log(`Testing ${config.name}`);
    console.log('-----------------------------------------------------');
    
    try {
      // Create transporter
      const transporter = nodemailer.createTransport(config.settings);
      
      // Test connection
      console.log('Verifying connection...');
      const connected = await testConnection(transporter);
      
      if (connected) {
        // Send test email
        console.log('Connection successful! Attempting to send email...');
        await sendTestEmail(transporter, testRecipient);
      }
    } catch (err) {
      console.error('Test failed with error:', err.message);
    }
  }
  
  console.log('\n=====================================================');
  console.log('SMTP Configuration Test Complete');
  console.log('=====================================================');
}

// Test connection to mail server
async function testConnection(transporter) {
  try {
    await transporter.verify();
    console.log('✓ Connection verified successfully');
    return true;
  } catch (error) {
    console.error('✗ Connection failed:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
    if (error.command) {
      console.error('Failed command:', error.command);
    }
    return false;
  }
}

// Send test email
async function sendTestEmail(transporter, recipient) {
  try {
    const info = await transporter.sendMail({
      from: {
        name: 'Cyber Sanctuary Test',
        address: 'cybersanctuary@skillsguru.pk'
      },
      to: recipient,
      subject: 'SMTP Test Email',
      text: 'If you receive this email, the SMTP configuration is working correctly.',
      html: `
        <h2>SMTP Test Email</h2>
        <p>If you receive this email, the SMTP configuration is working correctly.</p>
        <p>Time sent: ${new Date().toLocaleString()}</p>
      `
    });
    
    console.log('✓ Email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    return true;
  } catch (error) {
    console.error('✗ Failed to send email:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
    if (error.command) {
      console.error('Failed command:', error.command);
    }
    return false;
  }
}

// Check if port 465 is accessible
async function checkPortConnectivity() {
  console.log('\n-----------------------------------------------------');
  console.log('Testing network connectivity to mail server');
  console.log('-----------------------------------------------------');
  
  const net = await import('net');
  const portsToCheck = [465, 587, 25];
  
  for (const port of portsToCheck) {
    const client = new net.Socket();
    const timeout = 5000; // 5 seconds timeout
    
    console.log(`Testing connection to mail.skillsguru.pk:${port}...`);
    
    let connectTimeout = setTimeout(() => {
      client.destroy();
      console.log(`❌ Connection to port ${port} timed out`);
    }, timeout);
    
    client.connect(port, 'mail.skillsguru.pk', () => {
      clearTimeout(connectTimeout);
      console.log(`✅ Successfully connected to port ${port}`);
      client.destroy();
    });
    
    client.on('error', (error) => {
      clearTimeout(connectTimeout);
      console.log(`❌ Cannot connect to port ${port}: ${error.message}`);
    });
    
    // Wait for a moment between tests
    await new Promise(resolve => setTimeout(resolve, 6000));
  }
}

// Run tests
async function runTests() {
  try {
    await checkPortConnectivity();
    await testConfigurations();
  } catch (error) {
    console.error('Error running tests:', error);
  }
}

runTests(); 
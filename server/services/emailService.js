import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Define multiple SMTP configurations to try in order
const smtpConfigurations = [
  {
    name: "SSL on port 465",
    settings: {
      host: process.env.EMAIL_HOST || 'mail.skillsguru.pk',
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER || 'cybersanctuary@skillsguru.pk',
        pass: process.env.EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    }
  },
  {
    name: "TLS on port 587",
    settings: {
      host: process.env.EMAIL_HOST || 'mail.skillsguru.pk',
      port: 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER || 'cybersanctuary@skillsguru.pk',
        pass: process.env.EMAIL_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    }
  }
];

// Create the primary transporter with the first configuration
let transporter = nodemailer.createTransport(smtpConfigurations[0].settings);
let currentConfig = 0;

// Log email configuration on startup (hide password)
console.log('Email Service Configuration:');
console.log('- EMAIL_HOST:', process.env.EMAIL_HOST || 'mail.skillsguru.pk');
console.log('- EMAIL_PORT:', smtpConfigurations[currentConfig].settings.port);
console.log('- EMAIL_USER:', process.env.EMAIL_USER || 'cybersanctuary@skillsguru.pk');
console.log('- EMAIL_PASS:', process.env.EMAIL_PASS ? 'set' : 'not set');
console.log('- ADMIN_EMAIL:', process.env.ADMIN_EMAIL || 'cybersanctuary@skillsguru.pk');

// Verify transporter connection on startup and switch to alternative if needed
async function verifyTransporter() {
  try {
    console.log(`Trying email configuration: ${smtpConfigurations[currentConfig].name}`);
    await transporter.verify();
    console.log('Email server connection verified and ready to send');
    return true;
  } catch (error) {
    console.error(`Email transporter verification failed for ${smtpConfigurations[currentConfig].name}:`, error.message);
    
    // Try the next configuration if available
    if (currentConfig < smtpConfigurations.length - 1) {
      currentConfig++;
      console.log(`Switching to alternative email configuration: ${smtpConfigurations[currentConfig].name}`);
      transporter = nodemailer.createTransport(smtpConfigurations[currentConfig].settings);
      return await verifyTransporter();
    }
    
    console.error('All email configurations failed');
    return false;
  }
}

// Initialize the transport
verifyTransporter().catch(err => {
  console.error('Failed to initialize email transport:', err);
});

/**
 * Send an email with retry logic
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - Email content (HTML)
 * @returns {Promise} Nodemailer send result
 */
export const sendEmail = async (to, subject, html) => {
  try {
    console.log(`Attempting to send email to: ${to}, Subject: ${subject}`);
    
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error('Email configuration missing: EMAIL_USER or EMAIL_PASS not set in .env');
      throw new Error('Email configuration incomplete');
    }
    
    const mailOptions = {
      from: {
        name: 'Cyber Sanctuary',
        address: process.env.EMAIL_USER
      },
      to,
      subject,
      html,
      // Add alternative text content
      text: html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
      // Set higher priority
      priority: 'high',
      // Add headers to prevent being marked as spam
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'High'
      }
    };
    
    // Attempt to send the email
    let info;
    try {
      info = await transporter.sendMail(mailOptions);
    } catch (error) {
      // If the first attempt fails, try the alternative configuration
      if (currentConfig < smtpConfigurations.length - 1) {
        currentConfig++;
        console.log(`Email send failed. Switching to alternative configuration: ${smtpConfigurations[currentConfig].name}`);
        transporter = nodemailer.createTransport(smtpConfigurations[currentConfig].settings);
        
        // Try again with the new configuration
        info = await transporter.sendMail(mailOptions);
      } else {
        throw error;
      }
    }
    
    console.log(`Email sent successfully: ${info.messageId}`);
    
    // Store a record of successful emails in the database
    try {
      // This will be implemented in a future update
      // await storeEmailRecord(to, subject, true);
    } catch (dbError) {
      console.error('Failed to store email record:', dbError);
    }
    
    return info;
  } catch (error) {
    console.error('Email sending error:', error);
    console.error('Error details:', error.message);
    
    // More detailed error handling for common issues
    if (error.code === 'EAUTH') {
      console.error('Authentication failed. Check your EMAIL_USER and EMAIL_PASS settings.');
    } else if (error.code === 'ESOCKET') {
      console.error('Socket error. Check your EMAIL_HOST and EMAIL_PORT settings.');
    }
    
    // Store a record of failed emails in the database
    try {
      // This will be implemented in a future update
      // await storeEmailRecord(to, subject, false, error.message);
    } catch (dbError) {
      console.error('Failed to store email failure record:', dbError);
    }
    
    throw error;
  }
};

/**
 * Send notification to admin about new purchase
 * @param {Object} payment - Payment details
 * @param {Object} product - Product details
 */
export const sendAdminNotification = async (payment, product) => {
  const subject = `New Purchase: ${product.name}`;
  const html = `
    <h2>New Purchase Needs Verification</h2>
    <p><strong>Product:</strong> ${product.name}</p>
    <p><strong>Amount:</strong> $${payment.amount}</p>
    <p><strong>Customer:</strong> ${payment.user_email}</p>
    <p><strong>Username:</strong> ${payment.username || 'Not provided'}</p>
    <p><strong>Time:</strong> ${new Date(payment.transaction_date).toLocaleString()}</p>
    <p><a href="${process.env.ADMIN_URL || 'http://localhost:8080/admin'}/payments/${payment.id}">Verify Payment</a></p>
  `;
  
  // Send to admin and CC to backup admin if configured
  const to = process.env.ADMIN_EMAIL || 'cybersanctuary@skillsguru.pk';
  return sendEmail(to, subject, html);
};

/**
 * Send payment pending notification to customer
 * @param {Object} payment - Payment details
 * @param {Object} product - Product details
 */
export const sendPaymentPendingEmail = async (payment, product) => {
  const subject = `Order Received: ${product.name}`;
  const html = `
    <h2>Your Payment is Being Verified</h2>
    <p>Thank you for your purchase of ${product.name}.</p>
    <p>Your payment is pending verification. We'll notify you once approved.</p>
    <p>Order details:</p>
    <ul>
      <li>Product: ${product.name}</li>
      <li>Amount: $${payment.amount}</li>
      <li>Order date: ${new Date(payment.transaction_date).toLocaleString()}</li>
    </ul>
    <p>If you have any questions, please contact our support team.</p>
  `;
  
  return sendEmail(payment.user_email, subject, html);
};

/**
 * Send payment approved notification to customer with login credentials
 * @param {Object} payment - Payment details
 * @param {Object} product - Product details
 * @param {Object} credentials - Login credentials
 */
export const sendPaymentApprovedEmail = async (payment, product, credentials) => {
  const subject = `Access Granted: ${product.name}`;
  const html = `
    <h2>Your Purchase Has Been Approved!</h2>
    <p>Your payment for ${product.name} has been verified and approved.</p>
    <h3>Your Login Credentials:</h3>
    <p><strong>Email:</strong> ${credentials.email}</p>
    ${credentials.password ? `<p><strong>Password:</strong> ${credentials.password}</p>` : 
      '<p>Use your existing password to login.</p>'}
    <p><a href="${process.env.WEBSITE_URL || 'http://localhost:5173'}/login">Login to Access Your Course</a></p>
    <p>If this is your first purchase, please use the password provided above.</p>
    <p>If you already have an account, your new course has been added to your dashboard.</p>
    <p>Thank you for choosing Cyber Sanctuary!</p>
  `;
  
  return sendEmail(payment.user_email, subject, html);
};

/**
 * Send payment rejected notification to customer
 * @param {Object} payment - Payment details
 * @param {Object} product - Product details
 */
export const sendPaymentRejectedEmail = async (payment, product) => {
  const subject = `Payment Rejected: ${product.name}`;
  const html = `
    <h2>Your Payment Could Not Be Verified</h2>
    <p>We're sorry, but your payment for ${product.name} could not be verified.</p>
    <p>Please contact our support team for assistance or try submitting your payment again.</p>
    <p>Order details:</p>
    <ul>
      <li>Product: ${product.name}</li>
      <li>Amount: $${payment.amount}</li>
      <li>Order date: ${new Date(payment.transaction_date).toLocaleString()}</li>
    </ul>
  `;
  
  return sendEmail(payment.user_email, subject, html);
}; 
import crypto from 'crypto';

/**
 * Generate a secure random password
 * @param {number} length - Length of the password (default: 12)
 * @returns {string} - Secure random password
 */
export const generatePassword = (length = 12) => {
  const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excluding confusing characters like I, O
  const lowercase = 'abcdefghijkmnopqrstuvwxyz'; // Excluding confusing characters like l
  const numbers = '23456789'; // Excluding confusing characters like 0, 1
  const symbols = '@#$%&*!?';
  
  const allChars = uppercase + lowercase + numbers + symbols;
  
  // Generate random bytes for password
  const randomBytes = crypto.randomBytes(length);
  
  // Build the password ensuring requirements are met
  let password = '';
  
  // Ensure at least one character from each category
  password += uppercase[crypto.randomInt(0, uppercase.length)];
  password += lowercase[crypto.randomInt(0, lowercase.length)];
  password += numbers[crypto.randomInt(0, numbers.length)];
  password += symbols[crypto.randomInt(0, symbols.length)];
  
  // Fill the rest of the password with random characters
  for (let i = 4; i < length; i++) {
    const randomIndex = randomBytes[i] % allChars.length;
    password += allChars[randomIndex];
  }
  
  // Shuffle the password to make it more random
  return password.split('').sort(() => 0.5 - crypto.randomInt(0, 100) / 100).join('');
};

/**
 * Validate password meets security requirements
 * @param {string} password - Password to validate
 * @returns {boolean} - True if password meets requirements
 */
export const validatePasswordStrength = (password) => {
  if (!password || password.length < 8) {
    return false;
  }
  
  // Check for minimum requirements
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChars = /[^A-Za-z0-9]/.test(password);
  
  return (
    hasUppercase && 
    hasLowercase && 
    (hasNumbers || hasSpecialChars) && 
    password.length >= 8
  );
}; 
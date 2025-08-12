/**
 * Generate a secure random password
 * @param {number} length - Length of the password
 * @returns {string} Generated password
 */
export const generatePassword = (length = 10) => {
  // Define character pools
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const special = '!@#$%^&*()-_=+';
  
  // Combined character pool
  const allChars = lowercase + uppercase + numbers + special;
  
  // Generate random password
  let password = '';
  
  // Ensure at least one character from each pool
  password += lowercase.charAt(Math.floor(Math.random() * lowercase.length));
  password += uppercase.charAt(Math.floor(Math.random() * uppercase.length));
  password += numbers.charAt(Math.floor(Math.random() * numbers.length));
  password += special.charAt(Math.floor(Math.random() * special.length));
  
  // Fill remaining length with random characters
  for (let i = 4; i < length; i++) {
    password += allChars.charAt(Math.floor(Math.random() * allChars.length));
  }
  
  // Shuffle the password
  return password.split('').sort(() => 0.5 - Math.random()).join('');
}; 
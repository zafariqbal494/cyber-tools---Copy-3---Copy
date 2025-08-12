import dotenv from 'dotenv';

dotenv.config();

/**
 * Validates required environment variables
 * @returns {boolean} true if all required variables are present
 * @throws {Error} if any required variable is missing
 */
export const validateEnv = () => {
  const requiredVars = [
    'DATABASE_URL', 
    'JWT_SECRET',
    'EMAIL_HOST',
    'EMAIL_USER',
    'EMAIL_PASS',
    'VIDEO_SIGNING_SECRET'
  ];
  
  const missingVars = requiredVars.filter(
    varName => !process.env[varName]
  );
  
  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`
    );
  }
  
  return true;
}; 
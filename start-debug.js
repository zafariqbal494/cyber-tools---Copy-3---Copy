/**
 * Debug server startup script
 * Run with: node start-debug.js
 */
import { execSync } from 'child_process';

console.log('Starting server in debug mode...');

try {
  // Set environment variables for debugging
  const env = {
    ...process.env,
    NODE_ENV: 'development',
    DEBUG: 'express:*,app:*',
    LOG_LEVEL: 'debug'
  };
  
  // Run the DB initialization first
  console.log('Initializing database...');
  execSync('node server/setup/database-init.js', { 
    stdio: 'inherit',
    env
  });
  
  // Then start the server
  console.log('Starting server...');
  execSync('node server/index.js', { 
    stdio: 'inherit',
    env
  });
} catch (error) {
  console.error('❌ Server startup failed:', error.message);
  process.exit(1);
} 
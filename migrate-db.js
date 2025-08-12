/**
 * Database migration script
 * Run with: node migrate-db.js
 * 
 * This script will:
 * 1. Update user_email references to user_id across all tables
 * 2. Create backup tables before making changes
 * 3. Log all operations for troubleshooting
 */
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import chalk from 'chalk';

// Get the directory of this file
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Check if chalk is available, if not, install it
try {
  if (!chalk) {
    console.log('Installing required dependencies...');
    const { execSync } = await import('child_process');
    execSync('npm install chalk');
    console.log('Dependencies installed successfully.');
  }
} catch (err) {
  console.log('Installing required dependencies...');
  try {
    const { execSync } = await import('child_process');
    execSync('npm install chalk');
    console.log('Dependencies installed successfully.');
  } catch (installErr) {
    console.error('Failed to install dependencies:', installErr);
    process.exit(1);
  }
}

console.log(chalk.blue('==========================================='));
console.log(chalk.blue('    Cyber Sanctuary Database Migration'));
console.log(chalk.blue('==========================================='));
console.log(chalk.yellow('\nStarting migration process...'));

// Run the migration
try {
  // Create logs directory if it doesn't exist
  const logsDir = path.join(__dirname, 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  console.log(chalk.yellow('Importing migration script...'));
  
  // Import the migration script
  await import('./server/setup/migrate-user-email-to-id.js');
  
  console.log(chalk.green('\nMigration process initiated. Check the logs directory for details.'));
} catch (error) {
  console.error(chalk.red('\nFailed to run migration:'), error);
  process.exit(1);
} 
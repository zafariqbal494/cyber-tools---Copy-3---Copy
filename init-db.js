/**
 * Database initialization script
 * Run with: node init-db.js
 */
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

console.log('Starting database initialization...');

async function initializeDatabase() {
  try {
    const pool = await mysql.createPool({
      host: 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'cyber_sanctuary'
    });

    // Create video_sections table to track which videos belong to which sections
    await pool.query(`
      CREATE TABLE IF NOT EXISTS video_sections (
        id INT PRIMARY KEY AUTO_INCREMENT,
        video_id INT NOT NULL,
        section_id INT NOT NULL,
        sequence INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (video_id) REFERENCES course_videos(id) ON DELETE CASCADE,
        FOREIGN KEY (section_id) REFERENCES course_sections(id) ON DELETE CASCADE,
        UNIQUE KEY unique_video_section (video_id, section_id)
      )
    `);

    console.log('Database tables initialized successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

initializeDatabase(); 
import fs from 'fs';
import path from 'path';
import { getDbPool } from './server/config/db-helper.js';

/**
 * Fix course data in the database
 */
async function fixCourseData() {
  try {
    console.log('Checking and fixing course data in database...');
    const pool = await getDbPool();
    
    // Check if any courses are missing the required information
    const [courses] = await pool.query(`
      SELECT id, name, description, slug, type, specifications, faqs, short_description
      FROM products 
      WHERE (type = 'course' OR type IS NULL)
    `);
    
    console.log(`Found ${courses.length} courses to check`);
    
    let fixCount = 0;
    for (const course of courses) {
      let needsUpdate = false;
      const updates = {};
      
      console.log(`\nChecking course ${course.id}: ${course.name}`);
      
      // Ensure type is set to 'course'
      if (course.type !== 'course') {
        updates.type = 'course';
        needsUpdate = true;
        console.log(`  → Setting type to "course"`);
      }
      
      // Ensure slug is set
      if (!course.slug) {
        updates.slug = course.name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-');
        needsUpdate = true;
        console.log(`  → Setting slug to "${updates.slug}"`);
      }
      
      // Ensure short_description is set
      if (!course.short_description && course.description) {
        updates.short_description = course.description.substring(0, 100) + 
                                   (course.description.length > 100 ? '...' : '');
        needsUpdate = true;
        console.log(`  → Setting short_description`);
      }
      
      // Apply updates if needed
      if (needsUpdate) {
        fixCount++;
        const updateFields = Object.keys(updates).map(field => `${field} = ?`).join(', ');
        const values = [...Object.values(updates), course.id];
        
        const query = `UPDATE products SET ${updateFields} WHERE id = ?`;
        console.log(`  → Executing: ${query}`);
        
        const [result] = await pool.query(query, values);
        console.log(`  → Updated course ${course.id}, affected rows: ${result.affectedRows}`);
      } else {
        console.log('  ✓ No issues found for this course');
      }
    }
    
    console.log(`\nDatabase repair completed. Fixed ${fixCount} courses out of ${courses.length}.`);
    
  } catch (error) {
    console.error('Error fixing course data:', error);
  } finally {
    process.exit();
  }
}

fixCourseData(); 
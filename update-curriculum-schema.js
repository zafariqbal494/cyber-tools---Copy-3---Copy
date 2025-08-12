import { getDbPool } from './server/config/db-helper.js';

const updateCurriculumSchema = async () => {
  try {
    console.log('Updating database schema to add curriculum column...');
    const pool = await getDbPool();
    
    // Check if curriculum column exists
    const [checkCurriculum] = await pool.query(`
      SELECT * 
      FROM information_schema.COLUMNS 
      WHERE TABLE_NAME = 'products' 
      AND COLUMN_NAME = 'curriculum'
    `);
    
    // Add curriculum column if it doesn't exist
    if (checkCurriculum.length === 0) {
      console.log('Adding curriculum column to products table...');
      await pool.query(`
        ALTER TABLE products 
        ADD COLUMN curriculum TEXT NULL
      `);
      console.log('curriculum column added successfully');
    } else {
      console.log('curriculum column already exists');
    }
    
    console.log('Database schema update completed');
    
    // Convert existing FAQs to enhanced curriculum format
    console.log('Converting existing FAQs to enhanced curriculum format...');
    
    // Get all courses with faqs
    const [courses] = await pool.query(`
      SELECT id, name, faqs 
      FROM products 
      WHERE type = 'course' AND faqs IS NOT NULL AND curriculum IS NULL
    `);

    console.log(`Found ${courses.length} courses to update with enhanced curriculum format`);
    
    for (const course of courses) {
      try {
        // Parse existing FAQs
        const faqs = JSON.parse(course.faqs);
        
        if (Array.isArray(faqs) && faqs.length > 0) {
          // Convert FAQs to enhanced curriculum
          const enhancedCurriculum = faqs.map((faq, index) => {
            // Generate random duration between 30-60 minutes
            const moduleDuration = Math.floor(Math.random() * 31) + 30;
            
            // Generate 2-4 lessons per module
            const numLessons = Math.floor(Math.random() * 3) + 2;
            const lessons = [];
            
            let totalLessonMinutes = 0;
            for (let i = 0; i < numLessons; i++) {
              // Duration for each lesson (10-20 minutes)
              const lessonDuration = Math.floor(Math.random() * 11) + 10;
              totalLessonMinutes += lessonDuration;
              
              lessons.push({
                title: `Lesson ${i + 1}: ${i === 0 ? 'Introduction' : i === numLessons - 1 ? 'Advanced Concepts' : 'Key Topics'} ${i + 1}`,
                durationMinutes: lessonDuration,
                type: "video"
              });
            }
            
            return {
              title: faq.question,
              description: faq.answer,
              durationMinutes: totalLessonMinutes,
              lessons
            };
          });
          
          // Update the course with new curriculum format
          await pool.query(`
            UPDATE products 
            SET curriculum = ? 
            WHERE id = ?
          `, [JSON.stringify(enhancedCurriculum), course.id]);
          
          console.log(`Course ID ${course.id} "${course.name}" updated with enhanced curriculum`);
        }
      } catch (parseError) {
        console.error(`Error parsing FAQs for course ${course.id} "${course.name}":`, parseError);
      }
    }
    
    console.log('Curriculum conversion completed');
    
  } catch (error) {
    console.error('Error updating database schema:', error);
  } finally {
    process.exit();
  }
};

updateCurriculumSchema(); 
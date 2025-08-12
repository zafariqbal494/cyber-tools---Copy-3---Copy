import { getDbPool } from './server/config/db-helper.js';

const updateDbSchema = async () => {
  try {
    console.log('Updating database schema...');
    const pool = await getDbPool();
    
    // Check if specifications column exists
    const [checkSpecs] = await pool.query(`
      SELECT * 
      FROM information_schema.COLUMNS 
      WHERE TABLE_NAME = 'products' 
      AND COLUMN_NAME = 'specifications'
    `);
    
    // Add specifications column if it doesn't exist
    if (checkSpecs.length === 0) {
      console.log('Adding specifications column to products table...');
      await pool.query(`
        ALTER TABLE products 
        ADD COLUMN specifications TEXT NULL
      `);
      console.log('specifications column added successfully');
    } else {
      console.log('specifications column already exists');
    }
    
    // Check if faqs column exists
    const [checkFaqs] = await pool.query(`
      SELECT * 
      FROM information_schema.COLUMNS 
      WHERE TABLE_NAME = 'products' 
      AND COLUMN_NAME = 'faqs'
    `);
    
    // Add faqs column if it doesn't exist
    if (checkFaqs.length === 0) {
      console.log('Adding faqs column to products table...');
      await pool.query(`
        ALTER TABLE products 
        ADD COLUMN faqs TEXT NULL
      `);
      console.log('faqs column added successfully');
    } else {
      console.log('faqs column already exists');
    }
    
    console.log('Database schema update completed');
    
    // Update existing courses with default specifications and FAQs
    console.log('Updating existing courses with default values...');
    
    // Default specifications JSON
    const defaultSpecs = JSON.stringify([
      "Professional-grade cybersecurity training",
      "Hands-on practical exercises",
      "Certificate of completion",
      "Community forum access"
    ]);
    
    // Default FAQs JSON
    const defaultFaqs = JSON.stringify([
      {
        question: "What will I learn in this course?",
        answer: "You will learn comprehensive cybersecurity skills relevant to the course topic. The course includes both theoretical concepts and practical hands-on exercises."
      },
      {
        question: "Is this course suitable for beginners?",
        answer: "Yes, this course is designed to accommodate learners at various skill levels, from beginners to advanced professionals."
      },
      {
        question: "How long do I have access to the course materials?",
        answer: "You have lifetime access to all course materials after purchase."
      },
      {
        question: "Is there a certificate upon completion?",
        answer: "Yes, you will receive a certificate of completion that you can share on your professional profiles."
      }
    ]);
    
    // Update all courses that have null specifications or faqs
    await pool.query(`
      UPDATE products 
      SET specifications = ?, faqs = ?
      WHERE type = 'course' AND (specifications IS NULL OR faqs IS NULL)
    `, [defaultSpecs, defaultFaqs]);
    
    console.log('Existing courses updated with default values');
    
    // Make sure all courses have a valid slug
    const [coursesWithoutSlug] = await pool.query(`
      SELECT id, name, slug FROM products 
      WHERE type = 'course' AND (slug IS NULL OR slug = '')
    `);

    if (coursesWithoutSlug.length > 0) {
      console.log(`Found ${coursesWithoutSlug.length} courses without slugs. Adding slugs...`);
      
      for (const course of coursesWithoutSlug) {
        // Generate a slug from the course name
        let slug = course.name.toLowerCase()
          .trim()
          .replace(/\s+/g, '-')        // Replace spaces with hyphens
          .replace(/[^a-z0-9-]/g, '')  // Remove all non-alphanumeric chars except hyphens
          .replace(/-+/g, '-')         // Replace multiple hyphens with single hyphen
          .replace(/^-|-$/g, '')       // Remove leading/trailing hyphens
          .substring(0, 100);          // Truncate to safe length
          
        if (!slug) {
          // If slug is empty (e.g., name had only special characters), use course ID
          slug = `course-${course.id}`;
        }
        
        // Ensure slug is unique
        const [existingSlugs] = await pool.query('SELECT slug FROM products WHERE id != ? AND slug = ?', [course.id, slug]);
        let finalSlug = slug;
        if (existingSlugs.length > 0) {
          // If slug already exists, append course ID
          finalSlug = `${slug}-${course.id}`;
        }
        
        console.log(`Course ${course.id}: "${course.name}" => slug: "${finalSlug}"`);
        
        // Update the course with the new slug
        await pool.query(`
          UPDATE products 
          SET slug = ? 
          WHERE id = ?
        `, [finalSlug, course.id]);
      }
      
      console.log('All courses now have valid slugs');
    }
    
  } catch (error) {
    console.error('Error updating database schema:', error);
  } finally {
    process.exit();
  }
};

updateDbSchema(); 
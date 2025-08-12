import { getDbPool } from './server/config/db-helper.js';

async function debugCourseDetails() {
  try {
    console.log('Starting course details debug utility...');
    const pool = await getDbPool();
    
    // Get all courses
    const [courses] = await pool.query(`
      SELECT id, name, slug, type, description, specifications, faqs
      FROM products 
      WHERE type = 'course'
      ORDER BY id ASC
    `);
    
    console.log(`Found ${courses.length} courses in the database:`);
    
    for (const course of courses) {
      console.log(`\nCourse ID: ${course.id}`);
      console.log(`Name: ${course.name}`);
      console.log(`Slug: ${course.slug || 'MISSING!'}`);
      console.log(`Type: ${course.type || 'NOT SET!'}`);
      
      // Test course lookup by ID
      const [byIdResults] = await pool.query(`
        SELECT id FROM products 
        WHERE id = ? AND type = 'course'
        LIMIT 1
      `, [course.id]);
      
      console.log(`Lookup by ID: ${byIdResults.length > 0 ? 'FOUND' : 'NOT FOUND'}`);
      
      // Test course lookup by slug
      if (course.slug) {
        const [bySlugResults] = await pool.query(`
          SELECT id FROM products 
          WHERE slug = ? AND type = 'course'
          LIMIT 1
        `, [course.slug]);
        
        console.log(`Lookup by slug: ${bySlugResults.length > 0 ? 'FOUND' : 'NOT FOUND'}`);
      }
      
      // Test universal lookup query
      const query = `
        SELECT id FROM products 
        WHERE type = 'course' AND (
          id = ? OR 
          LOWER(slug) = LOWER(?) OR
          LOWER(slug) LIKE LOWER(CONCAT('%', ?, '%')) OR
          LOWER(name) = LOWER(?) OR
          LOWER(name) LIKE LOWER(CONCAT('%', ?, '%'))
        )
        LIMIT 1
      `;
      
      const slug = course.slug || '';
      const normalizedSlug = slug.trim().toLowerCase();
      const params = [
        course.id,
        normalizedSlug,
        normalizedSlug.replace(/-/g, ' '),
        course.name.toLowerCase(),
        course.name.toLowerCase()
      ];
      
      const [universalResults] = await pool.query(query, params);
      console.log(`Universal lookup: ${universalResults.length > 0 ? 'FOUND' : 'NOT FOUND'}`);
      
      // Check if specifications and FAQs are valid JSON
      try {
        if (course.specifications) {
          JSON.parse(course.specifications);
          console.log(`Specifications: Valid JSON`);
        } else {
          console.log(`Specifications: MISSING`);
        }
      } catch (e) {
        console.log(`Specifications: INVALID JSON`);
      }
      
      try {
        if (course.faqs) {
          JSON.parse(course.faqs);
          console.log(`Course Curriculum: Valid JSON`);
        } else {
          console.log(`Course Curriculum: MISSING`);
        }
      } catch (e) {
        console.log(`Course Curriculum: INVALID JSON`);
      }
    }
    
    console.log('\nTesting URL path simulations:');
    // Test some common URL paths that users might use
    const urlTests = [
      '/courses/26',
      '/courses/mudassar-abbas',
      '/courses/network-defense',
      '/courses/offensive-security-masterclass'
    ];
    
    for (const url of urlTests) {
      const slug = url.split('/').pop();
      console.log(`\nTesting URL: ${url} (slug: ${slug})`);
      
      const [slugResults] = await pool.query(`
        SELECT id, name FROM products 
        WHERE (LOWER(slug) = LOWER(?) OR id = ?) AND type = 'course'
        LIMIT 1
      `, [slug, isNaN(parseInt(slug)) ? 0 : parseInt(slug)]);
      
      if (slugResults.length > 0) {
        console.log(`✓ Found course: ${slugResults[0].name} (ID: ${slugResults[0].id})`);
      } else {
        console.log(`✗ No course found for this URL`);
      }
    }
    
  } catch (error) {
    console.error('Error debugging course details:', error);
  } finally {
    process.exit();
  }
}

debugCourseDetails(); 
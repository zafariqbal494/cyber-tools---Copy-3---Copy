import { getDbPool } from './server/config/db-helper.js';

const testCourseDisplay = async () => {
  try {
    console.log('Testing course display data...');
    const pool = await getDbPool();
    
    // Get all courses
    const [courses] = await pool.query(`
      SELECT id, name, description, price, slug, image_url, 
             type, purchases, specifications, faqs, short_description
      FROM products 
      WHERE type = 'course'
    `);
    
    console.log(`Found ${courses.length} courses to test`);
    
    for (const course of courses) {
      console.log('\n' + '='.repeat(50));
      console.log(`COURSE ${course.id}: ${course.name}`);
      console.log('='.repeat(50));
      
      // Display key course details
      console.log(`Slug: ${course.slug || 'MISSING!'}`);
      console.log(`Short Description: ${course.short_description || 'MISSING!'}`);
      console.log(`Price: $${course.price}`);
      
      // Check specifications
      let specs = [];
      try {
        if (course.specifications) {
          specs = JSON.parse(course.specifications);
          if (Array.isArray(specs)) {
            console.log('\nSPECIFICATIONS:');
            specs.forEach((spec, i) => console.log(`  ${i+1}. ${spec}`));
          } else {
            console.log('\nSPECIFICATIONS (INVALID FORMAT): Not an array');
          }
        } else {
          console.log('\nSPECIFICATIONS: MISSING!');
        }
      } catch (e) {
        console.log(`\nSPECIFICATIONS (PARSE ERROR): ${e.message}`);
        console.log(`Raw value: ${course.specifications}`);
      }
      
      // Check curriculum (FAQs)
      let faqs = [];
      try {
        if (course.faqs) {
          faqs = JSON.parse(course.faqs);
          if (Array.isArray(faqs)) {
            console.log('\nCOURSE CURRICULUM:');
            faqs.forEach((faq, i) => {
              console.log(`  ${i+1}. ${faq.question || 'MISSING TITLE'}`);
              console.log(`     ${faq.answer || 'MISSING CONTENT'}`);
            });
          } else {
            console.log('\nCOURSE CURRICULUM (INVALID FORMAT): Not an array');
          }
        } else {
          console.log('\nCOURSE CURRICULUM: MISSING!');
        }
      } catch (e) {
        console.log(`\nCOURSE CURRICULUM (PARSE ERROR): ${e.message}`);
        console.log(`Raw value: ${course.faqs}`);
      }
      
      // Show API URL for this course
      console.log('\nAPI URLs:');
      console.log(`  - By ID: http://localhost:5000/api/public/courses/${course.id}`);
      console.log(`  - By Slug: http://localhost:5000/api/public/courses/${course.slug}`);
      console.log(`  - Debug: http://localhost:5000/api/debug/courses/${course.id}`);
    }
    
    console.log('\nTest completed.');
    
  } catch (error) {
    console.error('Error testing course display:', error);
  } finally {
    process.exit();
  }
};

testCourseDisplay(); 
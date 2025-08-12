import { getDbPool } from '../config/db-helper.js';

async function viewCoursesDetailed() {
    try {
        console.log('Connecting to database...');
        const pool = await getDbPool();
        console.log('Connected successfully!');

        // Get all courses
        const [courses] = await pool.execute(
            'SELECT * FROM products WHERE type = "course" ORDER BY created_at DESC'
        );

        console.log(`\nFound ${courses.length} courses:\n`);
        
        courses.forEach((course, index) => {
            console.log(`Course ${index + 1}: ${course.name}`);
            console.log('='.repeat(50));
            console.log(`ID: ${course.id}`);
            console.log(`Slug: ${course.slug}`);
            console.log(`Price: $${course.price}`);
            console.log(`Purchases: ${course.purchases || 0}`);
            console.log(`Created: ${course.created_at}`);
            console.log(`Updated: ${course.updated_at}`);
            console.log('\nDescription:', course.description);
            console.log('Short Description:', course.short_description);
            
            console.log('\nSpecifications:');
            try {
                const specs = course.specifications ? JSON.parse(course.specifications) : [];
                console.log(JSON.stringify(specs, null, 2));
            } catch (e) {
                console.log('Error parsing specifications:', e.message);
                console.log('Raw specifications:', course.specifications);
            }

            console.log('\nFAQs:');
            try {
                const faqs = course.faqs ? JSON.parse(course.faqs) : [];
                console.log(JSON.stringify(faqs, null, 2));
            } catch (e) {
                console.log('Error parsing FAQs:', e.message);
                console.log('Raw FAQs:', course.faqs);
            }
            
            console.log('\n' + '-'.repeat(50) + '\n');
        });

    } catch (error) {
        console.error('Error:', error);
        if (error.sqlMessage) {
            console.error('SQL Error:', error.sqlMessage);
        }
    } finally {
        process.exit();
    }
}

viewCoursesDetailed(); 
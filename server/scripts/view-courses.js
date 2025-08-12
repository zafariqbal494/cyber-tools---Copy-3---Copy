import { getDbPool } from '../config/db-helper.js';

async function viewCourses() {
    try {
        console.log('Connecting to database...');
        const pool = await getDbPool();
        console.log('Connected successfully!');

        // First, let's check the table structure
        console.log('\nChecking products table structure...');
        const [columns] = await pool.execute('DESCRIBE products');
        console.log('\nTable structure:');
        columns.forEach(col => {
            console.log(`${col.Field}: ${col.Type} ${col.Null === 'YES' ? '(nullable)' : '(not null)'}`);
        });

        // Now let's see what's in the table
        console.log('\nChecking products table contents...');
        const [rows] = await pool.execute('SELECT * FROM products LIMIT 5');
        console.log(`\nFound ${rows.length} products. First ${Math.min(5, rows.length)} products:`);
        rows.forEach((row, index) => {
            console.log(`\nProduct ${index + 1}:`);
            Object.entries(row).forEach(([key, value]) => {
                if (value !== null) {
                    console.log(`${key}: ${value}`);
                }
            });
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

viewCourses(); 
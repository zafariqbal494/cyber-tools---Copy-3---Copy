import { getDbPool } from './server/config/db-helper.js';

const checkDb = async () => {
  try {
    console.log('Checking database structure...');
    const pool = await getDbPool();
    
    // Check if products table exists
    const [tables] = await pool.query(`SHOW TABLES`);
    console.log('Tables in database:');
    tables.forEach(table => {
      console.log(`- ${Object.values(table)[0]}`);
    });
    
    // Check products table structure
    const [columns] = await pool.query(`DESCRIBE products`);
    console.log('\nProducts table structure:');
    columns.forEach(column => {
      console.log(`- ${column.Field}: ${column.Type} ${column.Null === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });
    
    // Check if there are any records in the products table
    const [count] = await pool.query(`SELECT COUNT(*) as count FROM products`);
    console.log(`\nNumber of products in database: ${count[0].count}`);
    
    if (count[0].count > 0) {
      // Show sample product
      const [product] = await pool.query(`SELECT * FROM products LIMIT 1`);
      console.log('\nSample product:');
      console.log(product[0]);
    }
    
    console.log('\nDatabase check completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error checking database:', error);
    process.exit(1);
  }
};

checkDb(); 
import mysql from 'mysql2/promise';

async function checkImageUrls() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'cyber_sanctuary'
    });
    
    console.log('Connected to database: cyber_sanctuary');
    
    const [rows] = await connection.query('SELECT id, name, image_url FROM products WHERE type = "course"');
    
    console.log('Course image URLs:');
    rows.forEach(row => {
      console.log(`ID: ${row.id}, Name: ${row.name}, Image URL: ${row.image_url || 'NULL'}`);
    });
    
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkImageUrls(); 
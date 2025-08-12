import mysql from 'mysql2/promise';

async function listDatabases() {
  let connection;
  try {
    // Connect without specifying a database
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: ''
    });
    
    console.log('Connected to MySQL');
    
    const [rows] = await connection.query('SHOW DATABASES');
    
    console.log('Available databases:');
    rows.forEach(row => {
      console.log(row.Database);
    });
    
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

listDatabases(); 
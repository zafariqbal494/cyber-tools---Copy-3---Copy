import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const main = async () => {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'cyber_sanctuary'
    });

    const [users] = await connection.execute('SELECT id, email, role, password FROM users WHERE email = ?', ['admin@cybersanctuary.com']);
    
    if (users.length === 0) {
      console.log('Admin user does not exist');
    } else {
      console.log('Admin user exists:', {
        id: users[0].id,
        email: users[0].email,
        role: users[0].role,
        hasPassword: !!users[0].password
      });
    }

    await connection.end();
  } catch (error) {
    console.error('Error:', error.message);
  }
};

main(); 
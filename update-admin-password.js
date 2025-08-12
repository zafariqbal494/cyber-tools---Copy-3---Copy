import mysql from 'mysql2/promise';

const hashedPassword = '$2a$10$DZHv7wcAuY.q.C6ktjDjRuh4WUHs5DN97dltrAiIK5CEvczxanO/O';

// Database configuration
const dbConfig = {
    host: 'localhost',
    user: 'root',  // replace with your database username
    password: '',  // replace with your database password
    database: 'cyber_sanctuary'
};

async function updateAdminPassword() {
    try {
        // Create database connection
        const connection = await mysql.createConnection(dbConfig);
        console.log('Connected to database successfully');

        // Update admin password
        const [result] = await connection.execute(
            'UPDATE users SET password = ? WHERE email = ?',
            [hashedPassword, 'admin@cybersanctuary.com']
        );

        if (result.affectedRows > 0) {
            console.log('Admin password updated successfully!');
        } else {
            console.log('No admin user found with email: admin@cybersanctuary.com');
        }

        // Close the connection
        await connection.end();
    } catch (error) {
        console.error('Error updating admin password:', error);
    }
}

// Run the update function
updateAdminPassword(); 
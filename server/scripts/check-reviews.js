import mysql from 'mysql2/promise';

async function checkReviews() {
  let pool;
  try {
    const dbHost = process.env.DB_HOST || 'localhost';
    const dbUser = process.env.DB_USER || 'root';
    const dbPass = process.env.DB_PASS || '';
    const dbName = process.env.DB_NAME || 'cyber_sanctuary';
    
    console.log('Connecting to database...');
    pool = await mysql.createPool({
      host: dbHost,
      user: dbUser,
      password: dbPass,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10
    });
    
    console.log('Connected to database');
    
    // Check course_reviews table structure
    console.log('\nChecking course_reviews table structure:');
    const [reviewFields] = await pool.query('SHOW COLUMNS FROM course_reviews');
    reviewFields.forEach(field => {
      console.log(`${field.Field}: ${field.Type} ${field.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${field.Default ? `DEFAULT '${field.Default}'` : ''}`);
    });
    
    // Get all reviews
    console.log('\nAll reviews in database:');
    const [allReviews] = await pool.query(`
      SELECT 
        r.id, 
        r.course_id, 
        p.name as course_name, 
        r.user_id,
        COALESCE(u.name, u.email) as user_name,
        r.content, 
        r.rating, 
        r.created_at,
        COALESCE((SELECT COUNT(*) FROM review_helpful h WHERE h.review_id = r.id), 0) as helpful_count
      FROM course_reviews r 
      JOIN products p ON r.course_id = p.id
      JOIN users u ON r.user_id = u.id
    `);
    
    console.log(`Found ${allReviews.length} total reviews in database`);
    
    allReviews.forEach(r => {
      console.log(`Review ID: ${r.id}, Course: ${r.course_id} (${r.course_name}), User: ${r.user_id} (${r.user_name}), Rating: ${r.rating}, Helpful: ${r.helpful_count}`);
    });
    
    // Check for any specific courses
    console.log('\nChecking each course:');
    const [courses] = await pool.query('SELECT id, name FROM products WHERE type = "course" ORDER BY id');
    
    for (const course of courses) {
      const [courseReviews] = await pool.query(`
        SELECT 
          r.id, r.rating
        FROM course_reviews r
        WHERE r.course_id = ?
      `, [course.id]);
      
      console.log(`Course ${course.id} (${course.name}): ${courseReviews.length} total reviews`);
    }
    
    // Check public endpoint
    console.log('\nSimulating public review endpoint for each course:');
    for (const course of courses) {
      const [publicReviews] = await pool.query(`
        SELECT 
          r.id, 
          COALESCE(u.name, u.email) as user_name, 
          r.content, 
          r.rating, 
          r.created_at,
          COALESCE((SELECT COUNT(*) FROM review_helpful h WHERE h.review_id = r.id), 0) as helpful_count
        FROM course_reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.course_id = ?
        ORDER BY r.created_at DESC
      `, [course.id]);
      
      console.log(`Course ${course.id} (${course.name}): ${publicReviews.length} reviews visible in public endpoint`);
      publicReviews.forEach(r => {
        console.log(`  - Review ID: ${r.id}, User: ${r.user_name}, Rating: ${r.rating}, Helpful: ${r.helpful_count}`);
      });
    }
  } catch (error) {
    console.error('Error:', error.message);
    console.error(error);
  } finally {
    if (pool) {
      await pool.end();
      console.log('\nDatabase connection closed');
    }
  }
}

// Run the script
checkReviews(); 
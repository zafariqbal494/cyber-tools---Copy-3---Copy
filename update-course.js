import { getDbPool } from './server/config/db-helper.js';
import readline from 'readline';

// Create an interface for command-line input/output
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Function to ask a question and return a promise with the answer
const question = (query) => new Promise(resolve => rl.question(query, resolve));

const updateCourse = async () => {
  try {
    console.log('Course Content Update Utility');
    console.log('============================\n');
    const pool = await getDbPool();
    
    // Get all courses
    const [courses] = await pool.query(`
      SELECT id, name, slug FROM products 
      WHERE type = 'course'
      ORDER BY id
    `);
    
    if (courses.length === 0) {
      console.log('No courses found!');
      return;
    }
    
    // Display available courses
    console.log('Available courses:');
    courses.forEach((course, i) => {
      console.log(`${i+1}. [${course.id}] ${course.name} (${course.slug})`);
    });
    
    // Ask which course to update
    const courseIndexStr = await question('\nEnter the number of the course to update: ');
    const courseIndex = parseInt(courseIndexStr) - 1;
    
    if (isNaN(courseIndex) || courseIndex < 0 || courseIndex >= courses.length) {
      console.log('Invalid selection!');
      return;
    }
    
    const selectedCourse = courses[courseIndex];
    console.log(`\nUpdating course: ${selectedCourse.name} (ID: ${selectedCourse.id})`);
    
    // Get current data
    const [courseData] = await pool.query(`
      SELECT name, description, short_description, price, specifications, faqs 
      FROM products 
      WHERE id = ?
    `, [selectedCourse.id]);
    
    if (courseData.length === 0) {
      console.log('Error: Course data not found!');
      return;
    }
    
    const course = courseData[0];
    console.log('\nCurrent data:');
    console.log(`Name: ${course.name}`);
    console.log(`Short description: ${course.short_description || 'N/A'}`);
    console.log(`Price: $${course.price}`);
    
    // Display specifications
    let specs = [];
    try {
      if (course.specifications) {
        specs = JSON.parse(course.specifications);
        console.log('\nSpecifications:');
        specs.forEach((spec, i) => console.log(`${i+1}. ${spec}`));
      } else {
        console.log('\nNo specifications');
      }
    } catch (e) {
      console.log('\nInvalid specifications format:', course.specifications);
    }
    
    // Display curriculum (FAQs)
    let faqs = [];
    try {
      if (course.faqs) {
        faqs = JSON.parse(course.faqs);
        console.log('\nCourse Curriculum:');
        faqs.forEach((faq, i) => {
          console.log(`${i+1}. ${faq.question}`);
          console.log(`   ${faq.answer}`);
        });
      } else {
        console.log('\nNo course curriculum');
      }
    } catch (e) {
      console.log('\nInvalid curriculum format:', course.faqs);
    }
    
    // Update menu
    console.log('\nWhat would you like to update?');
    console.log('1. Name');
    console.log('2. Short Description');
    console.log('3. Description (full)');
    console.log('4. Price');
    console.log('5. Specifications');
    console.log('6. Course Curriculum');
    console.log('7. All of the above');
    console.log('8. Cancel');
    
    const option = await question('\nEnter option number: ');
    
    const updates = {};
    
    if (option === '1' || option === '7') {
      updates.name = await question(`New name (current: ${course.name}): `);
    }
    
    if (option === '2' || option === '7') {
      updates.short_description = await question(`New short description (current: ${course.short_description || 'N/A'}): `);
    }
    
    if (option === '3' || option === '7') {
      console.log(`Current description: ${course.description}\n`);
      updates.description = await question('New description: ');
    }
    
    if (option === '4' || option === '7') {
      const newPrice = await question(`New price (current: $${course.price}): `);
      updates.price = parseFloat(newPrice);
      if (isNaN(updates.price)) {
        console.log('Invalid price! Will not update price.');
        delete updates.price;
      }
    }
    
    if (option === '5' || option === '7') {
      console.log('\nSpecifications should be entered as comma-separated values.');
      const specsInput = await question('New specifications: ');
      
      if (specsInput.trim()) {
        const newSpecs = specsInput.split(',').map(s => s.trim()).filter(s => s);
        updates.specifications = JSON.stringify(newSpecs);
      }
    }
    
    if (option === '6' || option === '7') {
      console.log('\nCourse Curriculum: Enter modules one by one.');
      console.log('Enter a blank line when done.');
      
      const newFaqs = [];
      let moduleCount = 1;
      
      while (true) {
        const question = await question(`\nModule ${moduleCount} title (or blank to finish): `);
        if (!question.trim()) break;
        
        const answer = await question('Content: ');
        
        newFaqs.push({ question, answer });
        moduleCount++;
      }
      
      if (newFaqs.length > 0) {
        updates.faqs = JSON.stringify(newFaqs);
      }
    }
    
    if (option === '8' || Object.keys(updates).length === 0) {
      console.log('Update cancelled.');
      return;
    }
    
    // Confirm updates
    console.log('\nReview your changes:');
    for (const [key, value] of Object.entries(updates)) {
      console.log(`${key}: ${value}`);
    }
    
    const confirm = await question('\nApply these changes? (y/n): ');
    
    if (confirm.toLowerCase() === 'y') {
      // Build and execute update query
      const updateFields = Object.keys(updates).map(field => `${field} = ?`).join(', ');
      const values = [...Object.values(updates), selectedCourse.id];
      
      const query = `UPDATE products SET ${updateFields} WHERE id = ?`;
      console.log(`Executing: ${query}`);
      
      const [result] = await pool.query(query, values);
      
      if (result.affectedRows > 0) {
        console.log(`\nCourse ${selectedCourse.name} updated successfully!`);
      } else {
        console.log('\nNo changes were made.');
      }
    } else {
      console.log('\nUpdate cancelled.');
    }
    
  } catch (error) {
    console.error('Error updating course:', error);
  } finally {
    rl.close();
    process.exit();
  }
};

updateCourse(); 
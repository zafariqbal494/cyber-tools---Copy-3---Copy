import axios from 'axios';

/**
 * Test API endpoints for course videos
 */
async function testApi() {
  try {
    console.log('Testing API endpoints...');
    
    // Use the first course ID from our previous test
    const courseId = 38;
    console.log(`Testing with course ID: ${courseId}`);
    
    // 1. Get auth token by logging in as admin
    console.log('\n----- Authentication -----');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@cybersanctuary.com',
      password: 'admin123'
    });
    
    console.log('Login response status:', loginResponse.status);
    const token = loginResponse.data.data.token;
    console.log('Obtained authentication token');
    
    // Set default headers for subsequent requests
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    axios.defaults.withCredentials = true;
    
    // 2. Test course details endpoint
    console.log('\n----- Course Details -----');
    const courseResponse = await axios.get(`http://localhost:5000/api/courses/${courseId}`);
    console.log('Course details status:', courseResponse.status);
    console.log('Course name:', courseResponse.data.data.name);
    
    // 3. Test course sections endpoint
    console.log('\n----- Course Sections -----');
    const sectionsResponse = await axios.get(`http://localhost:5000/api/courses/${courseId}/sections`);
    console.log('Sections response status:', sectionsResponse.status);
    console.log('Number of sections:', sectionsResponse.data.data.length);
    console.log('Sections:', sectionsResponse.data.data.map(s => s.title));
    
    // 4. Test course videos endpoint
    console.log('\n----- Course Videos -----');
    const videosResponse = await axios.get(`http://localhost:5000/api/courses/${courseId}/videos`);
    console.log('Videos response status:', videosResponse.status);
    console.log('Number of videos:', videosResponse.data.data.length);
    
    if (videosResponse.data.data.length > 0) {
      console.log('\nFirst video details:');
      const video = videosResponse.data.data[0];
      console.log('- ID:', video.id);
      console.log('- Title:', video.title);
      console.log('- URL:', video.video_url);
      console.log('- Section ID:', video.section_id);
    } else {
      console.log('No videos returned from API');
    }
    
  } catch (error) {
    console.error('API test error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

// Run the test
testApi(); 
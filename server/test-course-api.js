import { getDbPool } from './config/db-helper.js';
import axios from 'axios';
import * as courseController from './controllers/courseController.js';

/**
 * A script to test course API endpoints without login by directly testing
 * the controller functions with a mock request and response
 */
async function testCourseControllersDirectly() {
  try {
    console.log('Connecting to database...');
    const pool = await getDbPool();
    
    // 1. Get test user credentials
    const [users] = await pool.query(`
      SELECT id, email FROM users 
      WHERE role = 'user' AND email LIKE '%example%'
      LIMIT 1
    `);
    
    if (users.length === 0) {
      console.error('No test user found in the database');
      return;
    }
    
    const testUserId = users[0].id;
    console.log(`Using test user ID: ${testUserId}`);
    
    // 2. Get test course
    const [enrollments] = await pool.query(`
      SELECT ue.course_id, p.name 
      FROM user_enrollments ue
      JOIN products p ON p.id = ue.course_id
      WHERE ue.user_id = ?
      LIMIT 1
    `, [testUserId]);
    
    if (enrollments.length === 0) {
      console.error('Test user is not enrolled in any courses');
      return;
    }
    
    const testCourseId = enrollments[0].course_id;
    const testCourseName = enrollments[0].name;
    console.log(`Testing with course: ${testCourseName} (ID: ${testCourseId})`);
    
    // Access the controllers directly
    const { 
      getCourseSections, 
      getCourseVideos, 
      getCourseResources, 
      updateLastAccessed 
    } = courseController;
    
    console.log('Available controller functions:', Object.keys(courseController));
    
    // Create mock req, res, next objects
    const mockReq = {
      params: {
        id: testCourseId
      },
      user: {
        id: testUserId
      }
    };
    
    const createMockRes = () => {
      const res = {
        status: function(statusCode) {
          this.statusCode = statusCode;
          return this;
        },
        json: function(data) {
          this.data = data;
          return this;
        },
        statusCode: null,
        data: null
      };
      return res;
    };
    
    const mockNext = (err) => {
      if (err) {
        console.error('Error in controller:', err);
      }
      return null;
    };
    
    // Test getCourseSections
    console.log('\n----- Testing getCourseSections controller -----');
    const sectionsRes = createMockRes();
    await getCourseSections(mockReq, sectionsRes, mockNext);
    
    if (sectionsRes.statusCode === 200) {
      console.log(`✅ getCourseSections successful: Status ${sectionsRes.statusCode}`);
      console.log(`Found ${sectionsRes.data.count} sections`);
      console.log('First few sections:', sectionsRes.data.data.slice(0, 2));
    } else {
      console.error(`❌ getCourseSections failed: Status ${sectionsRes.statusCode}`);
      console.error('Response data:', sectionsRes.data);
    }
    
    // Test getCourseVideos
    console.log('\n----- Testing getCourseVideos controller -----');
    const videosRes = createMockRes();
    await getCourseVideos(mockReq, videosRes, mockNext);
    
    if (videosRes.statusCode === 200) {
      console.log(`✅ getCourseVideos successful: Status ${videosRes.statusCode}`);
      console.log(`Found ${videosRes.data.count} videos`);
      console.log('First few videos:', videosRes.data.data.slice(0, 2));
    } else {
      console.error(`❌ getCourseVideos failed: Status ${videosRes.statusCode}`);
      console.error('Response data:', videosRes.data);
    }
    
    // Test getCourseResources
    console.log('\n----- Testing getCourseResources controller -----');
    const resourcesRes = createMockRes();
    await getCourseResources(mockReq, resourcesRes, mockNext);
    
    if (resourcesRes.statusCode === 200) {
      console.log(`✅ getCourseResources successful: Status ${resourcesRes.statusCode}`);
      console.log(`Found ${resourcesRes.data.count} resources`);
    } else {
      console.error(`❌ getCourseResources failed: Status ${resourcesRes.statusCode}`);
      console.error('Response data:', resourcesRes.data);
    }
    
    // Test updateLastAccessed
    console.log('\n----- Testing updateLastAccessed controller -----');
    const accessMockReq = {
      params: {
        id: testCourseId
      },
      user: {
        id: testUserId
      }
    };
    
    console.log('Request params for updateLastAccessed:', accessMockReq);
    
    try {
      const accessRes = createMockRes();
      await updateLastAccessed(accessMockReq, accessRes, mockNext);
      
      if (accessRes.statusCode === 200) {
        console.log(`✅ updateLastAccessed successful: Status ${accessRes.statusCode}`);
        console.log(`Message: ${accessRes.data.message}`);
      } else {
        console.error(`❌ updateLastAccessed failed: Status ${accessRes.statusCode}`);
        console.error('Response data:', accessRes.data);
      }
    } catch (error) {
      console.error('Error in updateLastAccessed:', error);
    }
    
    console.log('\n✅ All controller tests completed');
    
  } catch (error) {
    console.error('Error during testing:', error);
  } finally {
    process.exit(0);
  }
}

// Run the tests
testCourseControllersDirectly(); 
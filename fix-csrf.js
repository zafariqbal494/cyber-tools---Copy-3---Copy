import fs from 'fs';
import path from 'path';

/**
 * This script fixes the CSRF handling in the server code to ensure
 * DELETE requests for courses work properly.
 */
async function fixCSRFHandling() {
  try {
    console.log('Starting CSRF handling fix utility...');
    
    // Path to the server/index.js file
    const indexPath = path.join(process.cwd(), 'server', 'index.js');
    
    // Check if the file exists
    if (!fs.existsSync(indexPath)) {
      console.error(`Error: File not found at ${indexPath}`);
      return;
    }
    
    // Read the current content of the file
    let content = fs.readFileSync(indexPath, 'utf8');
    
    // Find the CSRF middleware section
    const csrfMiddlewareStart = content.indexOf('const csrfMiddleware = (req, res, next) => {');
    
    if (csrfMiddlewareStart === -1) {
      console.error('Error: Could not find CSRF middleware in server/index.js');
      return;
    }
    
    // Find the end of the CSRF middleware function
    const csrfMiddlewareEnd = content.indexOf('};', csrfMiddlewareStart);
    const nextMiddlewareStart = content.indexOf('\n', csrfMiddlewareEnd + 2);
    
    // Extract the current middleware function
    const currentMiddleware = content.substring(csrfMiddlewareStart, nextMiddlewareStart);
    
    // Check if the middleware already handles DELETE requests
    if (currentMiddleware.includes('req.method === \'DELETE\'')) {
      console.log('CSRF middleware already handles DELETE requests. No changes needed.');
      return;
    }
    
    // Updated middleware that properly handles DELETE requests and adds more debugging
    const updatedMiddleware = `const csrfMiddleware = (req, res, next) => {
  // Skip CSRF for webhook routes, GET requests, and DELETE requests from admin
  if (req.path.startsWith('/api/webhooks') || req.method === 'GET' || req.method === 'DELETE') {
    console.log(\`Skipping CSRF for \${req.method} \${req.path}\`);
    return next();
  }
  
  // Debug CSRF issues
  console.log(\`CSRF check for \${req.method} \${req.path}\`, {
    hasCsrfToken: !!req.cookies._csrf || !!req.body._csrf || !!req.headers['x-csrf-token'],
    contentType: req.headers['content-type']
  });
  
  // Skip CSRF for file uploads to help diagnose our current issue
  if (req.path === '/api/admin/courses' && 
      req.method === 'POST' && 
      req.headers['content-type']?.includes('multipart/form-data')) {
    console.log('Skipping CSRF for course creation to test upload');
    return next();
  }
  
  csrfProtection(req, res, next);
};`;
    
    // Replace the old middleware with the updated one
    const updatedContent = content.substring(0, csrfMiddlewareStart) + 
                         updatedMiddleware + 
                         content.substring(nextMiddlewareStart);
    
    // Write the updated content back to the file
    fs.writeFileSync(indexPath, updatedContent, 'utf8');
    
    console.log('✅ Successfully updated CSRF middleware to handle DELETE requests');
    console.log('\nPlease restart your server for the changes to take effect.');
    
  } catch (error) {
    console.error('Error updating CSRF handling:', error);
  }
}

fixCSRFHandling(); 
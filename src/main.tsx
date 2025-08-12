import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { fetchCSRFToken, setupTokenRefresh } from './lib/api'

// Initialize the app with CSRF token fetching
async function initializeApp() {
  try {
    // Fetch initial CSRF token before rendering the app
    await fetchCSRFToken(true);
    
    // Set up automatic CSRF token refresh every 25 minutes
    setupTokenRefresh(25);
    
    // Render the app once we have the initial token
    createRoot(document.getElementById("root")!).render(<App />);
  } catch (error) {
    console.error('Failed to initialize app with CSRF token:', error);
    
    // Render app anyway as a fallback - token will be fetched on first API call
    createRoot(document.getElementById("root")!).render(<App />);
  }
}

// Start initialization
initializeApp();

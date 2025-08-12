import axios from 'axios';

// Create axios instance with default config
export const api = axios.create({
  // Use relative URLs instead of absolute to prevent CORS/connection issues
  baseURL: '',
  withCredentials: true,
  timeout: 15000, // Add 15s timeout to prevent hanging requests
});

// Add CSRF token to requests
let csrfToken = '';
let csrfTokenPromise: Promise<string> | null = null;
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

// Process failed requests queue
const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(promise => {
    if (error) {
      promise.reject(error);
    } else if (token) {
      promise.resolve(token);
    }
  });
  
  failedQueue = [];
};

// Update the meta tag in the DOM with the current CSRF token
const updateCSRFMetaTag = (token: string) => {
  let metaTag = document.querySelector('meta[name="csrf-token"]');
  
  // Create the meta tag if it doesn't exist
  if (!metaTag) {
    metaTag = document.createElement('meta');
    metaTag.setAttribute('name', 'csrf-token');
    document.head.appendChild(metaTag);
  }
  
  // Update the content attribute with the token
  metaTag.setAttribute('content', token);
};

// Fetch CSRF token with caching
export const fetchCSRFToken = async (forceRefresh = false): Promise<string> => {
  // If we're forcing a refresh or don't have a token promise yet
  if (forceRefresh || !csrfTokenPromise) {
    // Clear any existing promise
    csrfTokenPromise = new Promise(async (resolve, reject) => {
      try {
        const response = await api.get('/api/csrf-token');
        csrfToken = response.data.csrfToken || response.data._csrf || '';
        
        // Update the meta tag in the DOM with the new token
        updateCSRFMetaTag(csrfToken);
        
        resolve(csrfToken);
      } catch (error) {
        console.error('Failed to fetch CSRF token:', error);
        csrfTokenPromise = null; // Reset for retry
        reject(error);
      }
    });
  }
  return csrfTokenPromise;
};

// Set up periodic token refresh to prevent token expiration
// Default: refresh every 25 minutes (assuming a 30-minute expiry)
export const setupTokenRefresh = (intervalMinutes = 25) => {
  const intervalMs = intervalMinutes * 60 * 1000;
  
  // Clear any existing intervals
  if (window._csrfRefreshInterval) {
    clearInterval(window._csrfRefreshInterval);
  }
  
  // Set up a new interval for token refresh
  window._csrfRefreshInterval = setInterval(async () => {
    try {
      await fetchCSRFToken(true); // Force refresh
      console.log('CSRF token refreshed successfully');
    } catch (error) {
      console.error('Failed to refresh CSRF token:', error);
    }
  }, intervalMs);
  
  // Clean up on page unload
  window.addEventListener('beforeunload', () => {
    if (window._csrfRefreshInterval) {
      clearInterval(window._csrfRefreshInterval);
    }
  });
};

// Request interceptor to add CSRF token to non-GET requests
api.interceptors.request.use(async (config) => {
  // Add authorization header if token exists in localStorage
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Skip CSRF token for GET requests and CSRF token endpoint
  if (config.method?.toLowerCase() === 'get' || config.url === '/api/csrf-token') {
    return config;
  }

  // Try to get token from meta tag first (for consistency across the app)
  const metaTagToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
  if (metaTagToken) {
    csrfToken = metaTagToken;
  } 
  // If no meta tag or it's empty, fetch a new token
  else if (!csrfToken) {
    try {
      await fetchCSRFToken();
    } catch (error) {
      console.error('Error fetching CSRF token');
    }
  }

  // Add CSRF token to headers if available
  if (csrfToken) {
    // Use both header formats to ensure compatibility
    config.headers['CSRF-Token'] = csrfToken;
    config.headers['x-csrf-token'] = csrfToken;
  }

  return config;
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Handle timeout errors
    if (error.code === 'ECONNABORTED') {
      return Promise.reject({ message: 'Request timed out. Please try again.' });
    }
    
    // Handle network errors
    if (!error.response) {
      return Promise.reject({ message: 'Network error. Please check your connection.' });
    }
    
    // Enhanced CSRF token error handling
    if (error.response.status === 403 && 
        (error.response.data?.message?.includes('CSRF') || 
         error.response.data?.error?.includes('CSRF') ||
         error.response.statusText?.includes('CSRF'))) {
      
      console.log('CSRF token validation failed. Fetching new token...');
      
      // Clear the failed token
      csrfToken = '';
      csrfTokenPromise = null;
      
      try {
        // Get a fresh token
        const newToken = await fetchCSRFToken(true);
        
        // Update the original request with the new token
        originalRequest.headers['CSRF-Token'] = newToken;
        originalRequest.headers['x-csrf-token'] = newToken;
        
        // Retry with the new token
        console.log('Retrying request with new CSRF token');
        return api(originalRequest);
      } catch (tokenError) {
        console.error('Failed to refresh CSRF token after 403 error:', tokenError);
        return Promise.reject({ 
          message: 'Failed to refresh security token. Please reload the page and try again.' 
        });
      }
    }
    
    // Handle expired auth token (401 Unauthorized)
    if (error.response.status === 401 && !originalRequest._retry) {
      // Handle token refresh
      if (isRefreshing) {
        // Add to queue if already refreshing
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            originalRequest.headers['Authorization'] = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch(err => {
            return Promise.reject(err);
          });
      }
      
      originalRequest._retry = true;
      isRefreshing = true;
      
      try {
        // Try to refresh the token
        const refreshResponse = await api.post('/api/auth/refresh-token');
        const { token } = refreshResponse.data;
        
        // Update token in localStorage
        localStorage.setItem('authToken', token);
        
        // Update Authorization header with new token
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        originalRequest.headers['Authorization'] = `Bearer ${token}`;
        
        // Process queue with new token
        processQueue(null, token);
        
        // Retry the original request
        return api(originalRequest);
      } catch (refreshError) {
        // Process queue with error
        processQueue(new Error('Failed to refresh token'));
        
        // Clear auth data
        localStorage.removeItem('authToken');
        
        // Redirect to login page
        window.location.href = '/login';
        
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    
    return Promise.reject(error.response?.data || error);
  }
);

// Auth API
export const authAPI = {
  login: async (email: string, password: string) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      
      // Save auth token in localStorage for API requests
      if (response.data?.data?.token) {
        localStorage.setItem('authToken', response.data.data.token);
      }
      
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  register: async (email: string, password: string) => {
    try {
      const response = await api.post('/api/auth/register', { email, password });
      
      // Save auth token in localStorage for API requests
      if (response.data?.data?.token) {
        localStorage.setItem('authToken', response.data.data.token);
      }
      
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  logout: async () => {
    try {
      const response = await api.post('/api/auth/logout');
      
      // Clear auth token from localStorage
      localStorage.removeItem('authToken');
      
      return response.data;
    } catch (error) {
      // Clear auth token from localStorage even if API call fails
      localStorage.removeItem('authToken');
      throw error;
    }
  },
  
  getCurrentUser: async () => {
    try {
      const response = await api.get('/api/auth/me');
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Payment API
export const paymentAPI = {
  submitPayment: async (formData: FormData) => {
    try {
      const response = await api.post('/api/payments', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  getAllPayments: async () => {
    try {
      const response = await api.get('/api/payments');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  getPendingPayments: async () => {
    try {
      const response = await api.get('/api/payments/pending');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  updatePaymentStatus: async (id: number, status: 'approved' | 'rejected') => {
    try {
      const response = await api.put(`/api/payments/${id}/status`, { status });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Product API
export const productAPI = {
  getProducts: async (type?: 'tool' | 'course') => {
    try {
      const response = await api.get('/api/products', { params: { type } });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  getProductById: async (id: number) => {
    try {
      const response = await api.get(`/api/products/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  getProductBySlug: async (slug: string) => {
    try {
      const response = await api.get(`/api/products/slug/${slug}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Add TypeScript declarations for window object
declare global {
  interface Window {
    _csrfRefreshInterval: NodeJS.Timeout | undefined;
  }
} 
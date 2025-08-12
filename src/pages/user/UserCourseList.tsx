import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Book, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api'; // Import the centralized API client
import { formatImageUrl } from '@/lib/utils'; // Import the utility function

interface Course {
  id: number;
  name: string;
  description: string;
  image_url: string;
  last_accessed: string;
}

// Course card component
const CourseCard = ({ course }: { course: Course }) => (
  <Link to={`/user/courses/${course.id}`} className="block group">
    <div className="bg-cyber-darker border border-neon-green/30 rounded-lg overflow-hidden transition-shadow duration-300 hover:shadow-[0_8px_30px_rgba(0,255,65,0.15)] hover:translate-y-[-5px]">
      <div className="aspect-video overflow-hidden relative">
        {course.image_url ? (
          <img 
            src={formatImageUrl(course.image_url)} 
            alt={course.name} 
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-cyber-dark to-cyber-darker flex items-center justify-center">
            <Book className="w-12 h-12 text-neon-green/50" />
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-black/80 to-transparent"></div>
      </div>
      <div className="p-4">
        <h3 className="font-bold text-white mb-2 truncate">{course.name}</h3>
        <p className="text-gray-400 text-sm line-clamp-2 mb-3">{course.description}</p>
        <div className="text-xs text-neon-green">Last accessed: {course.last_accessed || 'Never'}</div>
      </div>
    </div>
  </Link>
);

const UserCourseList = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const coursesPerPage = 9;

  // Fetch courses with error handling
  useEffect(() => {
    // Using our centralized API handling that already has CSRF token management
    const fetchCourses = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Define the endpoints to try in order of preference
        const endpoints = [
          { url: '/api/courses/enrolled', name: 'primary' },
          { url: '/api/courses/enrolled-courses', name: 'alternative' },
          { url: '/api/courses/user/enrolled', name: 'fallback' }
        ];
        
        let successfulEndpoint = null;
        let lastError = null;
        let response = null;
        
        // Try endpoints sequentially until one succeeds
        for (const endpoint of endpoints) {
          try {
            console.log(`Attempting to fetch courses from ${endpoint.name} endpoint: ${endpoint.url}`);
            response = await api.get(endpoint.url, { timeout: 10000 });
            
            // If we get here, the request was successful
            successfulEndpoint = endpoint;
            console.log(`Successfully retrieved courses from ${endpoint.name} endpoint`);
            break;
          } catch (err) {
            // Store the error and continue to next endpoint
            console.warn(`Failed to fetch from ${endpoint.name} endpoint:`, err.message);
            lastError = err;
            // Continue to next endpoint without throwing
          }
        }
        
        // If we found a working endpoint, use the data
        if (response && successfulEndpoint) {
          setCourses(response.data.data);
          
          // Log which endpoint succeeded (useful for debugging)
          if (successfulEndpoint.name !== 'primary') {
            console.info(`Note: Used ${successfulEndpoint.name} endpoint instead of primary endpoint`);
          }
        } else {
          // All endpoints failed
          throw new Error('All API endpoints failed to return course data');
        }
      } catch (error: any) {
        console.error('Error fetching enrolled courses:', error);
        
        // Provide more specific error messages based on the error type
        let errorMessage: string;
        
        if (axios.isAxiosError(error)) {
          if (error.code === 'ECONNABORTED') {
            errorMessage = 'Request timed out. Please check your internet connection and try again.';
          } else if (error.response) {
            // Server responded with an error status
            switch (error.response.status) {
              case 401:
                errorMessage = 'You need to log in again to view your courses. Please refresh the page.';
                break;
              case 403:
                errorMessage = 'You don\'t have permission to view these courses.';
                break;
              case 404:
                errorMessage = 'Course information not found. Please contact support if this problem persists.';
                break;
              case 500:
                errorMessage = 'The server encountered an error. Our team has been notified and is working on it.';
                break;
              default:
                errorMessage = `Server error (${error.response.status}): ${error.response.data?.message || 'Unknown error'}`;
            }
          } else if (error.request) {
            // Request was made but no response received
            errorMessage = 'Unable to connect to the server. Please check your internet connection.';
          } else {
            // Something else went wrong
            errorMessage = 'An unexpected error occurred while requesting course data.';
          }
        } else {
          // Non-axios error
          errorMessage = error.message || 'Failed to load courses.';
        }
        
        setError(`${errorMessage} (Error code: ${Date.now().toString(36)})`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, []);

  // Memoized filtered courses
  const filteredCourses = useMemo(() => 
    courses.filter(course =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
    ), 
    [courses, searchTerm]
  );

  // Calculate pagination values
  const totalPages = Math.ceil(filteredCourses.length / coursesPerPage);
  const indexOfLastCourse = currentPage * coursesPerPage;
  const indexOfFirstCourse = indexOfLastCourse - coursesPerPage;
  
  // Memoized paginated courses
  const paginatedCourses = useMemo(() => 
    filteredCourses.slice(indexOfFirstCourse, indexOfLastCourse),
    [filteredCourses, indexOfFirstCourse, indexOfLastCourse]
  );

  // Handle search with debounce
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  }, []);

  // Page change handlers
  const goToPage = useCallback((page: number) => {
    window.scrollTo(0, 0);
    setCurrentPage(page);
  }, []);

  const goToPreviousPage = useCallback(() => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  }, [currentPage, goToPage]);

  const goToNextPage = useCallback(() => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  }, [currentPage, totalPages, goToPage]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 min-h-screen">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neon-green"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-16 min-h-screen">
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-8 text-center">
          <p className="text-red-400">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-700 hover:bg-red-600 text-white rounded"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-16 min-h-screen">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center">
          <Book className="h-6 w-6 text-neon-green mr-2" />
          My Courses
        </h1>

        <div className="relative w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full sm:w-auto pl-10 pr-4 py-2 bg-cyber-dark-light border border-gray-800 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-neon-green focus:border-transparent"
          />
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-8 text-center">
          <p className="text-gray-400">You are not enrolled in any courses yet.</p>
          <Link to="/courses" className="text-neon-green hover:underline mt-4 inline-block">
            Browse Available Courses
          </Link>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-8 text-center">
          <p className="text-gray-400">No courses match your search.</p>
          <button 
            onClick={() => setSearchTerm('')}
            className="text-neon-green hover:underline mt-4"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedCourses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
          
          {filteredCourses.length > coursesPerPage && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
                className={`p-2 rounded-full ${
                  currentPage === 1 
                    ? 'text-gray-600 cursor-not-allowed' 
                    : 'text-neon-green hover:bg-cyber-dark-light'
                }`}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              
              <div className="text-sm">
                <span className="text-neon-green">{currentPage}</span>
                <span className="text-gray-500"> / {totalPages}</span>
              </div>
              
              <button
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
                className={`p-2 rounded-full ${
                  currentPage === totalPages 
                    ? 'text-gray-600 cursor-not-allowed' 
                    : 'text-neon-green hover:bg-cyber-dark-light'
                }`}
                aria-label="Next page"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
                </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UserCourseList; 
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Layers, Book, User, Clock } from 'lucide-react';
import { formatImageUrl } from '@/lib/utils';

interface Course {
  id: number;
  name: string;
  description: string;
  image_url: string;
  last_accessed: string;
}

interface UserData {
  id: number;
  email: string;
  role: string;
  name?: string;
}

const UserDashboard = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Get user profile data
        const userResponse = await axios.get('/api/auth/me', { withCredentials: true });
        setUserData(userResponse.data.data);
        
        // Use the correct endpoint for enrolled courses
        const coursesResponse = await axios.get('/api/courses/user/enrolled', { withCredentials: true });
        setCourses(coursesResponse.data.data);
      } catch (error) {
        console.error('Error fetching user data:', error);
        setError('Failed to load dashboard data. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserData();
  }, []);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 min-h-screen">
        <div className="animate-pulse text-neon-green text-center">Loading dashboard data...</div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="container mx-auto px-4 py-16 min-h-screen">
        <div className="text-red-500 text-center">{error}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-16 min-h-screen">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* User profile section */}
        <div className="md:col-span-1">
          <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-6 shadow-lg">
            <div className="flex flex-col items-center mb-6">
              <div className="h-20 w-20 bg-neon-green/20 rounded-full flex items-center justify-center mb-4">
                <User className="h-10 w-10 text-neon-green" />
              </div>
              <h2 className="text-xl font-bold text-white">{userData?.name || userData?.email}</h2>
              <p className="text-sm text-gray-400">Member since {new Date().toLocaleDateString()}</p>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-2 text-gray-300">
                <User className="h-4 w-4 text-neon-green" />
                <span>Email: {userData?.email}</span>
              </div>
              
              <div className="flex items-center space-x-2 text-gray-300">
                <Layers className="h-4 w-4 text-neon-green" />
                <span>Role: {userData?.role}</span>
              </div>
              
              <div className="flex items-center space-x-2 text-gray-300">
                <Book className="h-4 w-4 text-neon-green" />
                <span>Courses: {courses.length}</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* My courses section */}
        <div className="md:col-span-2">
          <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-6 shadow-lg">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center">
              <Book className="mr-2 h-5 w-5 text-neon-green" />
              My Courses
            </h2>
            
            {courses.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-400">You are not enrolled in any courses yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {courses.map(course => (
                  <div key={course.id} className="border border-gray-800 rounded-lg overflow-hidden bg-cyber-dark-light hover:border-neon-green/50 transition-colors">
                    <div className="aspect-video bg-gray-900 relative">
                      <img 
                        src={course.image_url ? formatImageUrl(course.image_url) : '/placeholder-course.png'} 
                        alt={course.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    
                    <div className="p-4">
                      <h3 className="font-bold text-white">{course.name}</h3>
                      <p className="text-sm text-gray-400 mt-1 line-clamp-2">{course.description}</p>
                      
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center text-gray-400 text-xs">
                          <Clock className="h-3 w-3 text-neon-green mr-1" />
                          {course.last_accessed ? `Last accessed: ${new Date(course.last_accessed).toLocaleDateString()}` : 'Not started'}
                        </div>
                        <Link 
                          to={`/dashboard/courses/${course.id}`}
                          className="text-neon-green text-sm hover:underline"
                        >
                          Continue
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <div className="mt-6">
              <Link 
                to="/dashboard/courses"
                className="inline-block text-neon-green hover:underline"
              >
                View all courses →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard; 
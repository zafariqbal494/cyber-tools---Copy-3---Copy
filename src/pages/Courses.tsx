import { useState, useEffect } from 'react';
import CourseCard from '@/components/courses/CourseCard';
import { Input } from "@/components/ui/input";
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { Spinner } from '@/components/ui/spinner';
import { Course } from '@/data/coursesData';

// Define the API Course interface
interface APICourse {
  id: number;
  name: string;
  description?: string;
  short_description?: string;
  price: number;
  image_url?: string;
  type: string;
  slug: string;
  purchases?: number;
  specifications?: string;
  faqs?: string;
}

// Extended Course type with API-specific fields
interface ExtendedCourse extends Omit<Course, 'icon'> {
  icon: string;
  api_id: number;
  image_url?: string;
}

// Map API courses to our frontend course format
const mapApiToCourse = (apiCourse: APICourse): ExtendedCourse => {
  // Create default specifications
  const defaultSpecs = [
    "Professional-grade cybersecurity training",
    "Hands-on practical exercises",
    "Certificate of completion",
    "Community forum access"
  ];
  
  // Parse specifications if available
  let specifications = defaultSpecs;
  if (apiCourse.specifications) {
    try {
      const parsedSpecs = JSON.parse(apiCourse.specifications);
      if (Array.isArray(parsedSpecs) && parsedSpecs.length > 0) {
        specifications = parsedSpecs;
      }
    } catch (e) {
      console.warn(`Failed to parse specifications for course ${apiCourse.id}:`, e);
    }
  }
  
  // Use the appropriate description field
  const fullDescription = apiCourse.description || '';
  const shortDesc = apiCourse.short_description || 
                   (fullDescription ? fullDescription.substring(0, 100) + '...' : 
                   "Learn cybersecurity skills with our professional course");
  
  // Map icon based on course name or use default
  let icon = 'database';
  const courseName = apiCourse.name.toLowerCase();
  if (courseName.includes('network')) icon = 'network';
  else if (courseName.includes('forensic')) icon = 'file-lock';
  else if (courseName.includes('crypto') || courseName.includes('key')) icon = 'key';
  else if (courseName.includes('secure') || courseName.includes('coding')) icon = 'lock';
  else if (courseName.includes('offensive') || courseName.includes('penetration')) icon = 'search';
  
  // Make sure to use the slug for the id to ensure consistent linking
  // If slug doesn't exist, fallback to id (but convert to string)
  return {
    id: apiCourse.slug || apiCourse.id.toString(),
    name: apiCourse.name,
    shortDescription: shortDesc,
    description: fullDescription,
    icon: icon,
    category: 'Cybersecurity',
    purchaseCount: apiCourse.purchases || 0,
    price: parseFloat(apiCourse.price.toString()),
    specifications: specifications,
    // Add API-specific fields that our components might need
    api_id: apiCourse.id,
    image_url: apiCourse.image_url
  };
};

// Update the CourseCard to show IDs when hovering in dev mode (for debugging)
const DebugCourseCard = ({ course }: { course: ExtendedCourse }) => {
  const [showDebug, setShowDebug] = useState(false);
  
  return (
    <div 
      className="relative" 
      onMouseEnter={() => setShowDebug(true)}
      onMouseLeave={() => setShowDebug(false)}
    >
      <CourseCard course={course as any} />
      
      {showDebug && (
        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-80 text-white p-2 text-xs overflow-auto">
          <div><strong>ID:</strong> {course.id}</div>
          <div><strong>API ID:</strong> {course.api_id || 'N/A'}</div>
          <div><strong>URL:</strong> /courses/{course.id}</div>
        </div>
      )}
    </div>
  );
};

const Courses = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [courses, setCourses] = useState<ExtendedCourse[]>([]);
  const [error, setError] = useState('');
  const [showDebug, setShowDebug] = useState(false);
  
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setIsLoading(true);
        console.log('Fetching courses from API');
        
        // Fetch courses from API
        const response = await api.get('/api/courses');
        
        if (response.data && response.data.success && response.data.data) {
          console.log(`API returned ${response.data.data.length} courses`);
          const mappedCourses = response.data.data.map(mapApiToCourse);
          setCourses(mappedCourses);
        } else {
          console.warn('API returned no courses or unsuccessful response');
          setError('No courses are currently available. Please check back later.');
        }
      } catch (err) {
        console.error('Error fetching courses from API:', err);
        setError('Failed to load courses. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchCourses();
  }, []);
  
  const filteredCourses = courses.filter(course => {
    return course.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
           course.shortDescription.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-mono font-bold mb-4">
          Cybersecurity <span className="text-neon-green">Training</span>
        </h1>
        <p className="text-white/70 max-w-2xl mx-auto">
          Master the art of cybersecurity with our professional training courses
          designed for all skill levels from beginners to security experts.
        </p>
        
        {/* Debug toggle (hidden in background, double-click to activate) */}
        <div 
          className="mt-2 opacity-10 hover:opacity-100 transition-opacity cursor-default"
          onDoubleClick={() => setShowDebug(!showDebug)}
        >
          <span className="text-xs text-neon-green">
            {showDebug ? 'Debug Mode ON' : ''}
          </span>
        </div>
      </div>
      
      <div className="mb-8">
        <div className="relative w-full md:w-96 mx-auto">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-white/50" />
          <Input
            type="text"
            placeholder="Search courses..."
            className="pl-10 bg-cyber-light border-neon-green/30 text-white w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Spinner className="h-12 w-12" />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-white/70 mb-2">{error}</p>
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map(course => (
            showDebug ? 
              <DebugCourseCard key={course.id} course={course} /> :
              <CourseCard key={course.id} course={course as any} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-white/70 mb-2">No courses match your search criteria.</p>
          <button 
            className="text-neon-green hover:underline" 
            onClick={() => setSearchTerm('')}
          >
            Clear search
          </button>
        </div>
      )}
    </div>
  );
};

export default Courses;

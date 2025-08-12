import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ArrowLeft } from 'lucide-react';
import CourseDetailContent from '@/components/courses/CourseDetailContent';
import { api } from '../lib/api';
import { parseCurriculum, Module as CurriculumModule } from '@/lib/curriculum-utils';
import { formatImageUrl } from '@/lib/utils';

// Type for course from API
interface ApiCourse {
  id: number;
  name: string;
  description: string;
  short_description?: string;
  price: number;
  slug: string;
  image_url?: string;
  type: string;
  purchases?: number;
  specifications?: string;
  faqs?: string;
  curriculum?: string;  // API always returns string, we parse it later
  last_update?: string;
}

// Type for lesson
interface Lesson {
  title: string;
  durationMinutes: number;
  type: string;
}

// Type for module
interface Module {
  title: string;
  description: string;
  durationMinutes: number;
  lessons: Lesson[];
}

// Type for course for component
interface Course {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  icon: "search" | "network" | "database" | "key" | "lock" | "file-lock";
  price: number;
  category: string;
  purchaseCount: number;
  lastUpdate?: string;
  specifications: string[];
  faqs?: { question: string; answer: string }[];
  curriculum?: CurriculumModule[];
  reviews?: Array<{
    id: number;
    user_name: string;
    user_avatar?: string;
    rating: number;
    content: string;
    created_at: string;
    marked_helpful: boolean;
    helpful_count: number;
  }>;
  image_url?: string;
}

// Default specifications if none are provided
const DEFAULT_SPECIFICATIONS = [
  "Professional-grade cybersecurity training",
  "Hands-on practical exercises",
  "Certificate of completion",
  "Community forum access"
];

// Default FAQs if none are provided
const DEFAULT_FAQS = [
  {
    question: "What will I learn in this course?",
    answer: "You will learn comprehensive cybersecurity skills relevant to the course topic. The course includes both theoretical concepts and practical hands-on exercises."
  },
  {
    question: "Is this course suitable for beginners?",
    answer: "Yes, this course is designed to accommodate learners at various skill levels, from beginners to advanced professionals."
  },
  {
    question: "How long do I have access to the course materials?",
    answer: "You have lifetime access to all course materials after purchase."
  },
  {
    question: "Is there a certificate upon completion?",
    answer: "Yes, you will receive a certificate of completion that you can share on your professional profiles."
  }
];

const CourseDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchCourse = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log(`Fetching course with ID/slug: "${id}"`);
        
        // Try direct API endpoint first
        try {
          const apiUrl = `/api/courses/${encodeURIComponent(id)}`;
          console.log('Attempting to fetch from:', apiUrl);
          
          const response = await api.get<{success: boolean, data: ApiCourse}>(apiUrl);
          
          if (response.data.success && response.data.data) {
            console.log('DEBUG - Full API Response:', response.data);
            console.log('DEBUG - Course data received:', response.data.data);
            const apiCourse = response.data.data;
            
            // Parse specifications if they exist
            let specifications = DEFAULT_SPECIFICATIONS;
            if (apiCourse.specifications) {
              try {
                const parsedSpecs = JSON.parse(apiCourse.specifications);
                if (Array.isArray(parsedSpecs) && parsedSpecs.length > 0) {
                  specifications = parsedSpecs;
                }
              } catch (e) {
                specifications = [apiCourse.specifications];
              }
            }
            
            // Parse curriculum data
            let curriculum = undefined;
            let faqs = DEFAULT_FAQS;
            
            if (apiCourse.curriculum) {
              console.log('DEBUG - Raw curriculum from API:', apiCourse.curriculum);
              console.log('DEBUG - Curriculum type:', typeof apiCourse.curriculum);
              try {
                // Handle both string and object formats
                const curriculumData = typeof apiCourse.curriculum === 'string' 
                  ? JSON.parse(apiCourse.curriculum)
                  : apiCourse.curriculum;
                
                console.log('DEBUG - Processed curriculum data:', curriculumData);
                
                // Validate curriculum structure
                const hasValidStructure = Array.isArray(curriculumData) && curriculumData.length > 0 && curriculumData.every(module => 
                  module &&
                  typeof module === 'object' &&
                  typeof module.title === 'string' && 
                  typeof module.description === 'string' &&
                  typeof module.durationMinutes === 'number' && 
                  Array.isArray(module.lessons) &&
                  module.lessons.length > 0 &&
                  module.lessons.every((lesson) => 
                    lesson &&
                    typeof lesson === 'object' &&
                    typeof lesson.title === 'string' &&
                    typeof lesson.durationMinutes === 'number' &&
                    typeof lesson.type === 'string'
                  )
                );
                
                if (hasValidStructure) {
                  curriculum = curriculumData;
                  console.log('DEBUG - Valid curriculum structure:', curriculum);
                } else {
                  console.warn('DEBUG - Invalid curriculum structure:', curriculumData);
                  curriculum = undefined;
                }
              } catch (e) {
                console.error('DEBUG - Failed to parse curriculum:', e);
                curriculum = undefined;
              }
            } else {
              console.warn('DEBUG - No curriculum data in API response');
            }
            
            // If no curriculum exists, try to use FAQs as curriculum
            if (!curriculum && apiCourse.faqs) {
              try {
                const parsedFaqs = JSON.parse(apiCourse.faqs);
                if (Array.isArray(parsedFaqs) && parsedFaqs.length > 0) {
                  faqs = parsedFaqs;
                }
              } catch (e) {
                console.error('Failed to parse FAQs:', e);
                faqs = [{ question: "Course Information", answer: apiCourse.faqs }];
              }
            }
            
            // Map icon based on course name
            let icon: "search" | "network" | "database" | "key" | "lock" | "file-lock" = "database";
            const courseName = apiCourse.name.toLowerCase();
            
            if (courseName.includes('network')) {
              icon = 'network';
            } else if (courseName.includes('security') || courseName.includes('defense')) {
              icon = 'lock';
            } else if (courseName.includes('data') || courseName.includes('cloud')) {
              icon = 'database';
            } else if (courseName.includes('crypto')) {
              icon = 'key';
            } else if (courseName.includes('forensic') || courseName.includes('analysis')) {
              icon = 'search';
            }
            
            setCourse({
              id: apiCourse.id.toString(),
              name: apiCourse.name,
              description: apiCourse.description,
              shortDescription: apiCourse.short_description || '',
              icon,
              category: 'Security',
              purchaseCount: apiCourse.purchases || 0,
              lastUpdate: apiCourse.last_update || undefined,
              price: apiCourse.price,
              specifications,
              faqs,
              curriculum,
              image_url: apiCourse.image_url ? formatImageUrl(apiCourse.image_url) : undefined
            });
            
            // Fetch course reviews
            try {
              const reviewsResponse = await api.get(`/api/courses/${apiCourse.id}/reviews/public`);
              if (reviewsResponse.data.success) {
                // Add reviews to course data
                setCourse(prevCourse => ({
                  ...prevCourse,
                  reviews: reviewsResponse.data.data || []
                }));
              }
            } catch (reviewError) {
              console.warn('Failed to load reviews, but continuing with course display:', reviewError);
            }
            
            return;
          } else {
            throw new Error('No course data found');
          }
        } catch (apiError: any) {
          console.error('API error details:', {
            response: apiError.response?.data,
            status: apiError.response?.status,
            statusText: apiError.response?.statusText,
            message: apiError.message,
            url: apiError.config?.url,
            fullError: apiError
          });
          
          // Try fallback approach
          console.warn('Course not found by direct lookup, trying alternative approach...');
          
          // Try to get all courses
          const coursesResponse = await api.get<{success: boolean, data: ApiCourse[]}>('/api/courses');
          if (coursesResponse.data.success && coursesResponse.data.data && coursesResponse.data.data.length > 0) {
            const courses = coursesResponse.data.data;
            
            const matchedCourse = courses.find(c => 
              c.id.toString() === id || 
              (c.slug && c.slug.toLowerCase() === id?.toLowerCase()) ||
              c.name.toLowerCase().includes(id?.toLowerCase() || '') ||
              (id?.replace(/-/g, ' ') && c.name.toLowerCase().includes(id.replace(/-/g, ' ').toLowerCase()))
            );
            
            if (matchedCourse) {
              if (matchedCourse.slug && matchedCourse.slug !== id) {
                navigate(`/courses/${matchedCourse.slug}`, { replace: true });
                return;
              }
              
              const apiCourse = matchedCourse;
              
              // Parse specifications if they exist
              let specifications = DEFAULT_SPECIFICATIONS;
              if (apiCourse.specifications) {
                try {
                  const parsedSpecs = JSON.parse(apiCourse.specifications);
                  if (Array.isArray(parsedSpecs) && parsedSpecs.length > 0) {
                    specifications = parsedSpecs;
                  }
                } catch (e) {
                  specifications = [apiCourse.specifications];
                }
              }
              
              // Parse curriculum data
              let curriculum = undefined;
              let faqs = DEFAULT_FAQS;
              
              if (apiCourse.curriculum) {
                try {
                  curriculum = JSON.parse(apiCourse.curriculum);
                  console.log('Parsed curriculum:', curriculum);
                } catch (e) {
                  console.error('Failed to parse curriculum:', e);
                }
              }
              
              // If no curriculum exists, try to use FAQs as curriculum
              if (!curriculum && apiCourse.faqs) {
                try {
                  const parsedFaqs = JSON.parse(apiCourse.faqs);
                  if (Array.isArray(parsedFaqs) && parsedFaqs.length > 0) {
                    // Convert legacy FAQ format to curriculum format
                    curriculum = parsedFaqs.map((faq, index) => ({
                      title: faq.question,
                      description: faq.answer,
                      durationMinutes: 45, // Default duration
                      lessons: [
                        {
                          title: "Introduction",
                          durationMinutes: 15,
                          type: "video"
                        },
                        {
                          title: "Main Content",
                          durationMinutes: 20,
                          type: "video"
                        },
                        {
                          title: "Practice",
                          durationMinutes: 10,
                          type: "exercise"
                        }
                      ]
                    }));
                    
                    // Store original FAQs separately
                    faqs = parsedFaqs;
                  }
                } catch (e) {
                  console.error('Failed to parse FAQs as curriculum:', e);
                  faqs = [{ question: "Course Information", answer: apiCourse.faqs }];
                }
              }
              
              // Map icon based on course name
              let icon: "search" | "network" | "database" | "key" | "lock" | "file-lock" = "database";
              const courseName = apiCourse.name.toLowerCase();
              
              if (courseName.includes('network')) {
                icon = 'network';
              } else if (courseName.includes('security') || courseName.includes('defense')) {
                icon = 'lock';
              } else if (courseName.includes('data') || courseName.includes('cloud')) {
                icon = 'database';
              } else if (courseName.includes('crypto')) {
                icon = 'key';
              } else if (courseName.includes('forensic') || courseName.includes('analysis')) {
                icon = 'search';
              }
              
              setCourse({
                id: apiCourse.slug || apiCourse.id.toString(),
                name: apiCourse.name,
                description: apiCourse.description || "",
                shortDescription: apiCourse.short_description || 
                                 (apiCourse.description ? apiCourse.description.substring(0, 100) + '...' : ''),
                icon,
                price: parseFloat(apiCourse.price.toString()),
                category: 'Cybersecurity',
                purchaseCount: apiCourse.purchases || 0,
                lastUpdate: apiCourse.last_update || undefined,
                specifications,
                faqs,
                curriculum,
                image_url: apiCourse.image_url ? formatImageUrl(apiCourse.image_url) : undefined
              });
              
              // Fetch course reviews
              try {
                const reviewsResponse = await api.get(`/api/courses/${apiCourse.id}/reviews/public`);
                if (reviewsResponse.data.success) {
                  // Add reviews to course data
                  setCourse(prevCourse => ({
                    ...prevCourse,
                    reviews: reviewsResponse.data.data || []
                  }));
                }
              } catch (reviewError) {
                console.warn('Failed to load reviews, but continuing with course display:', reviewError);
              }
              
              return;
            }
          }
          
          // If we get here, no course was found
          setError('Course not found');
        }
      } catch (err: any) {
        console.error('Error in course detail page:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load course data');
      } finally {
        setLoading(false);
      }
    };
    
    if (id) {
      fetchCourse();
    }
  }, [id, navigate]);
  
  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neon-green mx-auto"></div>
      </div>
    );
  }
  
  if (error || !course) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-mono mb-6">Course not found</h1>
        <p className="text-gray-400 mb-8">
          The course you're looking for could not be found. It may have been removed or renamed.
        </p>
        <Button variant="outline" className="btn-cyber" onClick={() => navigate('/courses')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Courses
        </Button>
      </div>
    );
  }

  return <CourseDetailContent course={course} />;
};

export default CourseDetailPage;

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Bitcoin, Database, Search, Key, Lock, FileText, Network, Shield, HelpCircle, ChevronRight, Book, Laptop, Clock, Code, Zap, Video, Check, Calendar, Star, ThumbsUp, Send } from 'lucide-react';
import PaymentModal from '@/components/tools/PaymentModal';
import { useIsMobile } from '@/hooks/use-mobile';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { Module as CurriculumModule, Lesson as CurriculumLesson } from '@/lib/curriculum-utils';
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import StarRating from '@/components/ui/StarRating';
import { formatImageUrl } from "@/lib/utils";

// Interfaces for review feature
interface Review {
  id: number;
  user_name: string;
  user_avatar?: string;
  rating: number;
  content: string;
  created_at: string;
  marked_helpful: boolean;
  helpful_count: number;
}

// Update the Course interface to use imported types and include reviews
interface Course {
  id: string;
  name: string;
  shortDescription: string;
  description: string;
  icon: 'network' | 'database' | 'search' | 'key' | 'lock' | 'file-lock';
  category: string;
  purchaseCount: number;
  price: number;
  lastUpdate?: string;
  specifications: string[];
  faqs?: { question: string; answer: string }[];
  curriculum?: CurriculumModule[];
  reviews?: Review[];
  image_url?: string;
}

interface CourseDetailContentProps {
  course: Course;
}
const CourseDetailContent = ({
  course
}: CourseDetailContentProps) => {
  const navigate = useNavigate();
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const isMobile = useIsMobile();
  const [isScrolled, setIsScrolled] = useState(false);
  const [openItem, setOpenItem] = useState<string | undefined>(undefined);
  
  // Review State variables
  const [newReview, setNewReview] = useState('');
  const [userRating, setUserRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEnrollmentModalOpen, setIsEnrollmentModalOpen] = useState(false);
  
  // Format date for reviews
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    
    // Check if the date is valid
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }
    
    // Check if it's today
    if (date.toDateString() === now.toDateString()) {
      return 'Today';
    }
    
    // Check if it's yesterday
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    
    // Return formatted date
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  // Review Statistics
  const reviewStats = useMemo(() => {
    const stats = {
      total: course.reviews?.length || 0,
      average: 0,
      distribution: [0, 0, 0, 0, 0] // 5 stars to 1 star
    };
    
    if (course.reviews && course.reviews.length > 0) {
      let sum = 0;
      course.reviews.forEach(review => {
        sum += review.rating;
        if (review.rating >= 1 && review.rating <= 5) {
          stats.distribution[5 - review.rating]++;
        }
      });
      stats.average = sum / course.reviews.length;
    }
    
    return stats;
  }, [course.reviews]);
  
  // Handle review submit attempt
  const handleReviewSubmit = () => {
    if (!newReview.trim() && userRating === 0) return;
    
    // Show enrollment modal instead of submitting
    setIsEnrollmentModalOpen(true);
  };
  
  // Split reviews into chunks for display
  const reviewChunks = useCallback(() => {
    if (!course.reviews) return [];
    
    const chunkSize = 3;
    const result = [];
    for (let i = 0; i < course.reviews.length; i += chunkSize) {
      result.push(course.reviews.slice(i, i + chunkSize));
    }
    return result;
  }, [course.reviews]);
  
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  const getIcon = () => {
    switch (course.icon) {
      case 'network':
        return <Network className="h-10 w-10 text-neon-green" />;
      case 'database':
        return <Database className="h-10 w-10 text-neon-green" />;
      case 'search':
        return <Search className="h-10 w-10 text-neon-green" />;
      case 'key':
        return <Key className="h-10 w-10 text-neon-green" />;
      case 'lock':
        return <Lock className="h-10 w-10 text-neon-green" />;
      case 'file-lock':
        return <FileText className="h-10 w-10 text-neon-green" />;
      default:
        return <Database className="h-10 w-10 text-neon-green" />;
    }
  };

  // Function to parse and get curriculum data
  const getCurriculumData = () => {
    // Debug logs to see what data we're receiving
    console.log('DEBUG - Course object:', course);
    console.log('DEBUG - Raw curriculum:', course.curriculum);
    console.log('DEBUG - Curriculum type:', typeof course.curriculum);
    
    // Check if enhanced curriculum is available (ensure it's an array with content)
    if (course.curriculum && Array.isArray(course.curriculum) && course.curriculum.length > 0) {
      console.log('DEBUG - Curriculum is an array with length:', course.curriculum.length);
      
      // Log each module's structure
      course.curriculum.forEach((module, index) => {
        console.log(`DEBUG - Module ${index} structure:`, {
          hasTitle: typeof module?.title === 'string',
          titleValue: module?.title,
          hasDescription: typeof module?.description === 'string',
          descriptionValue: module?.description,
          hasDurationMinutes: typeof module?.durationMinutes === 'number',
          durationValue: module?.durationMinutes,
          hasLessons: Array.isArray(module?.lessons),
          lessonsLength: module?.lessons?.length
        });
        
        if (Array.isArray(module?.lessons)) {
          module.lessons.forEach((lesson, lessonIndex) => {
            console.log(`DEBUG - Module ${index} Lesson ${lessonIndex} structure:`, {
              hasTitle: typeof lesson?.title === 'string',
              titleValue: lesson?.title,
              hasDurationMinutes: typeof lesson?.durationMinutes === 'number',
              durationValue: lesson?.durationMinutes,
              hasType: typeof lesson?.type === 'string',
              typeValue: lesson?.type
            });
          });
        }
      });
      
      // Additional validation check on the curriculum structure
      const hasValidStructure = course.curriculum.every(module => {
        if (!module || typeof module !== 'object') {
          console.warn('DEBUG - Invalid module:', module);
          return false;
        }
        
        const moduleValid = 
          typeof module.title === 'string' && 
          typeof module.description === 'string' &&
          typeof module.durationMinutes === 'number' && 
          Array.isArray(module.lessons) &&
          module.lessons.length > 0;
        
        if (!moduleValid) {
          console.warn('DEBUG - Invalid module structure:', {
            module,
            hasTitle: typeof module.title === 'string',
            hasDescription: typeof module.description === 'string',
            hasDuration: typeof module.durationMinutes === 'number',
            hasLessons: Array.isArray(module.lessons),
            lessonsLength: module.lessons?.length
          });
          return false;
        }
        
        const lessonsValid = module.lessons.every(lesson => {
          if (!lesson || typeof lesson !== 'object') {
            console.warn('DEBUG - Invalid lesson:', lesson);
            return false;
          }
          
          const lessonValid = 
            typeof lesson.title === 'string' && 
            typeof lesson.durationMinutes === 'number' &&
            typeof lesson.type === 'string';
          
          if (!lessonValid) {
            console.warn('DEBUG - Invalid lesson structure:', {
              lesson,
              hasTitle: typeof lesson.title === 'string',
              hasDuration: typeof lesson.durationMinutes === 'number',
              hasType: typeof lesson.type === 'string'
            });
          }
          return lessonValid;
        });
        
        return moduleValid && lessonsValid;
      });
      
      if (hasValidStructure) {
        console.log('DEBUG - Using enhanced curriculum format:', course.curriculum);
        return {
          useEnhanced: true,
          modules: course.curriculum
        };
      } else {
        console.warn('DEBUG - Curriculum data failed validation');
      }
    } else {
      console.warn('DEBUG - Curriculum is not a valid array:', course.curriculum);
    }
    
    console.warn('No valid curriculum data found, falling back to FAQs');
    return {
      useEnhanced: false,
      modules: course.faqs || []
    };
  };
  
  const curriculumData = getCurriculumData();

  return <div className="container mx-auto px-2 pt-0 pb-6 md:pt-6 md:pb-10">
      <Button variant="ghost" className="mb-1 md:mb-5 py-0.5 px-1 md:py-2 md:px-4 text-white/70 hover:text-white hover:bg-cyber-light text-xs md:text-sm" onClick={() => navigate('/courses')}>
        <ArrowLeft className="mr-1 h-3 w-3 md:h-3.5 md:w-3.5" />
        Back to courses
      </Button>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 md:gap-8 mt-0">
        <div className="lg:col-span-2">
          <div className="flex flex-col md:flex-row items-start gap-2 mb-2 md:mb-5">
            {course.image_url ? (
              <div className="w-full h-auto md:w-72 md:h-40 overflow-hidden rounded border border-neon-green/30 bg-cyber-dark-light flex items-center justify-center">
                <img 
                  src={course.image_url} 
                  alt={course.name} 
                  className="w-full h-full object-fill md:object-fill py-0"
                />
              </div>
            ) : (
            <div className="bg-cyber-light p-3 md:p-4 rounded-md border border-neon-green/30 w-16 h-16 md:w-auto md:h-auto flex items-center justify-center">
              {getIcon()}
            </div>
            )}
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-mono font-bold mb-3">{course.name}</h1>
              {course.lastUpdate && (
                <div className="inline-flex items-center backdrop-filter backdrop-blur-md bg-gradient-to-r from-neon-green/5 to-black/30 border-l-[3px] border-neon-green rounded-md px-4 py-2 shadow-md shadow-neon-green/5 hover:shadow-neon-green/15 transition-all duration-300 hover:translate-x-0.5 group animate-fadeIn relative">
                  <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-8 bg-neon-green/50 rounded-full blur-sm"></div>
                  <div className="bg-neon-green/15 rounded-full p-1.5 mr-3">
                    <Calendar className="h-4 w-4 text-neon-green group-hover:text-neon-green transition-colors duration-300" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[15px] font-semibold text-white leading-tight mb-0.5">
                      {new Date(course.lastUpdate).toLocaleDateString('en-US', {
                        day: 'numeric',
                        month: 'long'
                      })}
                    </span>
                    <span className="text-[11px] text-neon-green uppercase tracking-widest font-medium">Recently Updated</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Mobile Payment Summary */}
          {isMobile && <div className="cyber-border bg-cyber-light p-4 mb-6 rounded-lg">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-xl font-mono font-bold">${course.price}</h3>
                <span className="text-xs font-mono text-neon-green bg-cyber-dark/80 px-2 py-1 border border-neon-green/40 rounded">
                  {course.purchaseCount.toLocaleString()} Purchases
                </span>
              </div>
              <p className="text-white/60 mb-4 text-sm">One-time purchase</p>
              
              <Button className="btn-cyber w-full py-4 md:py-5 flex items-center justify-center gap-2 text-base" onClick={() => setIsPaymentModalOpen(true)}>
                <Bitcoin className="h-5 w-5" />
                Pay with Bitcoin
              </Button>
              
              <div className="flex flex-wrap gap-2 mt-4">
                <div className="flex items-center gap-2 bg-cyber-dark/60 p-2 rounded flex-1">
                  <Lock className="text-neon-green h-4 w-4 flex-shrink-0" />
                  <p className="text-white/80 text-xs">Secure Transaction</p>
                </div>
                <div className="flex items-center gap-2 bg-cyber-dark/60 p-2 rounded flex-1">
                  <Shield className="text-neon-green h-4 w-4 flex-shrink-0" />
                  <p className="text-white/80 text-xs">Lifetime Access</p>
                </div>
              </div>
            </div>}
          
          <p className="text-white/80 mb-5 md:mb-6 text-base md:text-lg">{course.description}</p>
          
          <h2 className="text-lg md:text-xl font-mono font-semibold mb-3 md:mb-4">Specifications:</h2>
          <ul className="space-y-2 mb-6 md:mb-8">
            {course.specifications.map((spec, index) => <li key={index} className="flex items-center gap-2">
                <div className="h-2 w-2 bg-neon-green rounded-full" />
                <span className="text-white/80 text-sm md:text-base">{spec}</span>
              </li>)}
          </ul>
          
          {/* Course Curriculum Section */}
          <div className="mt-4 md:mt-8 mb-3 md:mb-8">
            <div className="bg-cyber-darker relative p-0 rounded-xl overflow-hidden border border-neon-green/30">
              {/* Header Banner */}
              <div className="bg-gradient-to-r from-cyber-light to-cyber-darker relative overflow-hidden">
                <div className="absolute inset-0" style={{ 
                  backgroundImage: 'radial-gradient(circle at 20% 150%, rgba(0, 255, 170, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% -20%, rgba(0, 255, 170, 0.15) 0%, transparent 55%)',
                  mixBlendMode: 'overlay'
                }}></div>
                
                <div className="relative p-4 md:p-6 flex items-start">
                  <div className="flex items-center">
                    <div className="bg-neon-green/10 p-2 md:p-3 rounded-lg border border-neon-green/30 mr-3 md:mr-4">
                      <Book className="h-5 w-5 md:h-8 md:w-8 text-neon-green" />
                    </div>
                    <div>
                      <h2 className="text-lg md:text-2xl font-mono font-bold text-white">Course Modules</h2>
                      <p className="text-xs md:text-sm text-white/60">Master the complete cybersecurity curriculum</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Modules List */}
              <div className="px-3 md:px-6 divide-y divide-neon-green/10">
                {curriculumData.useEnhanced ? (
                  // Rendering the enhanced curriculum format
                  curriculumData.modules.map((module, moduleIndex) => (
                    <div key={moduleIndex} className="py-3 md:py-5">
                      <div 
                        className={cn(
                          "flex items-center justify-between cursor-pointer py-2 md:py-3 px-2 md:px-4",
                          "hover:bg-neon-green/5 rounded-lg transition-colors duration-200",
                          openItem === `item-${moduleIndex}` ? "bg-neon-green/10" : ""
                        )}
                        onClick={() => setOpenItem(openItem === `item-${moduleIndex}` ? undefined : `item-${moduleIndex}`)}
                      >
                        <div className="flex items-center w-full">
                          <div className={cn(
                            "relative flex items-center justify-center w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-xl mr-2 md:mr-4", 
                            "border-2 border-neon-green/50 bg-cyber-light/30 text-neon-green font-mono font-bold text-sm md:text-base"
                          )}>
                            {moduleIndex + 1}
                            <div className="absolute -right-1 -top-1 w-3 h-3 md:w-5 md:h-5 bg-neon-green rounded-full flex items-center justify-center text-black text-[8px] md:text-xs">
                              <Lock className="w-2 h-2 md:w-3 md:h-3" />
                            </div>
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <h3 className={cn(
                              "font-mono text-sm md:text-lg mb-0.5 md:mb-1 transition-colors duration-200 truncate",
                              openItem === `item-${moduleIndex}` ? "text-neon-green" : "text-white"
                            )}>{module.title}</h3>
                            <div className="flex items-center text-[10px] md:text-xs text-white/60">
                              <div className="flex items-center mr-3 md:mr-4">
                                <Video className="w-2.5 h-2.5 md:w-3 md:h-3 mr-1" />
                                <span>{module.lessons.length} Lessons</span>
                              </div>
                              <div className="flex items-center">
                                <Clock className="w-2.5 h-2.5 md:w-3 md:h-3 mr-1" />
                                <span>{module.durationMinutes} min total</span>
                              </div>
                            </div>
                          </div>
                          
                          <ChevronRight className={cn(
                            "w-4 h-4 md:w-5 md:h-5 text-white/60 transition-transform duration-200 flex-shrink-0 ml-2",
                            openItem === `item-${moduleIndex}` ? "rotate-90 text-neon-green" : ""
                          )} />
                        </div>
                      </div>
                      
                      {openItem === `item-${moduleIndex}` && (
                        <div className="mt-2 md:mt-3 space-y-3 md:space-y-4 text-white/80 px-1 md:px-4">
                          <div className="border-l-2 border-neon-green ml-1 md:ml-8">
                            <p className="text-xs md:text-sm pl-2 md:pl-4">{module.description}</p>
                            
                            <div className="space-y-2 md:space-y-3 pl-2 md:pl-4">
                              {module.lessons.map((lesson, lessonIndex) => (
                                <div key={lessonIndex} className="flex items-center justify-between bg-cyber-dark/40 p-2 md:p-3 rounded-lg hover:bg-cyber-dark/60 transition-colors duration-200">
                                  <div className="flex items-center flex-1 min-w-0">
                                    <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-cyber-darker flex items-center justify-center mr-2 md:mr-3 flex-shrink-0">
                                      <Zap className="w-2.5 h-2.5 md:w-3 md:h-3 text-neon-green" />
                                    </div>
                                    <span className="text-xs md:text-sm truncate">{lesson.title}</span>
                                  </div>
                                  <div className="flex items-center text-white/60 text-[10px] md:text-xs ml-2 flex-shrink-0">
                                    <Clock className="w-2.5 h-2.5 md:w-3 md:h-3 mr-1 text-neon-green" />
                                    <span>{lesson.durationMinutes} min</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  // Rendering the legacy format from faqs field
                  (course.faqs || []).map((module, moduleIndex) => (
                    <div key={moduleIndex} className="py-3 md:py-5">
                      <div 
                        className={cn(
                          "flex items-center justify-between cursor-pointer py-2 md:py-3 px-2 md:px-4",
                          "hover:bg-neon-green/5 rounded-lg transition-colors duration-200",
                          openItem === `item-${moduleIndex}` ? "bg-neon-green/10" : ""
                        )}
                        onClick={() => setOpenItem(openItem === `item-${moduleIndex}` ? undefined : `item-${moduleIndex}`)}
                      >
                        <div className="flex items-center w-full">
                          <div className={cn(
                            "relative flex items-center justify-center w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-xl mr-2 md:mr-4", 
                            "border-2 border-neon-green/50 bg-cyber-light/30 text-neon-green font-mono font-bold text-sm md:text-base"
                          )}>
                            {moduleIndex + 1}
                            <div className="absolute -right-1 -top-1 w-3 h-3 md:w-5 md:h-5 bg-neon-green rounded-full flex items-center justify-center text-black text-[8px] md:text-xs">
                              <Lock className="w-2 h-2 md:w-3 md:h-3" />
                            </div>
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <h3 className={cn(
                              "font-mono text-sm md:text-lg mb-0.5 md:mb-1 transition-colors duration-200 truncate",
                              openItem === `item-${moduleIndex}` ? "text-neon-green" : "text-white"
                            )}>{module.question}</h3>
                            <div className="flex items-center text-[10px] md:text-xs text-white/60">
                              <div className="flex items-center mr-3 md:mr-4">
                                <Video className="w-2.5 h-2.5 md:w-3 md:h-3 mr-1" />
                                <span>5 Lessons</span>
                              </div>
                              <div className="flex items-center">
                                <Clock className="w-2.5 h-2.5 md:w-3 md:h-3 mr-1" />
                                <span>45 min total</span>
                              </div>
                            </div>
                          </div>
                          
                          <ChevronRight className={cn(
                            "w-4 h-4 md:w-5 md:h-5 text-white/60 transition-transform duration-200 flex-shrink-0 ml-2",
                            openItem === `item-${moduleIndex}` ? "rotate-90 text-neon-green" : ""
                          )} />
                        </div>
                      </div>
                      
                      {openItem === `item-${moduleIndex}` && (
                        <div className="mt-2 md:mt-3 space-y-3 md:space-y-4 text-white/80 px-1 md:px-4">
                          <div className="border-l-2 border-neon-green ml-1 md:ml-8">
                            <p className="text-xs md:text-sm pl-2 md:pl-4">{module.answer}</p>
                            
                            <div className="space-y-2 md:space-y-3 pl-2 md:pl-4">
                              {[1, 2, 3].map((lesson) => (
                                <div key={lesson} className="flex items-center justify-between bg-cyber-dark/40 p-2 md:p-3 rounded-lg hover:bg-cyber-dark/60 transition-colors duration-200">
                                  <div className="flex items-center flex-1 min-w-0">
                                    <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-cyber-darker flex items-center justify-center mr-2 md:mr-3 flex-shrink-0">
                                      <Zap className="w-2.5 h-2.5 md:w-3 md:h-3 text-neon-green" />
                                    </div>
                                    <span className="text-xs md:text-sm truncate">Lesson {lesson}: Advanced Techniques</span>
                                  </div>
                                  <div className="flex items-center text-white/60 text-[10px] md:text-xs ml-2 flex-shrink-0">
                                    <Clock className="w-2.5 h-2.5 md:w-3 md:h-3 mr-1 text-neon-green" />
                                    <span>15 min</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
              
              {/* Footer */}
              <div className="p-4 md:p-6 bg-gradient-to-b from-transparent to-cyber-darker/50">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                  <div className="bg-cyber-dark/40 p-2 md:p-3 rounded-lg flex items-center">
                    <Check className="h-3 w-3 md:h-4 md:w-4 text-neon-green mr-1.5 md:mr-2 flex-shrink-0" />
                    <span className="text-white/70 text-[10px] md:text-xs">HD Video Lessons</span>
                  </div>
                  <div className="bg-cyber-dark/40 p-2 md:p-3 rounded-lg flex items-center">
                    <Check className="h-3 w-3 md:h-4 md:w-4 text-neon-green mr-1.5 md:mr-2 flex-shrink-0" />
                    <span className="text-white/70 text-[10px] md:text-xs">Practical Examples</span>
                  </div>
                  <div className="bg-cyber-dark/40 p-2 md:p-3 rounded-lg flex items-center">
                    <Check className="h-3 w-3 md:h-4 md:w-4 text-neon-green mr-1.5 md:mr-2 flex-shrink-0" />
                    <span className="text-white/70 text-[10px] md:text-xs">Downloadable Resources</span>
                  </div>
                  <div className="bg-cyber-dark/40 p-2 md:p-3 rounded-lg flex items-center">
                    <Check className="h-3 w-3 md:h-4 md:w-4 text-neon-green mr-1.5 md:mr-2 flex-shrink-0" />
                    <span className="text-white/70 text-[10px] md:text-xs">24/7 Support</span>
                  </div>
                </div>
                
                <div className="mt-4 text-center text-white/60 text-[10px] md:text-xs">
                  For any questions, contact us on Telegram{' '}
                  <a href="https://t.me/CyberTraining" target="_blank" rel="noopener noreferrer" className="text-neon-green hover:underline">
                  t.me/CyberTraining
                </a>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Desktop payment card */}
        {!isMobile && <div className="lg:col-span-1 mt-2 md:mt-10">
            <div className="cyber-border bg-cyber-light p-5 sticky top-24 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-2xl font-mono font-bold">${course.price}</h3>
                <span className="text-sm font-mono text-neon-green bg-cyber-dark/80 px-2 py-1 border border-neon-green/40 rounded">
                  {course.purchaseCount.toLocaleString()} Purchases
                </span>
              </div>
              <p className="text-white/60 mb-4">One-time purchase</p>
              
              <Button className="btn-cyber w-full py-4 flex items-center justify-center gap-2 text-lg" onClick={() => setIsPaymentModalOpen(true)}>
                <Bitcoin className="h-5 w-5" />
                Pay with Bitcoin
              </Button>
              
              <Separator className="my-4 bg-white/10" />
              
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="text-neon-green h-5 w-5" />
                  <p className="text-white/80 text-sm">Secure Transaction</p>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="text-neon-green h-5 w-5" />
                  <p className="text-white/80 text-sm">Lifetime Access</p>
                </div>
              </div>
            </div>
          </div>}
      </div>
      
      {/* Reviews Section - Moved below both course content and payment card */}
      <div className="mt-4 md:mt-10">
        
        
        <div className="mb-3 sm:mb-4 bg-cyber-darker p-3 sm:p-4 rounded-lg border border-neon-green/20 shadow-md relative overflow-hidden">
          <div className="relative">
            {/* Show course rating stats */}
            {course.reviews && course.reviews.length > 0 && (
              <div className="mb-6">
                <h3 className="flex items-center pl-2 mb-2">
                  <div className="w-1 h-8 bg-gradient-to-b from-neon-green to-blue-500 rounded-full mr-3"></div>
                  <span className="bg-gradient-to-r from-neon-green to-blue-400 bg-clip-text text-transparent font-bold tracking-wider uppercase text-2xl font-mono">Course Rating</span>
                </h3>
                              <div className="bg-cyber-darker rounded-lg p-3 border border-neon-green/30 shadow-[0_0_15px_rgba(0,255,65,0.15)] relative overflow-hidden">
                  <div className="absolute inset-0 opacity-20" style={{ 
                    backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(0, 255, 170, 0.4) 0%, transparent 60%)',
                    mixBlendMode: 'overlay'
                  }}></div>
                  <div className="flex items-center gap-6 relative z-10">
                    <div className="flex flex-col items-center">
                      <div className="text-5xl font-bold text-white font-mono relative">
                        {reviewStats.average.toFixed(1)}
                        <div className="absolute -inset-1 bg-neon-green/20 blur-md -z-10 rounded-lg"></div>
                      </div>
                      <div className="mt-1 flex justify-center w-full">
                        <StarRating rating={Math.round(reviewStats.average)} size="md" />
                      </div>
                      <div className="text-sm text-neon-green/80 mt-1 font-mono">({reviewStats.total.toLocaleString()})</div>
                    </div>
                    
                    <div className="flex-1 w-full">
                      {[5, 4, 3, 2, 1].map(star => (
                        <div key={star} className="flex items-center gap-2 mb-1.5 last:mb-0">
                          <div className="flex items-center w-4">
                            <span className="text-xs text-neon-green font-mono">{star}</span>
                          </div>
                          <div className="flex-1 bg-cyber-dark h-1.5 rounded-sm overflow-hidden border border-neon-green/20">
                            <div
                              className="bg-neon-green h-full relative"
                              style={{
                                width: reviewStats.total ? `${(reviewStats.distribution[5 - star] / reviewStats.total) * 100}%` : '0%',
                                boxShadow: '0 0 10px rgba(0, 255, 65, 0.5)'
                              }}
                            >
                              <div className="absolute top-0 right-0 h-full w-1 bg-white/50"></div>
                          </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div className="mb-3 flex">
              <div className="min-h-[55px] w-1.5 bg-gradient-to-b from-neon-green via-cyan-400 to-blue-500 rounded-full mr-3"></div>
              <div className="flex flex-col">
                <span className="bg-gradient-to-r from-neon-green to-blue-400 bg-clip-text text-transparent font-bold tracking-wider uppercase text-xl font-mono mb-1">Rate this Course</span>
                <div className="scale-110 origin-left">
                  <StarRating rating={userRating} interactive onChange={setUserRating} size="lg" />
                </div>
              </div>
            </div>
            
            <textarea 
              value={newReview}
              onChange={(e) => setNewReview(e.target.value)}
              placeholder="Share your experience with this course..."
              className="w-full pt-2 sm:pt-3 pb-12 px-2 sm:px-4 bg-cyber-dark border border-neon-green/30 rounded-lg text-white text-[11px] xs:text-xs sm:text-sm resize-none focus:outline-none focus:ring-2 focus:ring-neon-green/50 min-h-[90px] sm:min-h-[100px] placeholder-gray-500"
              aria-label="Add a review"
            />
            
                          <div className="absolute bottom-0 right-0 p-2 flex items-end space-x-1">
                <div className="text-[8px] xs:text-[10px] sm:text-xs text-neon-green/80 font-mono xs:whitespace-normal tracking-wider uppercase mb-1">
                  {userRating === 0 ? 'Choose Rating to Submit Review' : ''}
                </div>
                <button 
                onClick={handleReviewSubmit}
                disabled={isSubmitting || !newReview.trim() || userRating === 0}
                className="flex items-center justify-center transition-colors touch-manipulation p-1 sm:p-1"
                aria-label="Submit review"
              >
                <Send className={`h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 transition-colors ${
                  newReview.trim() && userRating > 0
                    ? 'text-neon-green hover:text-neon-green/80' 
                    : 'text-gray-500 cursor-not-allowed'
                }`} />
              </button>
            </div>
          </div>
          
          {/* Reviews list */}
          {course.reviews && course.reviews.length > 0 ? (
            <div className="mt-4 comments-scrollable pr-2 space-y-3 sm:space-y-4">
              <div className="space-y-3 sm:space-y-4">
                {reviewChunks().map((chunk, chunkIndex) => (
                  <div key={`review-chunk-${chunkIndex}`} className="space-y-3 sm:space-y-4">
                    {chunk.map(review => (
                      <div key={review.id} className="pb-3 sm:pb-5 last:pb-0">
                        <div className="flex flex-col">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center">
                              <p className="text-white font-medium font-mono bg-cyber-dark px-2 py-0.5 rounded text-xs sm:text-sm border border-neon-green/10">
                                {review.user_name}<span className="text-blue-400/70">_</span>
                              </p>
                            </div>
                            <div className="flex items-end">
                              <div className="bg-neon-green/90 text-black text-xs sm:text-sm px-3 py-0.5 rounded font-mono font-bold shadow-sm shadow-neon-green/30">
                                VERIFIED
                              </div>
                            </div>
                          </div>
                          
                          <div className="ml-2 relative">
                            <div className="absolute top-0 left-0 w-[1px] h-full bg-neon-green/10"></div>
                            <div className="pl-3">
                              <div className="mb-1 sm:mb-2 flex items-center justify-between">
                                <StarRating rating={review.rating} size="sm" />
                                <span className="text-[10px] xs:text-xs text-gray-400 font-mono -mt-2">{formatDate(review.created_at)}</span>
                              </div>
                              <p className="text-gray-300 text-[11px] xs:text-xs sm:text-sm leading-tight sm:leading-normal">{review.content}</p>
                            </div>
                            
                            <div className="flex items-center mt-2 sm:mt-3 text-xs text-gray-400 pl-3">
                              <button 
                                onClick={() => setIsEnrollmentModalOpen(true)}
                                className="flex items-center transition-colors bg-cyber-dark px-2 py-1 rounded-full min-h-[32px] min-w-[60px] touch-manipulation text-gray-400 hover:text-neon-green"
                                aria-label="Mark review as helpful"
                              >
                                <ThumbsUp className="h-3 w-3 mr-1" />
                                <span>
                                  Helpful{review.helpful_count > 0 && ` (${review.helpful_count})`}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-white/60">
              <p>No reviews yet. Be the first to review this course!</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Sticky payment button for mobile */}
      {isMobile && <div className={`fixed left-0 right-0 bottom-0 p-4 bg-cyber-darker border-t border-neon-green/30 
          transition-all duration-300 ${isScrolled ? 'translate-y-0' : 'translate-y-full'}`}>
          <Button className="btn-cyber w-full py-4 flex items-center justify-center gap-2 text-base" onClick={() => setIsPaymentModalOpen(true)}>
            <Bitcoin className="h-5 w-5" />
            Pay with Bitcoin - ${course.price}
          </Button>
        </div>}
      
      <PaymentModal 
        isOpen={isPaymentModalOpen} 
        onClose={() => setIsPaymentModalOpen(false)} 
        toolName={course.name} 
        price={course.price} 
        productId={parseInt(course.id)}
      />
      
      {/* Enrollment Required Modal */}
      <Dialog open={isEnrollmentModalOpen} onOpenChange={setIsEnrollmentModalOpen}>
        <DialogContent className="mx-auto w-[calc(100%-32px)] max-w-xs sm:max-w-md bg-cyber-dark border border-neon-green/30 p-3 sm:p-6 rounded-lg">
          <DialogTitle className="text-lg sm:text-xl font-mono text-neon-green mb-2 sm:mb-3">Enrollment Required</DialogTitle>
          
          <div className="py-2 sm:py-4">
            <p className="text-white text-sm sm:text-base mb-2 sm:mb-4">Only enrolled students can submit reviews for this course.</p>
            <p className="text-white/70 text-xs sm:text-sm mb-4 sm:mb-6">Your review has been saved and will be submitted automatically after enrollment.</p>
            
            <div className="flex justify-center">
              <Button 
                className="bg-neon-green hover:bg-neon-green/90 text-black py-1 sm:py-2 text-sm w-full sm:w-auto"
                onClick={() => {
                  setIsEnrollmentModalOpen(false);
                  setIsPaymentModalOpen(true);
                }}
              >
                <Bitcoin className="mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Enroll Now (${course.price})
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>;
};
export default CourseDetailContent;
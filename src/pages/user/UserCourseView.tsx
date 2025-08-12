import { useEffect, useState, useRef, useCallback, useReducer } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Menu, ChevronLeft, ChevronRight, Layers, Video, ArrowLeft } from 'lucide-react';
import './styles/mobile-enhancements.css';
import './styles/fixed-layout.css';
import './styles/lazy-loading.css';
import { logError } from '@/lib/logger';
import { toast } from '@/hooks/use-toast';

// Import components from the components file
import { 
  CourseHeader,
  TabNavigation,
  VideoPlayer,
  CommentsSection,
  ReviewsSection,
  ResourcesSection,
  CourseNavigation,
  formatDate
} from './components/CourseComponents';

// Types
type TabType = 'content' | 'resources' | 'reviews';

// Define interfaces
interface Video {
  id: number;
  title: string;
  description: string;
  video_url: string;
  duration: number;
  thumbnail_url: string;
  section_id: number;
}

interface Section {
  id: number;
  title: string;
  order: number;
}

interface Course {
  id: number;
  name: string;
  description: string;
  image_url: string;
}

interface Resource {
  id: number;
  title: string;
  file_url: string;
  file_type: string;
}

interface Comment {
  id: number;
  user_name: string;
  user_avatar?: string;
  content: string;
  created_at: string;
  likes: number;
  replied_to?: number;
}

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

// Types for state management
interface CourseState {
  course: Course | null;
  sections: Section[];
  videos: Video[];
  resources: Resource[];
  currentVideo: Video | null;
  nextVideo: Video | null;
  prevVideo: Video | null;
  comments: Comment[];
  reviews: Review[];
  isLoading: boolean;
  error: string | null;
  errorDetails: {
    code: string;
    type: string;
    statusCode?: number;
    timestamp: string;
  } | null;
}

type CourseAction = 
  | { type: 'SET_COURSE_DATA', payload: { course: Course } }
  | { type: 'SET_SECTIONS', payload: { sections: Section[] } }
  | { type: 'SET_VIDEOS', payload: { videos: Video[] } }
  | { type: 'SET_RESOURCES', payload: { resources: Resource[] } }
  | { type: 'SET_CURRENT_VIDEO', payload: { video: Video | null } }
  | { type: 'SET_COMMENTS', payload: { comments: Comment[] } }
  | { type: 'SET_REVIEWS', payload: { reviews: Review[] } }
  | { type: 'ADD_COMMENT', payload: { comment: Comment } }
  | { type: 'ADD_REVIEW', payload: { review: Review } }
  | { type: 'UPDATE_COMMENT', payload: { commentId: number, changes: Partial<Comment> } }
  | { type: 'SET_LOADING', payload: { isLoading: boolean } }
  | { type: 'SET_ERROR', payload: { error: string | null, errorDetails?: { code: string, type: string, statusCode?: number, timestamp: string } | null } }
  | { type: 'UPDATE_NAVIGATION', payload: { nextVideo: Video | null, prevVideo: Video | null } }
  | { type: 'UPDATE_REVIEW_HELPFUL', payload: { reviewId: number; helpful: boolean; helpfulCount: number } };

// Create API client with defaults
const createApiClient = () => {
  const client = axios.create({
    baseURL: 'http://localhost:5000',
    withCredentials: true,
    timeout: 15000,
  });

  // Use the centralized CSRF token handling from api.ts
  client.interceptors.request.use((config) => {
    // Skip CSRF token for GET requests
    if (config.method?.toLowerCase() === 'get') {
      return config;
    }
    
    // Get token from meta tag that's maintained by our central token handler
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    if (csrfToken) {
      // Use both formats for maximum compatibility
      config.headers['CSRF-Token'] = csrfToken;
      config.headers['x-csrf-token'] = csrfToken;
    }
    return config;
  });

  return client;
};

// Helper function to generate error code
const generateErrorCode = () => {
  return `${Date.now().toString(36).substring(4, 8)}-${Math.random().toString(36).substring(2, 5)}`;
};

// Initial state for course reducer
const initialCourseState: CourseState = {
  course: null,
  sections: [],
  videos: [],
  resources: [],
  currentVideo: null,
  nextVideo: null,
  prevVideo: null,
  comments: [],
  reviews: [],
  isLoading: true,
  error: null,
  errorDetails: null
};

// Course reducer for state management
function courseReducer(state: CourseState, action: CourseAction): CourseState {
  switch (action.type) {
    case 'SET_COURSE_DATA':
      return {
        ...state,
        course: action.payload.course
      };
    case 'SET_SECTIONS':
      return {
        ...state,
        sections: action.payload.sections
      };
    case 'SET_VIDEOS':
      return {
        ...state,
        videos: action.payload.videos
      };
    case 'SET_RESOURCES':
      return {
        ...state,
        resources: action.payload.resources
      };
    case 'SET_CURRENT_VIDEO':
      return {
        ...state,
        currentVideo: action.payload.video
      };
    case 'SET_COMMENTS':
      return {
        ...state,
        comments: action.payload.comments
      };
    case 'SET_REVIEWS':
      return {
        ...state,
        reviews: action.payload.reviews
      };
    case 'ADD_COMMENT':
      return {
        ...state,
        comments: [action.payload.comment, ...state.comments]
      };
    case 'ADD_REVIEW':
      return {
        ...state,
        reviews: [action.payload.review, ...state.reviews]
      };
    case 'UPDATE_COMMENT':
      return {
        ...state,
        comments: state.comments.map(comment => 
          comment.id === action.payload.commentId 
            ? { ...comment, ...action.payload.changes } 
            : comment
        )
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload.isLoading
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload.error,
        errorDetails: action.payload.errorDetails || null
      };
    case 'UPDATE_NAVIGATION':
      return {
        ...state,
        nextVideo: action.payload.nextVideo,
        prevVideo: action.payload.prevVideo
      };
    case 'UPDATE_REVIEW_HELPFUL':
      return {
        ...state,
        reviews: state.reviews.map(review => 
          review.id === action.payload.reviewId
            ? { 
                ...review, 
                marked_helpful: action.payload.helpful,
                helpful_count: action.payload.helpfulCount
              }
            : review
        )
      };
    default:
      return state;
  }
}

const UserCourseView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [state, dispatch] = useReducer(courseReducer, initialCourseState);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('content');
  const [mobileView, setMobileView] = useState<'content' | 'navigation'>('content');
  
  // Create API client
  const apiClient = useCallback(createApiClient, []);

  // Add class to body for browsers that don't support :has selector
  useEffect(() => {
    document.body.classList.add('has-course-view');
    
    return () => {
      document.body.classList.remove('has-course-view');
    };
  }, []);

  // Effect to fetch course data
  useEffect(() => {
    const fetchCourseData = async () => {
      if (!id) return;
      
      try {
        dispatch({ type: 'SET_LOADING', payload: { isLoading: true } });
        dispatch({ type: 'SET_ERROR', payload: { error: null, errorDetails: null } });
        
        const client = apiClient();
        
        // Record which resources were successfully loaded and which failed
        const loadStatus = {
          course: false,
          sections: false,
          videos: false,
          resources: false
        };
        
        try {
          // Fetch course details
          const courseRes = await client.get(`/api/courses/${id}`);
          dispatch({ 
            type: 'SET_COURSE_DATA', 
            payload: { course: courseRes.data.data } 
          });
          loadStatus.course = true;
        } catch (courseError: any) {
          logError(courseError, 'UserCourseView.fetchCourse', { courseId: id });
          throw { 
            type: 'course', 
            originalError: courseError, 
            message: 'Could not load course details',
            statusCode: courseError?.response?.status
          };
        }
        
        try {
          // Fetch course sections
          const sectionsRes = await client.get(`/api/courses/${id}/sections`);
          dispatch({ 
            type: 'SET_SECTIONS', 
            payload: { sections: sectionsRes.data.data } 
          });
          loadStatus.sections = true;
        } catch (sectionsError: any) {
          logError(sectionsError, 'UserCourseView.fetchSections', { courseId: id });
          throw { 
            type: 'sections', 
            originalError: sectionsError,
            message: 'Could not load course sections',
            statusCode: sectionsError?.response?.status
          };
        }
        
        try {
          // Fetch course videos
          const videosRes = await client.get(`/api/courses/${id}/videos`);
          const fetchedVideos = videosRes.data.data;
          dispatch({ 
            type: 'SET_VIDEOS', 
            payload: { videos: fetchedVideos } 
          });
          loadStatus.videos = true;
          
          // Set the first video as current if available
          if (fetchedVideos && fetchedVideos.length > 0) {
            dispatch({ 
              type: 'SET_CURRENT_VIDEO', 
              payload: { video: fetchedVideos[0] } 
            });
          }
        } catch (videosError: any) {
          logError(videosError, 'UserCourseView.fetchVideos', { courseId: id });
          throw { 
            type: 'videos', 
            originalError: videosError,
            message: 'Could not load course videos',
            statusCode: videosError?.response?.status
          };
        }
        
        try {
          // Fetch course resources
          const resourcesRes = await client.get(`/api/courses/${id}/resources`);
          dispatch({ 
            type: 'SET_RESOURCES', 
            payload: { resources: resourcesRes.data.data } 
          });
          loadStatus.resources = true;
        } catch (resourcesError) {
          logError(resourcesError, 'UserCourseView.fetchResources', { courseId: id });
          // Don't throw for resources - they're non-critical
          // Just log the error and continue
        }
        
        // Try to fetch comments and reviews, but don't fail if they don't load
        try {
          await fetchComments();
        } catch (commentsError) {
          logError(commentsError, 'UserCourseView.fetchCourseData_Comments', { courseId: id });
        }
        
        try {
          await fetchReviews();
        } catch (reviewsError) {
          logError(reviewsError, 'UserCourseView.fetchCourseData_Reviews', { courseId: id });
        }
        
      } catch (error: any) {
        logError(error, 'UserCourseView.fetchCourseData', { 
          courseId: id, 
          errorType: error.type || 'unknown',
          statusCode: error?.statusCode || error?.originalError?.response?.status 
        });
        
        // Generate a helpful error code for support
        const errorCode = generateErrorCode();
        let errorMessage = '';
        let errorType = 'unknown';
        let statusCode = error?.statusCode || error?.originalError?.response?.status;
        
        // Handle different types of errors
        if (error.type) {
          // This is our custom error with type
          errorType = error.type;
          switch(error.type) {
            case 'course':
              errorMessage = `We couldn't find this course. It may have been removed or you don't have access.`;
              break;
            case 'sections':
              errorMessage = `We found the course but couldn't load its structure. Please try again later.`;
              break;
            case 'videos':
              errorMessage = `The course content couldn't be loaded. The instructor may still be uploading videos.`;
              break;
            default:
              errorMessage = `Some course content couldn't be loaded properly.`;
          }
        } else if (axios.isAxiosError(error)) {
          errorType = 'network';
          if (error.code === 'ECONNABORTED') {
            errorMessage = 'The request took too long to complete. Please check your internet connection and try again.';
          } else if (error.response) {
            // Server responded with error
            statusCode = error.response.status;
            switch (error.response.status) {
              case 401:
                errorMessage = 'Your session has expired. Please log in again to continue.';
                break;
              case 403:
                errorMessage = 'You don\'t have permission to view this course. Please check your enrollment status.';
                break;
              case 404:
                errorMessage = 'This course could not be found. It may have been removed or you have an incorrect link.';
                break;
              case 500:
                errorMessage = 'The server encountered an error. Our team has been notified and is working to fix it.';
                break;
              default:
                errorMessage = `Error ${error.response.status}: ${error.response.data?.message || 'Failed to load course content'}`;
            }
          } else if (error.request) {
            // Request was made but no response
            errorMessage = 'Could not connect to the server. Please check your internet connection.';
          } else {
            errorMessage = 'An unexpected error occurred while loading the course.';
          }
        } else {
          // Generic error
          errorMessage = error.message || 'Failed to load course content';
        }
        
        // Make sure the user knows they can contact support with the error code
        if (!errorMessage.includes('contact support') && !errorMessage.includes('try again')) {
          errorMessage += '. Please try refreshing the page or contact support if the problem persists.';
        }
        
        dispatch({ 
          type: 'SET_ERROR', 
          payload: { 
            error: errorMessage,
            errorDetails: {
              code: errorCode,
              type: errorType,
              statusCode,
              timestamp: new Date().toISOString()
            }
          } 
        });
      } finally {
        dispatch({ type: 'SET_LOADING', payload: { isLoading: false } });
      }
    };
    
    fetchCourseData();
  }, [id, apiClient]);
  
  // Update navigation when current video changes
  useEffect(() => {
    if (!state.currentVideo || state.videos.length === 0) return;
    
    const currentIndex = state.videos.findIndex(v => v.id === state.currentVideo.id);
    
    // Find next and previous videos
    const nextVideo = currentIndex < state.videos.length - 1 ? state.videos[currentIndex + 1] : null;
    const prevVideo = currentIndex > 0 ? state.videos[currentIndex - 1] : null;
    
    dispatch({
      type: 'UPDATE_NAVIGATION',
      payload: { nextVideo, prevVideo }
    });
  }, [state.currentVideo, state.videos]);
  
  // Fetch comments from API
  const fetchComments = async () => {
    try {
      const client = apiClient();
      const response = await client.get(`/api/courses/${id}/comments`);
      
      dispatch({ 
        type: 'SET_COMMENTS', 
        payload: { comments: response.data.data } 
      });
    } catch (error) {
      logError(error, 'UserCourseView.fetchComments', { courseId: id });
      // Don't throw error - non-critical feature
    }
  };
  
  // Fetch reviews from API
  const fetchReviews = async () => {
    try {
      const client = apiClient();
      const response = await client.get(`/api/courses/${id}/reviews`);
      
      // Ensure all reviews have the required properties
      const reviews = response.data.data.map((review: any) => ({
        ...review,
        marked_helpful: review.marked_helpful || false,
        helpful_count: review.helpful_count || 0
      }));
      
      dispatch({ 
        type: 'SET_REVIEWS', 
        payload: { reviews } 
      });
    } catch (error) {
      logError(error, 'UserCourseView.fetchReviews', { courseId: id });
      // Don't throw error - non-critical feature
    }
  };
  
  // Handle adding a comment
  const handleAddComment = async (text: string) => {
    try {
      const client = apiClient();
      
      // Post the new comment to the API
      const response = await client.post(`/api/courses/${id}/comments`, {
        content: text
      });
      
      // Add the returned comment (which includes the server-generated ID) to state
      dispatch({ 
        type: 'ADD_COMMENT', 
        payload: { comment: response.data.data } 
      });
      
      return response.data.data;
    } catch (error) {
      logError(error, 'UserCourseView.handleAddComment', { courseId: id, text });
      toast({
        title: "Error",
        description: "Failed to post comment. Please try again.",
        variant: "destructive"
      });
      throw error;
    }
  };
  
  // Handle liking a comment
  const handleLikeComment = async (commentId: number) => {
    try {
      const client = apiClient();
      
      // Optimistic update - increment the like count immediately in UI
      dispatch({
        type: 'UPDATE_COMMENT',
        payload: {
          commentId,
          changes: {
            likes: (state.comments.find(c => c.id === commentId)?.likes || 0) + 1
          }
        }
      });
      
      // Send the like to the server
      await client.post(`/api/comments/${commentId}/like`);
      
    } catch (error) {
      logError(error, 'UserCourseView.handleLikeComment', { courseId: id, commentId });
      
      // If the server request fails, revert the optimistic update
      const originalLikes = state.comments.find(c => c.id === commentId)?.likes || 1;
      dispatch({
        type: 'UPDATE_COMMENT',
        payload: {
          commentId,
          changes: {
            likes: originalLikes - 1
          }
        }
      });
      
      toast({
        title: "Error",
        description: "Failed to like comment. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  // Handle adding a review
  const handleAddReview = async (text: string, rating: number) => {
    try {
      const client = apiClient();
      
      // Post the new review to the API
      const response = await client.post(`/api/courses/${id}/reviews`, {
        content: text,
        rating
      });
      
      // Make sure we add the helpful properties if they don't exist in the API response
      const reviewData = response.data.data;
      const completeReview = {
        ...reviewData,
        marked_helpful: reviewData.marked_helpful || false,
        helpful_count: reviewData.helpful_count || 0
      };
      
      // Add the returned review (which includes the server-generated ID) to state
      dispatch({ 
        type: 'ADD_REVIEW', 
        payload: { review: completeReview } 
      });
      
      toast({
        title: "Success",
        description: "Your review has been posted",
      });
      
      return completeReview;
    } catch (error) {
      logError(error, 'UserCourseView.handleAddReview', { courseId: id, text, rating });
      toast({
        title: "Error",
        description: "Failed to post review. Please try again.",
        variant: "destructive"
      });
      throw error;
    }
  };
  
  // Handle marking a review as helpful
  const handleMarkReviewHelpful = async (reviewId: number) => {
    try {
      const client = apiClient();
      
      // Call the API to mark review as helpful/unhelpful
      const response = await client.post(`/api/courses/${id}/reviews/${reviewId}/helpful`);
      
      // Update the reviews in state to reflect the new helpful status and count
      if (response.data.success) {
        dispatch({
          type: 'UPDATE_REVIEW_HELPFUL',
          payload: {
            reviewId,
            helpful: response.data.helpful,
            helpfulCount: response.data.count
          }
        });
      }
      
      return response.data;
    } catch (error) {
      logError(error, 'UserCourseView.handleMarkReviewHelpful', { courseId: id, reviewId });
      toast({
        title: "Error",
        description: "Failed to mark review as helpful. Please try again.",
        variant: "destructive"
      });
      throw error;
    }
  };
  
  // Handle video selection
  const handleVideoSelect = useCallback((video: Video) => {
    dispatch({ type: 'SET_CURRENT_VIDEO', payload: { video } });
  }, []);
  
  // Toggle sidebar visibility
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };
  
  // Handle navigation to courses list
  const handleNavigateBack = () => {
    navigate('/dashboard/courses');
  };
  
  // Handle next video navigation
  const handleNextVideo = () => {
    if (state.nextVideo) {
      handleVideoSelect(state.nextVideo);
    }
  };
  
  // Handle previous video navigation
  const handlePrevVideo = () => {
    if (state.prevVideo) {
      handleVideoSelect(state.prevVideo);
    }
  };
  
  // Handle tab change
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
  };
  
  // Toggle mobile view
  const toggleMobileView = () => {
    setMobileView(prev => prev === 'content' ? 'navigation' : 'content');
  };
  
  // Loading state
  if (state.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-neon-green border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-neon-green text-lg">Loading your cybersecurity training...</p>
        </div>
      </div>
    );
  }
  
  // Main render
  return (
    // Root container with fixed height and no overflow
    <div className="course-view-container" ref={containerRef}>
        {/* Mobile navigation header - only visible on small screens */}
      <div className="course-mobile-header md:hidden">
          <div className="flex justify-between items-center p-4">
              <button 
                onClick={() => navigate('/dashboard/courses')} 
              className="flex items-center text-neon-green text-sm"
              aria-label="Back to courses"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
              <span>Back</span>
              </button>
            
            <h1 className="text-white text-lg font-bold truncate px-2">
              {state.course?.name || 'Course Content'}
            </h1>
            
            {/* Empty div to maintain spacing */}
            <div className="w-8"></div>
          </div>
        </div>

      {/* Clickable backdrop - only visible when sidebar is open on mobile */}
      <div 
        className="mobile-backdrop md:hidden" 
        onClick={toggleMobileView}
        aria-hidden="true"
      ></div>

      {/* Main content wrapper - contains sidebar and main content area */}
      <div className={`course-content-wrapper ${mobileView === 'content' ? 'course-mobile-content' : 'course-mobile-navigation'}`}>
        {/* Course sidebar - fixed, not scrollable at container level */}
        <div className={`course-sidebar ${!isSidebarOpen ? 'sidebar-collapsed' : ''}`}>
          {/* Course header - fixed at top of sidebar */}
          <div className="course-sidebar-header hidden md:block">
              <CourseHeader 
                course={state.course}
                videoCount={state.videos.length}
                resourceCount={state.resources.length}
                onBackClick={handleNavigateBack}
              />
            </div>
            
          {/* Navigation component - scrollable within sidebar */}
          <div className="course-sidebar-content">
              <CourseNavigation
                sections={state.sections}
                videos={state.videos}
                currentVideoId={state.currentVideo?.id || null}
                onSelectVideo={(video) => {
                  handleVideoSelect(video);
                  // Switch to content view on mobile when a video is selected
                  if (window.innerWidth < 768) {
                    setMobileView('content');
                  }
                }}
              />
            </div>
          </div>
          
        {/* Main content area - THIS is the only area that scrolls at page level */}
        <div className="course-main-content">
            {state.currentVideo ? (
            <div className="course-content-container">
              {/* Video player with fixed aspect ratio */}
              <div className="course-video-container cyber-glow">
                <div className="course-video-wrapper">
                  <VideoPlayer
                    video={state.currentVideo}
                    onVideoEnd={handleNextVideo}
                  />
                </div>
              </div>
                    
                    {/* Video title and section info */}
                    <div className="my-3">
                      <div className="flex items-center mb-1">
                  <div className="text-xs py-1 px-2 bg-neon-green/10 rounded course-text-neon font-mono mb-0.5">
                        {state.sections.find(s => s.id === state.currentVideo?.section_id)?.title || 'Unlisted'}
                        </div>
                      </div>
                    <h2 className="text-xl md:text-2xl font-bold text-white">{state.currentVideo.title}</h2>
        </div>
        
              {/* Video navigation buttons */}
                  <div className="flex justify-between mb-5 sm:mb-6">
            <button 
                        onClick={handlePrevVideo}
                      disabled={!state.prevVideo}
                      className={`flex items-center gap-2 py-2 px-3 md:px-4 rounded-md min-h-[44px] touch-manipulation ${
                        state.prevVideo 
                      ? 'course-button-secondary' 
                            : 'bg-cyber-dark-light/30 text-gray-500 cursor-not-allowed'
                  }`}
                      aria-label="Go to previous video"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      <span className="hidden xs:inline">Previous</span>
            </button>
            
                      <button
                        onClick={handleNextVideo}
                      disabled={!state.nextVideo}
                      className={`flex items-center gap-2 py-2 px-3 md:px-4 rounded-md min-h-[44px] touch-manipulation ${
                        state.nextVideo 
                      ? 'course-button-primary' 
                            : 'bg-cyber-dark-light/30 text-gray-500 cursor-not-allowed'
                  }`}
                      aria-label="Go to next video"
                      >
                      <span className="hidden xs:inline">Next</span>
                        <ChevronRight className="h-5 w-5" />
                      </button>
                </div>
                
              {/* Content tabs with sticky behavior on mobile */}
                            <div className="relative">
                <div className="sticky-tab-nav">
                  <TabNavigation
                    activeTab={activeTab}
                    onTabChange={handleTabChange}
                    commentCount={state.comments.length}
                    resourceCount={state.resources.length}
                    reviewCount={state.reviews.length}
                  />
                </div>
                    
                    {/* Tab content */}
                <div className="tab-content-area pt-2">
                    {activeTab === 'content' && (
                      <CommentsSection
                        comments={state.comments}
                        onAddComment={handleAddComment}
                        onLikeComment={handleLikeComment}
                      />
                    )}
                    
                    {activeTab === 'resources' && (
                      <ResourcesSection resources={state.resources} />
                    )}
                    
                    {activeTab === 'reviews' && (
                      <ReviewsSection
                        reviews={state.reviews}
                        onAddReview={handleAddReview}
                        onMarkReviewHelpful={handleMarkReviewHelpful}
                      />
                    )}
                  </div>
                </div>
            </div>
            ) : (
              // No video available state
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <div className="course-card max-w-md w-full p-8 shadow-lg text-center">
                <div className="h-16 w-16 course-text-neon mx-auto mb-4">
                    {/* Placeholder icon */}
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                <h2 className="text-xl font-bold course-text-neon mb-4 cyber-text-glow">No videos available</h2>
                  <p className="text-gray-300 mb-6">
                    {state.error || 'The instructor may still be uploading course content or there might be an issue with your enrollment.'}
                </p>
                
                {/* Support section with error details if available */}
                <div className="bg-black p-4 rounded-lg border border-neon-green/10 text-left">
                  <h3 className="course-text-neon font-bold text-sm mb-3 uppercase tracking-wider">What you can do:</h3>
                  
                  <ul className="text-gray-300 space-y-2 text-sm">
                    <li className="flex items-start">
                      <span className="course-text-neon mr-2">•</span>
                      <span>Check back later as the instructor may be updating the content</span>
                    </li>
                    <li className="flex items-start">
                      <span className="course-text-neon mr-2">•</span>
                      <span>Refresh the page to make sure you're seeing the latest content</span>
                    </li>
                    
                    {state.errorDetails && (
                      <>
                        <li className="flex items-start">
                          <span className="course-text-neon mr-2">•</span>
                          <span>Try clearing your browser cache or use a different browser</span>
                        </li>
                        
                        <li className="flex items-start">
                          <span className="course-text-neon mr-2">•</span>
                          <span>
                            <a href="mailto:support@cybersanctuary.com" className="course-text-neon hover:underline">
                              Contact support
                            </a> 
                            {state.errorDetails.code && (
                              <> with error code: <span className="font-mono bg-cyber-dark px-1 py-0.5 rounded text-xs">{state.errorDetails.code}</span></>
                            )}
                          </span>
                        </li>
                      </>
                    )}
                  </ul>
                  
                  {/* Technical error details - only shown if error details exist */}
                  {state.errorDetails && (
                    <div className="mt-4 pt-3 border-t border-neon-green/10">
                      <button
                        onClick={() => navigate('/dashboard/courses')}
                        className="bg-neon-green/20 hover:bg-neon-green/30 text-neon-green py-2 px-4 rounded text-sm transition-colors w-full"
                      >
                        Return to Course List
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            )}
        </div>
      </div>
      
      {/* Floating toggle button for mobile */}
      <div className={`fixed md:hidden ${mobileView === 'navigation' ? 'left-[80%]' : 'left-4'} bottom-4 z-[110] transition-all duration-300`}>
        <button
          onClick={toggleMobileView}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-neon-green text-black shadow-[0_0_15px_rgba(0,255,65,0.5)]"
          aria-label={`${mobileView === 'content' ? 'Open' : 'Close'} course navigation`}
        >
          {mobileView === 'content' ? (
            <Layers className="h-5 w-5" />
          ) : (
            <Video className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
};

export default UserCourseView; 
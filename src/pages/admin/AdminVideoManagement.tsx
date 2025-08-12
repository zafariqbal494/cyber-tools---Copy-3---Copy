import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Plus, Pencil, Trash2, Play, 
  Upload, Search, Check, X, Filter, Layers
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { api } from '@/lib/api';
import { Spinner } from '@/components/ui/spinner';
import { AddYouTubeVideoDialog } from '@/components/admin/AddYouTubeVideoDialog';
import { SectionManagementDialog } from '@/components/admin/SectionManagementDialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Video {
  id: number;
  course_id: number;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string;
  duration: number;
  status: 'draft' | 'published';
  sequence: number;
  created_at: string;
  section_id?: number;
}

interface Section {
  id: number;
  title: string;
  description: string;
  sequence: number;
}

const AdminVideoManagement = () => {
  const { id: courseId } = useParams();
  const navigate = useNavigate();
  const [videos, setVideos] = useState<Video[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const { toast } = useToast();
  const [courses, setCourses] = useState<{id: number, name: string}[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<number | null>(
    courseId ? Number(courseId) : null
  );
  const [isAddVideoDialogOpen, setIsAddVideoDialogOpen] = useState(false);
  const [isSectionDialogOpen, setIsSectionDialogOpen] = useState(false);
  const [videoToDelete, setVideoToDelete] = useState<number | null>(null);
  const [isDeletingVideo, setIsDeletingVideo] = useState(false);
  
  useEffect(() => {
    fetchCourses();
    
    if (courseId) {
      fetchVideos(Number(courseId));
      fetchSections(Number(courseId));
    } else {
      setIsLoading(false);
    }
  }, [courseId]);
  
  // Debug logging for sections and videos
  useEffect(() => {
    console.log('Sections array:', sections);
    console.log('All videos:', videos);
    console.log('Unsectioned videos:', videos.filter(video => video.section_id === null || video.section_id === undefined));
  }, [sections, videos]);
  
  const fetchCourses = async () => {
    try {
      const response = await api.get('/api/admin/courses');
      
      if (response.data.success) {
        setCourses(response.data.data || []);
      }
    } catch (error: any) {
      console.error('Failed to fetch courses:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to load courses. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const fetchVideos = async (courseId: number) => {
    try {
      setIsLoading(true);
      setSelectedCourse(courseId);
      
      console.log(`Fetching videos for course ${courseId}...`);
      
      try {
        // Try regular endpoint first
        const response = await api.get(`/api/admin/courses/${courseId}/videos`);
        
        console.log('API response:', response.data);
        
        if (response.data.success) {
          // Log the complete data returned from the API to check for section_id values
          const videosData = response.data.data || [];
          console.log('Raw videos data received:', videosData);
          console.log('Section IDs in videos:', videosData.map(v => `Video ${v.id}: section_id=${v.section_id !== undefined ? v.section_id : 'undefined'}`));
          
          setVideos(videosData);
          return;
        } else {
          console.error('API returned unsuccessful response:', response.data);
        }
      } catch (primaryError) {
        console.error('Primary endpoint error:', primaryError);
        
        // Try debug endpoint as fallback
        try {
          console.log('Trying debug endpoint...');
          const debugResponse = await api.get(`/api/admin/courses/${courseId}/videos-debug`);
          
          if (debugResponse.data.success) {
            console.log('Debug endpoint success:', debugResponse.data);
            setVideos(debugResponse.data.data || []);
            toast({
              title: "Note",
              description: "Using test data - regular video API is not available",
            });
            return;
          }
        } catch (debugError) {
          console.error('Debug endpoint also failed:', debugError);
          throw primaryError; // Re-throw the original error
        }
      }
      
      // If we get here, both endpoints failed but didn't throw
      toast({
        title: "Error",
        description: "Failed to load videos. Both API endpoints returned errors.",
        variant: "destructive",
      });
    } catch (error: any) {
      console.error('Failed to fetch videos:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to load videos. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchSections = async (courseId: number) => {
    try {
      const response = await api.get(`/api/admin/courses/${courseId}/sections`);
      console.log('Fetched sections response:', response.data);
      if (response.data.success) {
        setSections(response.data.data || []);
        console.log('Set sections state to:', response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch sections:', error);
      setSections([]);
    }
  };
  
  const handleCourseChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = Number(e.target.value);
    if (selectedId) {
      navigate(`/admin/courses/${selectedId}/videos`);
    } else {
      navigate('/admin/videos');
      setVideos([]);
      setSelectedCourse(null);
    }
  };
  
  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };
  
  // Filter videos by title
  const filteredVideos = videos.filter(video => 
    video.title.toLowerCase().includes(filter.toLowerCase())
  );
  
  const handleDeleteVideo = async () => {
    if (!videoToDelete || !selectedCourse) {
      return;
    }
    
    try {
      setIsDeletingVideo(true);
      
      const response = await api.delete(`/api/admin/courses/${selectedCourse}/videos/${videoToDelete}`);
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: "Video deleted successfully",
        });
        
        // Refresh video list
        fetchVideos(selectedCourse);
      } else {
      toast({
        title: "Error",
          description: response.data.message || "Failed to delete video",
        variant: "destructive",
      });
      }
    } catch (error: any) {
      console.error('Failed to delete video:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message || "Failed to delete video",
        variant: "destructive",
      });
    } finally {
      setIsDeletingVideo(false);
      setVideoToDelete(null);
    }
  };

  const handlePreviewVideo = (videoUrl: string) => {
    // Open video in a new tab
    window.open(videoUrl, '_blank');
  };
  
  const handleSectionChange = async (videoId: number, sectionId: string) => {
    try {
      if (!selectedCourse) return;

      const courseIdNumber = Number(selectedCourse);
      const videoIdNumber = Number(videoId);
      
      // Handle 'none' value explicitly
      let sectionIdValue;
      if (sectionId === 'none') {
        sectionIdValue = null;
      } else {
        sectionIdValue = Number(sectionId);
        if (isNaN(sectionIdValue)) {
          toast({
            title: "Error",
            description: "Invalid section ID",
            variant: "destructive",
          });
          return;
        }
      }

      if (isNaN(courseIdNumber) || isNaN(videoIdNumber)) {
        toast({
          title: "Error",
          description: "Invalid course or video ID",
          variant: "destructive",
        });
        return;
      }

      console.log(`Moving video ${videoIdNumber} to section ${sectionId === 'none' ? 'none' : sectionId}`);
      
      try {
        // Try using the updateVideo endpoint instead of moveVideo
        // This endpoint is used to update video properties including section_id
        const response = await api.put(`/api/admin/courses/${courseIdNumber}/videos/${videoIdNumber}`, {
          sectionId: sectionIdValue
        });
        
        console.log('Update response:', response.data);
        
        // Add a direct database check to verify the update
        try {
          const checkResponse = await api.get(`/api/admin/courses/${courseIdNumber}/videos/${videoIdNumber}`);
          console.log('Video after update:', checkResponse.data);
        } catch (checkError) {
          console.error('Error checking video after update:', checkError);
        }
      
      toast({
        title: "Success",
        description: "Video section updated successfully",
      });
      
      // Refresh videos to get updated section assignments
        fetchVideos(courseIdNumber);
      } catch (apiError: any) {
        console.error('API error details:', {
          status: apiError.response?.status,
          statusText: apiError.response?.statusText,
          data: JSON.stringify(apiError.response?.data),
          message: apiError.message,
          url: apiError.config?.url,
          method: apiError.config?.method,
          requestData: JSON.stringify(apiError.config?.data)
        });
        
        // Log the full response for more detailed debugging
        console.error('Full API error response:', apiError.response);
        
        throw apiError;
      }
    } catch (error: any) {
      console.error('Failed to update video section:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message || "Failed to update video section",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:py-16 min-h-screen bg-cyber-dark bg-opacity-90 relative">
      {/* Background decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-neon-green/5 rounded-full blur-3xl opacity-70"></div>
        <div className="absolute top-1/3 -left-40 w-96 h-96 bg-red-500/5 rounded-full blur-3xl opacity-70"></div>
        <div className="absolute -bottom-20 left-1/3 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl opacity-70"></div>
      </div>
      
      <div className="relative z-10">
        <div className="mb-10">
          <Link to="/admin" className="inline-flex items-center text-neon-green hover:text-white transition-colors group">
            <div className="mr-2 w-8 h-8 rounded-full border border-neon-green/30 flex items-center justify-center group-hover:bg-neon-green/10 transition-colors">
              <ArrowLeft className="h-4 w-4 group-hover:scale-110 transition-transform" />
            </div>
            <span className="text-sm font-medium">Back to Admin Panel</span>
        </Link>
        
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mt-6 gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">Video Management</h1>
              <p className="text-gray-400 mt-2 text-sm sm:text-base">Organize and manage your course videos and modules</p>
            </div>
          
          {selectedCourse && (
              <div className="flex flex-wrap gap-3">
            <button
                  className="bg-cyber-dark/60 backdrop-blur-sm text-gray-200 border border-gray-700/50 hover:border-neon-green/40 px-4 py-2 rounded-lg flex items-center gap-2 transition-all hover:shadow-md"
                onClick={() => setIsSectionDialogOpen(true)}
            >
                  <Layers className="h-4 w-4 text-neon-green" /> Manage Modules
            </button>
            <button
                  className="w-full sm:w-auto bg-neon-green/20 text-neon-green border border-neon-green/50 hover:border-neon-green/70 px-3 sm:px-4 py-2 rounded-lg flex items-center justify-center sm:justify-start gap-2 transition-all hover:shadow-md hover:shadow-neon-green/10 text-sm sm:text-base"
                onClick={() => setIsAddVideoDialogOpen(true)}
            >
                  <Plus className="h-4 w-4" /> Add YouTube Video
            </button>
          </div>
          )}
        </div>
      </div>
      
        <div className="bg-cyber-dark/60 backdrop-blur-sm border border-neon-green/20 rounded-xl overflow-hidden mb-10 shadow-lg hover:shadow-neon-green/5 transition-all">
          <div className="p-5 border-b border-neon-green/10">
            <div className="max-w-xl">
              <label htmlFor="course-select" className="block text-base sm:text-lg font-bold bg-gradient-to-r from-neon-green to-blue-400 bg-clip-text text-transparent mb-2">
                Select Course to View Videos
              </label>
              <div className="relative">
          <select
            id="course-select"
            value={selectedCourse || ''}
            onChange={handleCourseChange}
                  className="w-full bg-cyber-dark/80 border border-gray-700/50 rounded-lg py-2.5 pl-4 pr-10 text-white focus:outline-none focus:ring-2 focus:ring-neon-green/50 appearance-none transition-all"
          >
            <option value="">Select a course...</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-down">
                    <path d="m6 9 6 6 6-6"/>
                  </svg>
                </div>
              </div>
              {selectedCourse && (
                <p className="mt-2 text-xs text-gray-400 flex items-center">
                  <span className="w-3 h-3 bg-neon-green/20 rounded-full flex items-center justify-center mr-1.5">
                    <span className="w-1.5 h-1.5 bg-neon-green rounded-full"></span>
                  </span>
                  Currently viewing: {courses.find(c => c.id === selectedCourse)?.name || 'Selected Course'}
                </p>
              )}
            </div>
        </div>
      </div>
      
      {selectedCourse && (
          <div className="mb-10">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center h-40 sm:h-60 bg-cyber-dark/40 backdrop-blur-sm rounded-xl border border-gray-800/30">
                <Spinner className="h-8 w-8 sm:h-10 sm:w-10 text-neon-green mb-4" />
                <p className="text-xs sm:text-base text-gray-400">Loading videos...</p>
              </div>
            ) : videos.length === 0 ? (
              <div className="bg-cyber-dark/40 backdrop-blur-sm rounded-xl border border-gray-800/30 overflow-hidden">
                <div className="p-8 sm:p-16 text-center">
                  <div className="inline-flex mx-auto items-center justify-center w-16 sm:w-20 h-16 sm:h-20 rounded-full bg-cyber-dark/60 mb-4 border border-gray-800/50">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-video-off text-gray-500 w-6 h-6 sm:w-8 sm:h-8">
                      <path d="M10.66 6H14a2 2 0 0 1 2 2v2.34l1 1L22 8v8"></path>
                      <path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2l10 10Z"></path>
                      <path d="m2 2 20 20"></path>
                    </svg>
                  </div>
                  <h3 className="text-lg sm:text-xl font-medium text-gray-300 mb-2">No videos found</h3>
                  <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto mb-6">This course doesn't have any videos yet. Add your first video to get started.</p>
                  <button
                    className="bg-neon-green/20 text-neon-green border border-neon-green/50 hover:border-neon-green/70 px-3 sm:px-4 py-2 rounded-lg inline-flex items-center justify-center gap-2 transition-all hover:shadow-md hover:shadow-neon-green/10 text-xs sm:text-sm"
                    onClick={() => setIsAddVideoDialogOpen(true)}
                  >
                    <Plus className="h-3 w-3 sm:h-4 sm:w-4" /> Add YouTube Video
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-6">
                  <h2 className="text-lg sm:text-xl font-medium text-white flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-film text-neon-green">
                      <rect width="20" height="20" x="2" y="2" rx="2.18" ry="2.18"></rect>
                      <line x1="7" x2="7" y1="2" y2="22"></line>
                      <line x1="17" x2="17" y1="2" y2="22"></line>
                      <line x1="2" x2="22" y1="12" y2="12"></line>
                      <line x1="2" x2="7" y1="7" y2="7"></line>
                      <line x1="2" x2="7" y1="17" y2="17"></line>
                      <line x1="17" x2="22" y1="17" y2="17"></line>
                      <line x1="17" x2="22" y1="7" y2="7"></line>
                    </svg>
                    Course Videos
                  </h2>
            
                  <div className="relative w-full sm:w-auto">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-500">
                      <Search className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      placeholder="Filter by title..."
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      className="pl-9 pr-4 py-2 bg-cyber-dark/60 backdrop-blur-sm border border-gray-700/50 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-neon-green/50 w-full transition-all"
                    />
                  </div>
                </div>
                
                <div className="space-y-8">
                  {sections.map(section => {
                    // Convert section.id to number for comparison
                    const sectionId = Number(section.id);
                    // Filter videos with matching section_id, handling string/number conversion
                    const sectionVideos = filteredVideos.filter(video => 
                      video.section_id !== null && 
                      video.section_id !== undefined && 
                      Number(video.section_id) === sectionId
                    );
                    
                    // Always render the section, even if it has no videos
                    return (
                      <div key={section.id} className="mb-8 last:mb-0 backdrop-blur-sm bg-cyber-dark-light/30 rounded-xl overflow-hidden border border-neon-green/20 shadow-lg hover:shadow-neon-green/10 hover:border-neon-green/40 transition-all duration-300 group">
                        <div className="p-5 bg-gradient-to-r from-cyber-dark-light/50 to-cyber-dark/70 border-b border-neon-green/20 relative overflow-hidden">
                          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center relative z-10 gap-3 sm:gap-0">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-neon-green/10 border border-neon-green/30 flex items-center justify-center group-hover:bg-neon-green/20 transition-all duration-300">
                                <Layers className="h-5 w-5 text-neon-green group-hover:rotate-12 transition-transform duration-300" />
                              </div>
                              <div>
                                <h3 className="text-lg sm:text-xl font-bold text-neon-green group-hover:text-white transition-colors duration-300">
                                  {section.title}
                                </h3>
                                {section.description && (
                                  <p className="text-gray-400 text-xs sm:text-sm">{section.description}</p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center">
                              <span className="bg-cyber-dark/60 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs text-gray-300 border border-gray-700/50 flex items-center gap-2 group-hover:border-neon-green/30 transition-all duration-300">
                                <span className="h-2 w-2 rounded-full bg-neon-green/70 animate-pulse"></span>
                                {sectionVideos.length} video{sectionVideos.length !== 1 ? 's' : ''}
                              </span>
                            </div>
                          </div>
                          <div className="absolute -right-16 -top-16 w-48 h-48 bg-neon-green/5 rounded-full blur-3xl opacity-70 group-hover:opacity-100 transition-opacity"></div>
                        </div>
                        
                        {sectionVideos.length === 0 ? (
                          <div className="p-8 sm:p-12 text-center">
                            <div className="inline-flex mx-auto items-center justify-center w-16 sm:w-20 h-16 sm:h-20 rounded-full bg-cyber-dark-light/50 mb-4 backdrop-blur-sm border border-gray-800/30">
                              <Play className="h-6 w-6 sm:h-8 sm:w-8 text-gray-500" />
                            </div>
                            <p className="text-gray-300 mb-3 text-base sm:text-lg">No videos assigned to this module yet</p>
                            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">Use the dropdown menu on any video to move it here or add a new YouTube video directly to this module.</p>
                          </div>
                        ) : (
                          <div className="p-4 sm:p-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                          {sectionVideos.map((video) => (
                                <div key={video.id} className="group/card bg-cyber-dark/60 backdrop-blur-sm rounded-lg overflow-hidden border border-gray-800/50 hover:border-neon-green/40 hover:shadow-md hover:shadow-neon-green/5 transition-all duration-300 flex flex-col transform hover:-translate-y-1">
                                  <div className="relative h-40 overflow-hidden">
                                  {video.thumbnail_url ? (
                                    <img 
                                      src={video.thumbnail_url} 
                                      alt={video.title} 
                                        className="w-full h-full object-cover brightness-90 group-hover/card:brightness-110 transition-all duration-300"
                                    />
                                  ) : (
                                      <div className="w-full h-full bg-gray-800/80 flex items-center justify-center">
                                        <Play className="h-10 w-10 text-gray-500 group-hover/card:text-neon-green transition-colors duration-300" />
                                      </div>
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-cyber-dark via-cyber-dark/70 to-transparent opacity-80"></div>
                                    
                                    <div className="absolute top-3 right-3 flex space-x-1">
                                      {video.status === 'published' ? (
                                        <span className="w-3 h-3 rounded-full bg-green-500 ring-1 ring-green-500/30 ring-offset-1 ring-offset-black/10"></span>
                                      ) : (
                                        <span className="w-3 h-3 rounded-full bg-yellow-500 ring-1 ring-yellow-500/30 ring-offset-1 ring-offset-black/10"></span>
                                      )}
                                    </div>
                                    
                                    <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm px-2.5 py-1.5 rounded text-xs text-white/90">
                                {video.duration ? formatDuration(video.duration) : 'N/A'}
                                    </div>
                                    
                                    <div className="absolute bottom-3 left-3 bg-cyber-dark/80 backdrop-blur-sm px-2.5 py-1.5 rounded-sm text-xs text-white/90 border border-neon-green/20">
                                      #{video.sequence}
                                    </div>
                                    
                                  <button
                                      className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity"
                                    title="Preview Video"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handlePreviewVideo(video.video_url);
                                      }}
                                  >
                                      <div className="p-3 rounded-full bg-neon-green/20 text-neon-green hover:bg-neon-green/30 transition-colors border border-neon-green/40 transform group-hover/card:scale-110 transition-transform">
                                        <Play className="h-6 w-6" />
                                      </div>
                                  </button>
                                  </div>
                                  
                                  <div className="p-4 flex flex-col">
                                    <div className="flex items-center gap-3">
                                      <h4 className="text-sm font-medium text-white line-clamp-2 leading-snug group-hover/card:text-neon-green transition-colors duration-300 flex-1" title={video.title}>
                                        {video.title}
                                      </h4>
                                      
                                  <Select
                                        value={video.section_id ? video.section_id.toString() : 'none'}
                                    onValueChange={(value) => handleSectionChange(video.id, value)}
                                  >
                                        <SelectTrigger className="h-8 w-8 p-0 bg-transparent border-0 hover:bg-cyber-dark-light/30 focus:ring-0 focus:ring-offset-0 rounded-full transition-colors flex-shrink-0">
                                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-neon-green/70">
                                            <path d="M6 9a6 6 0 0 1 6-6h6a6 6 0 0 1 0 12h-3"></path>
                                            <path d="M6 15a6 6 0 0 0 6 6h6a6 6 0 0 0 0-12h-3"></path>
                                          </svg>
                                    </SelectTrigger>
                                        <SelectContent className="bg-cyber-dark/95 border border-gray-800/50 rounded-md text-xs min-w-[140px] p-1">
                                          <div className="px-2 py-1 text-xs text-gray-400 border-b border-gray-800/30 mb-1">Assign to module:</div>
                                          <SelectItem value="none" className="text-xs py-1.5 pl-2">No Module</SelectItem>
                                      {sections.map(section => (
                                            <SelectItem key={section.id} value={section.id.toString()} className="text-xs py-1.5 pl-2">
                                          {section.title}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                      
                                  <button
                                        className="p-2 rounded-full bg-red-500/10 text-red-400/60 hover:text-red-400 hover:bg-red-500/20 transition-all border border-red-500/10 hover:border-red-500/30 flex-shrink-0"
                                    title="Delete Video"
                                    onClick={() => setVideoToDelete(video.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                                  </div>
                                </div>
                          ))}
                    </div>
                        </div>
                        )}
                  </div>
                );
              })}

              {/* Unsectioned Videos */}
                  <div className="mt-10 mb-8 backdrop-blur-sm bg-cyber-dark-light/30 rounded-xl overflow-hidden border border-yellow-500/20 shadow-lg hover:shadow-yellow-500/10 hover:border-yellow-500/40 transition-all duration-300 group">
                    <div className="p-5 bg-gradient-to-r from-cyber-dark-light/50 to-cyber-dark/70 border-b border-yellow-500/20 relative overflow-hidden">
                      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center relative z-10 gap-3 sm:gap-0">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center group-hover:bg-yellow-500/20 transition-all duration-300">
                            <Layers className="h-5 w-5 text-yellow-500 group-hover:rotate-12 transition-transform duration-300" />
                          </div>
                          <div>
                            <h3 className="text-lg sm:text-xl font-bold text-yellow-500 group-hover:text-white transition-colors duration-300">
                              Unsectioned Videos
                            </h3>
                            <p className="text-gray-400 text-xs sm:text-sm">Videos that haven't been assigned to any module yet</p>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <span className="bg-cyber-dark/60 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs text-gray-300 border border-gray-700/50 flex items-center gap-2 group-hover:border-yellow-500/30 transition-all duration-300">
                            <span className="h-2 w-2 rounded-full bg-yellow-500/70 animate-pulse"></span>
                            {filteredVideos.filter(video => video.section_id === null || video.section_id === undefined).length} video{filteredVideos.filter(video => video.section_id === null || video.section_id === undefined).length !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                      <div className="absolute -right-16 -top-16 w-48 h-48 bg-yellow-500/5 rounded-full blur-3xl opacity-70 group-hover:opacity-100 transition-opacity"></div>
                    </div>
                    
                    {filteredVideos.filter(video => video.section_id === null || video.section_id === undefined).length === 0 ? (
                      <div className="p-8 sm:p-12 text-center">
                        <div className="inline-flex mx-auto items-center justify-center w-16 sm:w-20 h-16 sm:h-20 rounded-full bg-cyber-dark-light/50 mb-4 backdrop-blur-sm border border-green-500/20">
                          <Check className="h-8 w-8 sm:h-10 sm:w-10 text-green-500" />
                        </div>
                        <p className="text-gray-300 mb-3 text-base sm:text-lg">All videos have been organized into modules</p>
                        <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">Great job keeping your content structured and organized!</p>
                      </div>
                    ) : (
                      <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-5">
                          {filteredVideos.filter(video => video.section_id === null || video.section_id === undefined).map((video) => (
                            <div key={video.id} className="group/card bg-cyber-dark/60 backdrop-blur-sm rounded-lg overflow-hidden border border-gray-800/50 hover:border-yellow-500/40 hover:shadow-md hover:shadow-yellow-500/5 transition-all duration-300 flex flex-col transform hover:-translate-y-1">
                              <div className="relative h-40 overflow-hidden">
                                {video.thumbnail_url ? (
                                  <img 
                                    src={video.thumbnail_url} 
                                    alt={video.title} 
                                    className="w-full h-full object-cover brightness-90 group-hover/card:brightness-110 transition-all duration-300"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gray-800/80 flex items-center justify-center">
                                    <Play className="h-10 w-10 text-gray-500 group-hover/card:text-yellow-500 transition-colors duration-300" />
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-cyber-dark via-cyber-dark/70 to-transparent opacity-80"></div>
                                
                                <div className="absolute top-3 right-3 flex space-x-1">
                                  {video.status === 'published' ? (
                                    <span className="w-3 h-3 rounded-full bg-green-500 ring-1 ring-green-500/30 ring-offset-1 ring-offset-black/10"></span>
                                  ) : (
                                    <span className="w-3 h-3 rounded-full bg-yellow-500 ring-1 ring-yellow-500/30 ring-offset-1 ring-offset-black/10"></span>
                                  )}
                              </div>
                                
                                <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm px-2.5 py-1.5 rounded text-xs text-white/90">
                              {video.duration ? formatDuration(video.duration) : 'N/A'}
                                  </div>
                                
                                <div className="absolute bottom-3 left-3 bg-cyber-dark/80 backdrop-blur-sm px-2.5 py-1.5 rounded-sm text-xs text-white/90 border border-yellow-500/20">
                                  #{video.sequence}
                                  </div>
                                
                                <button
                                  className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity"
                                  title="Preview Video"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePreviewVideo(video.video_url);
                                  }}
                                >
                                  <div className="p-3 rounded-full bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30 transition-colors border border-yellow-500/40 transform group-hover/card:scale-110 transition-transform">
                                    <Play className="h-6 w-6" />
                                  </div>
                                </button>
                              </div>
                              
                              <div className="p-4 flex flex-col">
                                <div className="flex items-center gap-3">
                                  <h4 className="text-sm font-medium text-white line-clamp-2 leading-snug group-hover/card:text-yellow-500 transition-colors duration-300 flex-1" title={video.title}>
                                    {video.title}
                                  </h4>
                                  
                                <Select
                                    value={video.section_id ? video.section_id.toString() : 'none'}
                                  onValueChange={(value) => handleSectionChange(video.id, value)}
                                >
                                    <SelectTrigger className="h-8 w-8 p-0 bg-transparent border-0 hover:bg-cyber-dark-light/30 focus:ring-0 focus:ring-offset-0 rounded-full transition-colors flex-shrink-0">
                                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-yellow-500/70">
                                        <path d="M6 9a6 6 0 0 1 6-6h6a6 6 0 0 1 0 12h-3"></path>
                                        <path d="M6 15a6 6 0 0 0 6 6h6a6 6 0 0 0 0-12h-3"></path>
                                      </svg>
                                  </SelectTrigger>
                                    <SelectContent className="bg-cyber-dark/95 border border-gray-800/50 rounded-md text-xs min-w-[140px] p-1">
                                      <div className="px-2 py-1 text-xs text-gray-400 border-b border-gray-800/30 mb-1">Assign to module:</div>
                                      <SelectItem value="none" className="text-xs py-1.5 pl-2">No Module</SelectItem>
                                    {sections.map(section => (
                                        <SelectItem key={section.id} value={section.id.toString()} className="text-xs py-1.5 pl-2">
                                        {section.title}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                  
                                <button
                                    className="p-2 rounded-full bg-red-500/10 text-red-400/60 hover:text-red-400 hover:bg-red-500/20 transition-all border border-red-500/10 hover:border-red-500/30 flex-shrink-0"
                                  title="Delete Video"
                                  onClick={() => setVideoToDelete(video.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                              </div>
                            </div>
                          ))}
                        </div>
                    </div>
                    )}
                  </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      
      {/* Add YouTube Video Dialog */}
      {selectedCourse && (
        <AddYouTubeVideoDialog
          courseId={selectedCourse}
          open={isAddVideoDialogOpen}
          onOpenChange={setIsAddVideoDialogOpen}
          onVideoAdded={() => fetchVideos(selectedCourse)}
        />
      )}
      
      {/* Manage Sections Dialog */}
      {selectedCourse && (
        <SectionManagementDialog
          courseId={selectedCourse}
          open={isSectionDialogOpen}
          onOpenChange={setIsSectionDialogOpen}
          onSectionsUpdated={() => {
            fetchSections(selectedCourse);
            fetchVideos(selectedCourse);
          }}
        />
      )}
      
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!videoToDelete} onOpenChange={(open) => !open && setVideoToDelete(null)}>
        <AlertDialogContent className="bg-cyber-dark/90 backdrop-blur-md border border-red-500/30 text-white rounded-xl overflow-hidden">
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-red-500/5 rounded-full blur-3xl opacity-70"></div>
          
          <AlertDialogHeader className="relative z-10">
            <AlertDialogTitle className="text-red-400 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-trash-2">
                <path d="M3 6h18"></path>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                <line x1="10" x2="10" y1="11" y2="17"></line>
                <line x1="14" x2="14" y1="11" y2="17"></line>
              </svg>
              Delete Video
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              Are you sure you want to delete this video? This action cannot be undone and the video will be permanently removed from the course.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="relative z-10 border-t border-gray-800/50 mt-4 pt-4">
            <AlertDialogCancel 
              className="bg-transparent border border-gray-700/50 text-gray-300 hover:bg-cyber-dark-light/50 hover:border-gray-600 transition-colors rounded-lg"
              disabled={isDeletingVideo}
                >
                  Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              className="bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/50 hover:border-red-500/70 rounded-lg transition-all hover:shadow-md hover:shadow-red-500/20"
              onClick={handleDeleteVideo}
              disabled={isDeletingVideo}
            >
              {isDeletingVideo ? (
                <>
                  <Spinner className="h-4 w-4 mr-2" />
                  Deleting...
                </>
              ) : (
                'Delete Video'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminVideoManagement;
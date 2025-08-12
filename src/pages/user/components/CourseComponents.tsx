import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import ReactPlayer from 'react-player/lazy';
import { 
  ArrowLeft, 
  PlayCircle, 
  Download, 
  ChevronRight,
  BookOpen,
  FileText,
  Video,
  File,
  MessageSquare,
  Star,
  Send,
  ThumbsUp,
  Pause,
  Play,
  Maximize,
  Minimize
} from 'lucide-react';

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

type TabType = 'content' | 'resources' | 'reviews';

// Create utility functions
// Format date for display without year
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric'
  });
};

// Format time in seconds to mm:ss
export const formatTime = (seconds: number): string => {
  const date = new Date(seconds * 1000);
  const mm = date.getUTCMinutes();
  const ss = date.getUTCSeconds().toString().padStart(2, '0');
  return `${mm}:${ss}`;
};

// Create a component for the course header
export const CourseHeader: React.FC<{  course: Course | null;  videoCount: number;  resourceCount: number;  onBackClick: () => void;}> = ({ course, videoCount, resourceCount, onBackClick }) => {  
  const [onlineStudents, setOnlineStudents] = useState<number>(
    // Generate random number between 5-25 initially
    Math.floor(Math.random() * 20) + 5
  );
  
  // Simulate fluctuating online student count
  useEffect(() => {
    const interval = setInterval(() => {
      // Randomly fluctuate between -2 and +3 students
      const fluctuation = Math.floor(Math.random() * 6) - 2;
      setOnlineStudents(prev => {
        // Ensure count stays between 3 and 30
        const newCount = prev + fluctuation;
        return Math.max(3, Math.min(30, newCount));
      });
    }, 15000); // Update every 15 seconds
    
    return () => clearInterval(interval);
  }, []);

  return (    <div className="bg-black p-6 border-b border-neon-green/20">      <button         onClick={onBackClick}         className="mb-4 flex items-center text-neon-green hover:text-neon-green/80 text-sm"      >        <ArrowLeft className="h-4 w-4 mr-1" />        <span>Back to courses</span>      </button>            <div className="text-neon-green uppercase text-sm font-mono tracking-wider mb-0.5">        Cyber Course      </div>      <h1 className="text-white text-2xl sm:text-3xl font-bold tracking-wide">        {course?.name}      </h1>      <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">        <div className="flex items-center">          <Video className="h-3 w-3 mr-1 text-neon-green" />          <span>{videoCount} videos</span>        </div>        <div className="flex items-center">          <File className="h-3 w-3 mr-1 text-neon-green" />          <span>{resourceCount} resources</span>        </div>
        <div className="flex items-center ml-auto">
          <div className="flex items-center bg-cyber-dark px-2 py-1 rounded-full border border-neon-green/20">
            <div className="h-2 w-2 rounded-full bg-neon-green animate-pulse mr-1.5"></div>
            <span className="text-[10px] text-neon-green">{onlineStudents} online</span>
          </div>
        </div>
      </div>    </div>  );
};

// Create a component for the stars rating
export const StarRating: React.FC<{
  rating: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
}> = ({ rating, interactive = false, onChange, size = 'md' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6'
  };
  
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => interactive && onChange?.(star)}
          className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} ${
            star <= rating ? 'text-yellow-400' : 'text-gray-400'
          } transition-all`}
          disabled={!interactive}
          aria-label={interactive ? `Rate ${star} stars` : `Rated ${rating} stars`}
        >
          <Star className={`${sizeClasses[size]}`} />
        </button>
      ))}
    </div>
  );
};

// Create a LazyLoad component to wrap sections that should load only when visible
export const LazyLoad: React.FC<{
  children: React.ReactNode;
  placeholder?: React.ReactNode;
  rootMargin?: string;
  className?: string;
}> = ({ children, placeholder, rootMargin = '200px', className = '' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const currentRef = containerRef.current;
    if (!currentRef) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
          
          // Set loaded after a short delay to allow for animation
          setTimeout(() => {
            setIsLoaded(true);
          }, 100);
        }
      },
      { rootMargin }
    );
    
    observer.observe(currentRef);
    
    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [rootMargin]);
  
  return (
    <div 
      ref={containerRef} 
      className={`${className} ${isVisible ? 'lazy-loaded-content' : 'lazy-loading'}`}
    >
      {isVisible ? (
        <div className={isLoaded ? 'lazy-fade-in' : ''}>
          {children}
        </div>
      ) : placeholder || (
        <div className="py-8 flex items-center justify-center">
          <div className="lazy-spinner"></div>
        </div>
      )}
    </div>
  );
};

// Create a component for the content tabs
export const TabNavigation: React.FC<{
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  commentCount: number;
  resourceCount: number;
  reviewCount: number;
}> = ({ activeTab, onTabChange, commentCount, resourceCount, reviewCount }) => {
  return (
    <div className="border-b border-neon-green/20 mb-1 pb-0.5">
      <div className="flex justify-between w-full overflow-x-auto no-select py-1">
        <button
          className={`py-2 xs:py-3 px-2 xs:px-4 text-xs sm:text-sm font-medium relative flex-1 transition-colors ${
            activeTab === 'content' 
              ? 'course-tab-active cyber-text-glow' 
              : 'course-tab-inactive'
          }`}
          onClick={() => onTabChange('content')}
          role="tab"
          aria-selected={activeTab === 'content'}
          aria-controls="content-panel"
          aria-label="Discussion tab"
        >
          <div className="flex items-center justify-center">
            <MessageSquare className="h-4 w-4 mr-1" />
            <span className="text-[11px] xs:text-xs sm:text-sm">Discussion</span>
            <span className="ml-1 xs:ml-2 text-[10px] xs:text-xs bg-cyber-darker px-1 xs:px-1.5 py-0.5 rounded-full border border-neon-green/20 min-w-[16px] text-center">
              {commentCount}
            </span>
          </div>
        </button>
        
        <button
          className={`py-2 xs:py-3 px-2 xs:px-4 text-xs sm:text-sm font-medium relative flex-1 transition-colors ${
            activeTab === 'resources' 
              ? 'course-tab-active cyber-text-glow'
              : 'course-tab-inactive'
          }`}
          onClick={() => onTabChange('resources')}
          role="tab"
          aria-selected={activeTab === 'resources'}
          aria-controls="resources-panel"
          aria-label="Resources tab"
        >
          <div className="flex items-center justify-center">
            <Download className="h-4 w-4 mr-1" />
            <span className="text-[11px] xs:text-xs sm:text-sm">Resources</span>
            <span className="ml-1 xs:ml-2 text-[10px] xs:text-xs bg-cyber-darker px-1 xs:px-1.5 py-0.5 rounded-full border border-neon-green/20 min-w-[16px] text-center">
              {resourceCount}
            </span>
          </div>
        </button>
        
        <button
          className={`py-2 xs:py-3 px-2 xs:px-4 text-xs sm:text-sm font-medium relative flex-1 transition-colors ${
            activeTab === 'reviews' 
              ? 'course-tab-active cyber-text-glow'
              : 'course-tab-inactive'
          }`}
          onClick={() => onTabChange('reviews')}
          role="tab"
          aria-selected={activeTab === 'reviews'}
          aria-controls="reviews-panel"
          aria-label="Reviews tab"
        >
          <div className="flex items-center justify-center">
            <Star className="h-4 w-4 mr-1" />
            <span className="text-[11px] xs:text-xs sm:text-sm">Reviews</span>
            <span className="ml-1 xs:ml-2 text-[10px] xs:text-xs bg-cyber-darker px-1 xs:px-1.5 py-0.5 rounded-full border border-neon-green/20 min-w-[16px] text-center">
              {reviewCount}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};

// Video player component
interface VideoPlayerProps {
  video: Video;
  onVideoEnd: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ video, onVideoEnd }) => {
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [played, setPlayed] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [controlsTimeout, setControlsTimeout] = useState<NodeJS.Timeout | null>(null);
  
  const videoRef = useRef<ReactPlayer>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);

  // Handle play/pause toggle
  const handlePlayPause = () => {
    setPlaying(!playing);
  };

  // Handle seek change
  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPlayed(parseFloat(e.target.value));
  };

  // Handle seek mouse down
  const handleSeekMouseDown = () => {
    setSeeking(true);
  };

  // Handle seek mouse up
  const handleSeekMouseUp = (e: React.MouseEvent<HTMLInputElement>) => {
    setSeeking(false);
    if (videoRef.current) {
      videoRef.current.seekTo(parseFloat((e.target as HTMLInputElement).value));
    }
  };

  // Handle touch input on progress bar
  const handleTouchSeek = (e: React.TouchEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const input = e.target as HTMLInputElement;
    const value = parseFloat(input.value);
    setPlayed(value);
    videoRef.current.seekTo(value);
  };

  // Handle volume change
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(parseFloat(e.target.value));
  };

  // Handle progress update
  const handleProgress = (state: { played: number; playedSeconds: number; loaded: number; loadedSeconds: number }) => {
    if (!seeking) {
      setPlayed(state.played);
    }
  };

  // Handle video duration
  const handleDuration = (duration: number) => {
    setDuration(duration);
  };
  
  // Toggle fullscreen mode
  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  // Show controls on container tap/hover
  const handleShowControls = () => {
    setShowControls(true);
    
    // Clear any existing timeout
    if (controlsTimeout) {
      clearTimeout(controlsTimeout);
    }
    
    // Set a timeout to hide controls after 3 seconds
    const timeout = setTimeout(() => {
      setShowControls(false);
    }, 3000);
    
    setControlsTimeout(timeout);
  };

  // Clean up timeout on unmount
  React.useEffect(() => {
    return () => {
      if (controlsTimeout) {
        clearTimeout(controlsTimeout);
      }
    };
  }, [controlsTimeout]);
  
  return (
    <div className="mb-6">
      <div 
        className="bg-cyber-darker overflow-hidden rounded-lg border border-neon-green/20 shadow-lg mb-3 relative"
        ref={playerContainerRef}
        onMouseMove={handleShowControls}
        onTouchStart={handleShowControls}
      >
        <div 
          className="aspect-video cursor-pointer" 
          onClick={handlePlayPause}
        >
          <ReactPlayer
            ref={videoRef}
            url={video.video_url}
            width="100%"
            height="100%"
            playing={playing}
            volume={volume}
            onProgress={handleProgress}
            onDuration={handleDuration}
            onEnded={onVideoEnd}
            onPause={() => setPlaying(false)}
            onPlay={() => setPlaying(true)}
            config={{
              file: {
                attributes: {
                  controlsList: 'nodownload'
                }
              },
              youtube: {
                playerVars: {
                  modestbranding: 1,
                  rel: 0
                }
              }
            }}
          />
          
          {/* Big play button overlay for mobile */}
          {!playing && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <button
                onClick={handlePlayPause}
                className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-neon-green/30 backdrop-blur-sm flex items-center justify-center border-2 border-neon-green"
                aria-label="Play video"
              >
                <Play className="h-8 w-8 md:h-10 md:w-10 text-white ml-1" />
              </button>
            </div>
          )}
        </div>
        
        {/* Custom controls overlay */}
        <div 
          className={`bg-gradient-to-t from-black/80 to-transparent absolute bottom-0 left-0 right-0 p-3 transition-opacity ${
            (showControls || !playing) ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex flex-col w-full">
            {/* Progress bar */}
            <div className="px-1 py-2">
              <input
                type="range"
                min={0}
                max={0.999999}
                step="any"
                value={played}
                onMouseDown={handleSeekMouseDown}
                onChange={handleSeekChange}
                onMouseUp={handleSeekMouseUp}
                onTouchEnd={handleTouchSeek}
                className="w-full h-1.5 bg-gray-600 appearance-none rounded-full cursor-pointer touch-manipulation"
                style={{
                  background: `linear-gradient(to right, #00ff41 0%, #00ff41 ${played * 100}%, #4b5563 ${played * 100}%, #4b5563 100%)`,
                  WebkitAppearance: 'none'
                }}
                aria-label="Seek video position"
              />
            </div>
            
            {/* Controls */}
            <div className="flex justify-between items-center mt-1">
              <div className="flex items-center space-x-3">
                <button 
                  onClick={handlePlayPause}
                  className="text-white hover:text-neon-green transition-colors p-1.5"
                  aria-label={playing ? 'Pause video' : 'Play video'}
                >
                  {playing ? (
                    <Pause className="h-5 w-5" />
                  ) : (
                    <Play className="h-5 w-5" />
                  )}
                </button>
                
                {/* Hide volume control on small screens */}
                <div className="hidden sm:flex items-center space-x-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step="any"
                    value={volume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1.5 bg-gray-600 appearance-none rounded-full cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #00ff41 0%, #00ff41 ${volume * 100}%, #4b5563 ${volume * 100}%, #4b5563 100%)`,
                      WebkitAppearance: 'none'
                    }}
                    aria-label="Volume"
                  />
                </div>
                
                <div className="text-xs font-mono text-white">
                  {formatTime(played * duration)} / {formatTime(duration)}
                </div>
              </div>
              
              <button 
                onClick={toggleFullscreen}
                className="text-white hover:text-neon-green transition-colors p-1.5"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? (
                  <Minimize className="h-5 w-5" />
                ) : (
                  <Maximize className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Comments component
interface CommentsProps {
  comments: Comment[];
  onAddComment: (text: string) => Promise<void>;
  onLikeComment: (id: number) => Promise<void>;
}

export const CommentsSection: React.FC<CommentsProps> = ({ comments, onAddComment, onLikeComment }) => {
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const commentsRef = useRef<HTMLDivElement>(null);
  
  const handleSubmit = async () => {
    if (!commentText.trim()) return;
    
    try {
      setIsSubmitting(true);
      await onAddComment(commentText);
      setCommentText('');
      
      // Scroll to the top of comments when new comment is added
      if (commentsRef.current) {
        commentsRef.current.scrollTop = 0;
      }
    } catch (error) {
      console.error('Failed to submit comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Split comments into chunks for lazy loading
  const commentsChunks = useCallback(() => {
    const chunkSize = 5;
    const result = [];
    for (let i = 0; i < comments.length; i += chunkSize) {
      result.push(comments.slice(i, i + chunkSize));
    }
    return result;
  }, [comments]);

  // Update the like handler
  const handleLike = async (id: number) => {
    try {
      await onLikeComment(id);
    } catch (error) {
      console.error('Error liking comment:', error);
    }
  };

  return (
    <div className="mb-3 sm:mb-4 bg-cyber-darker p-2 sm:p-4 rounded-lg border border-neon-green/20 shadow-md relative overflow-hidden" role="region" aria-label="Discussion">
      <div className="relative">
        <textarea 
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Share your thoughts or ask a question..."
          className="w-full pt-2 sm:pt-3 pb-12 px-2 sm:px-4 bg-cyber-dark border border-neon-green/30 rounded-lg text-white text-[11px] xs:text-xs sm:text-sm resize-none focus:outline-none focus:ring-2 focus:ring-neon-green/50 min-h-[90px] sm:min-h-[100px] placeholder-gray-500"
          aria-label="Add a comment"
        />
        
        <div className="absolute bottom-0 right-0 p-2 flex items-center space-x-2">
          <div className="text-[10px] xs:text-xs text-gray-500 font-mono">
            {commentText.length > 0 ? `${commentText.length} chars` : 'Type something...'}
          </div>
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting || !commentText.trim()}
            className={`px-2 sm:px-4 py-1 sm:py-2 rounded-md transition-colors min-h-[40px] touch-manipulation ${
              commentText.trim() 
                ? 'bg-neon-green hover:bg-neon-green/80 text-black shadow-[0_0_10px_rgba(0,255,65,0.3)]' 
                : 'bg-gray-700 text-gray-400 cursor-not-allowed'
            }`}
            aria-label="Send comment"
          >
            <span className="font-medium text-sm">Send</span>
            <Send className="h-3.5 w-3.5 ml-1 inline-block" />
          </button>
        </div>
      </div>
      
      {/* Comments list */}
      <div className="mt-4 comments-scrollable pr-2 space-y-3 sm:space-y-4" ref={commentsRef}>
        {comments.length > 0 ? (
          <div className="space-y-3 sm:space-y-4">
            {commentsChunks().map((chunk, chunkIndex) => (
              <LazyLoad key={`comment-chunk-${chunkIndex}`}>
                <div className="space-y-3 sm:space-y-4">
                  {chunk.map(comment => (
                    <div key={comment.id} className="pb-3 sm:pb-5 last:pb-0">
                      <div className="flex flex-col">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-white font-medium bg-cyber-dark px-2 py-0.5 rounded text-xs sm:text-sm">{comment.user_name}</p>
                          <span className="text-[10px] xs:text-xs text-gray-400 font-mono">{formatDate(comment.created_at)}</span>
                        </div>
                        
                        <div className="ml-2 relative">
                          <div className="absolute top-0 left-0 w-[1px] h-full bg-neon-green/10"></div>
                          <p className="text-gray-300 pl-3 text-[11px] xs:text-xs sm:text-sm leading-tight sm:leading-normal">{comment.content}</p>
                          
                          <div className="flex items-center mt-2 sm:mt-3 text-xs text-gray-400 pl-3">
                            <button 
                              onClick={() => handleLike(comment.id)}
                              className="flex items-center hover:text-neon-green transition-colors bg-cyber-dark px-2 py-1 rounded-full min-h-[32px] min-w-[50px] touch-manipulation"
                              aria-label={`Like comment (${comment.likes} likes)`}
                            >
                              <ThumbsUp className="h-3 w-3 mr-1" />
                              <span>{comment.likes}</span>
                            </button>
                            <button 
                              className="ml-2 sm:ml-3 hover:text-neon-green transition-colors bg-cyber-dark px-2 py-1 rounded-full min-h-[32px] min-w-[50px] touch-manipulation"
                              aria-label="Reply to comment"
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </LazyLoad>
            ))}
          </div>
        ) : (
          <div className="text-center py-3 sm:py-4">
            <p className="text-gray-400 text-xs sm:text-sm">No comments yet. Be the first to start the discussion!</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Reviews component
export const ReviewsSection = ({ 
  reviews, 
  onAddReview,
  onMarkReviewHelpful
}: { 
  reviews: Review[], 
  onAddReview: (text: string, rating: number) => Promise<any>,
  onMarkReviewHelpful: (reviewId: number) => Promise<any>
}) => {
  const [newReview, setNewReview] = useState('');
  const [userRating, setUserRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Group reviews by rating for statistics
  const reviewStats = useMemo(() => {
    const stats = {
      total: reviews.length,
      average: 0,
      distribution: [0, 0, 0, 0, 0] // 5 stars to 1 star
    };
    
    if (reviews.length > 0) {
      let sum = 0;
      reviews.forEach(review => {
        sum += review.rating;
        if (review.rating >= 1 && review.rating <= 5) {
          stats.distribution[5 - review.rating]++;
        }
      });
      stats.average = sum / reviews.length;
    }
    
    return stats;
  }, [reviews]);
  
  const handleSubmit = async () => {
    if (!newReview.trim() && userRating === 0) return;
    
    try {
      setIsSubmitting(true);
      await onAddReview(newReview, userRating);
      setNewReview('');
      setUserRating(0);
    } catch (error) {
      console.error('Error submitting review:', error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Split reviews into chunks for lazy loading
  const reviewChunks = useCallback(() => {
    const chunkSize = 3;
    const result = [];
    for (let i = 0; i < reviews.length; i += chunkSize) {
      result.push(reviews.slice(i, i + chunkSize));
    }
    return result;
  }, [reviews]);

  // Handle marking a review as helpful
  const handleHelpfulClick = async (reviewId: number) => {
    try {
      await onMarkReviewHelpful(reviewId);
    } catch (error) {
      console.error('Error marking review as helpful:', error);
    }
  };

  return (
    <div className="mb-3 sm:mb-4 bg-cyber-darker p-2 sm:p-4 rounded-lg border border-neon-green/20 shadow-md relative overflow-hidden" role="region" aria-label="Reviews">
      <div className="relative">
        <div className="mb-4 sm:mb-5 flex">
          <div className="min-h-[60px] w-1.5 bg-gradient-to-b from-neon-green via-cyan-400 to-blue-500 rounded-full mr-3"></div>
          <div className="flex flex-col">
            <span className="bg-gradient-to-r from-neon-green to-blue-400 bg-clip-text text-transparent font-semibold tracking-wide text-base mb-2">Rate this course</span>
            <StarRating rating={userRating} interactive onChange={setUserRating} />
          </div>
        </div>
        
        <textarea 
          value={newReview}
          onChange={(e) => setNewReview(e.target.value)}
          placeholder="Share your experience with this course..."
          className="w-full pt-2 sm:pt-3 pb-12 px-2 sm:px-4 bg-cyber-dark border border-neon-green/30 rounded-lg text-white text-[11px] xs:text-xs sm:text-sm resize-none focus:outline-none focus:ring-2 focus:ring-neon-green/50 min-h-[90px] sm:min-h-[100px] placeholder-gray-500"
          aria-label="Add a review"
        />
        
        <div className="absolute bottom-0 right-0 p-2 flex items-center space-x-2">
          <div className="text-[8px] xs:text-xs sm:text-[10px] text-gray-500 font-mono xs:whitespace-normal">
            {userRating === 0 ? 'Choose Rating to Submit Review' : ''}
          </div>
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting || !newReview.trim() || userRating === 0}
            className={`px-2 xs:px-3 py-1 rounded-md transition-colors min-h-[32px] xs:min-h-[40px] touch-manipulation flex items-center justify-center ${
              newReview.trim() && userRating > 0
                ? 'bg-neon-green hover:bg-neon-green/80 text-black shadow-[0_0_10px_rgba(0,255,65,0.3)]' 
                : 'bg-gray-700 text-gray-400 cursor-not-allowed'
            }`}
            aria-label="Submit review"
          >
            <span className="hidden xs:inline font-medium xs:text-sm">{isSubmitting ? 'Submitting...' : 'Submit'}</span>
            <Send className="h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-5 sm:w-5 md:h-6 md:w-6 xs:ml-2 sm:ml-3" />
          </button>
        </div>
      </div>
      
      {/* Show course rating stats */}
      {reviews.length > 0 && (
        <div className="mt-6 mb-5">
          <h3 className="flex items-center pl-2 mb-3">
            <div className="w-1 h-6 bg-gradient-to-b from-neon-green to-blue-500 rounded-full mr-2"></div>
            <span className="bg-gradient-to-r from-neon-green to-blue-400 bg-clip-text text-transparent font-bold tracking-wider uppercase text-base">Course Rating</span>
          </h3>
          <div className="bg-cyber-dark rounded-lg p-3">
            <div className="flex flex-col xs:flex-row items-center gap-3 xs:gap-5 mb-2">
              <div className="flex flex-col items-center">
                <div className="text-2xl font-bold text-white">{reviewStats.average.toFixed(1)}</div>
                <StarRating rating={Math.round(reviewStats.average)} size="sm" />
                <div className="text-xs text-gray-500 mt-0.5">{reviewStats.total} reviews</div>
              </div>
              
              <div className="flex-1 w-full xs:w-auto">
                {[5, 4, 3, 2, 1].map(star => (
                  <div key={star} className="flex items-center gap-1 mb-1 last:mb-0">
                    <div className="flex items-center w-9">
                      <span className="text-[10px] xs:text-xs text-gray-300">{star}</span>
                      <Star className="h-2.5 w-2.5 ml-0.5 text-yellow-400" />
                    </div>
                    <div className="flex-1 bg-cyber-darker h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-yellow-400 h-full"
                        style={{
                          width: reviewStats.total ? `${(reviewStats.distribution[5 - star] / reviewStats.total) * 100}%` : '0%'
                        }}
                      />
                    </div>
                    <div className="w-6 text-[10px] xs:text-xs text-gray-500 text-right">
                      {reviewStats.distribution[5 - star]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Reviews list */}
      <div className="mt-4 comments-scrollable pr-2 space-y-3 sm:space-y-4">
        {reviews.length > 0 ? (
          <div className="space-y-3 sm:space-y-4">
            {reviewChunks().map((chunk, chunkIndex) => (
              <LazyLoad key={`review-chunk-${chunkIndex}`} rootMargin="300px">
                <div className="space-y-3 sm:space-y-4">
                  {chunk.map(review => (
                    <div key={review.id} className="pb-3 sm:pb-5 last:pb-0">
                      <div className="flex flex-col">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-white font-medium bg-cyber-dark px-2 py-0.5 rounded text-xs sm:text-sm">{review.user_name}</p>
                          <span className="text-[10px] xs:text-xs text-gray-400 font-mono">{formatDate(review.created_at)}</span>
                        </div>
                        
                        <div className="ml-2 relative">
                          <div className="absolute top-0 left-0 w-[1px] h-full bg-neon-green/10"></div>
                          <div className="pl-3">
                            <div className="mb-1 sm:mb-2">
                              <StarRating rating={review.rating} size="sm" />
                            </div>
                            <p className="text-gray-300 text-[11px] xs:text-xs sm:text-sm leading-tight sm:leading-normal">{review.content}</p>
                          </div>
                          
                          <div className="flex items-center mt-2 sm:mt-3 text-xs text-gray-400 pl-3">
                            <button 
                              onClick={() => handleHelpfulClick(review.id)}
                              className={`flex items-center transition-colors bg-cyber-dark px-2 py-1 rounded-full min-h-[32px] min-w-[60px] touch-manipulation ${
                                review.marked_helpful 
                                  ? 'text-neon-green bg-cyber-dark/80' 
                                  : 'text-gray-400 hover:text-neon-green'
                              }`}
                              aria-label="Mark review as helpful"
                              aria-pressed={review.marked_helpful}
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
              </LazyLoad>
            ))}
          </div>
        ) : (
          <div className="text-center py-3 sm:py-4">
            <p className="text-gray-400 text-xs sm:text-sm">No reviews yet. Be the first to leave a review!</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Resources component
interface ResourcesProps {
  resources: Resource[];
}

export const ResourcesSection: React.FC<ResourcesProps> = ({ resources }) => {
  // Group resources by type for better organization
  const groupedResources = useCallback(() => {
    const grouped: Record<string, Resource[]> = {};
    resources.forEach(resource => {
      const type = resource.file_type || 'Other';
      if (!grouped[type]) {
        grouped[type] = [];
      }
      grouped[type].push(resource);
    });
    return grouped;
  }, [resources]);

  return (
    <div className="mb-3 sm:mb-4 bg-cyber-darker p-2 sm:p-4 rounded-lg border border-neon-green/20 shadow-md" role="region" aria-label="Resources">
      {resources.length > 0 ? (
        <LazyLoad>
          <div className="space-y-4">
            {Object.entries(groupedResources()).map(([type, typeResources]) => (
              <div key={type} className="mb-4 last:mb-0">
                <h3 className="text-white font-medium mb-2 flex items-center ml-1">
                  {type === 'pdf' && <FileText className="h-4 w-4 mr-2 text-red-400" />}
                  {type === 'doc' && <FileText className="h-4 w-4 mr-2 text-blue-400" />}
                  {type === 'code' && <FileText className="h-4 w-4 mr-2 text-green-400" />}
                  {type === 'video' && <Video className="h-4 w-4 mr-2 text-purple-400" />}
                  {type === 'Other' && <File className="h-4 w-4 mr-2 text-gray-400" />}
                  <span className="text-xs uppercase tracking-wider">{type} files</span>
                </h3>
                
                <div className="space-y-2">
                  {typeResources.map(resource => (
                    <a 
                      key={resource.id}
                      href={resource.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-2 sm:p-3 bg-cyber-dark rounded-lg hover:bg-cyber-dark/70 transition-colors min-h-[56px] touch-manipulation"
                      aria-label={`Download ${resource.title} (${resource.file_type})`}
                    >
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded bg-neon-green/10 flex items-center justify-center mr-2 sm:mr-3 flex-shrink-0">
                        <Download className="h-4 w-4 sm:h-5 sm:w-5 text-neon-green" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-white truncate">{resource.title}</p>
                        <p className="text-[10px] xs:text-xs text-gray-400 uppercase">{resource.file_type}</p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </LazyLoad>
      ) : (
        <div className="flex flex-col items-center justify-center h-32 sm:h-40 text-center">
          <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-gray-500 mb-2" />
          <p className="text-gray-400 text-sm">No resources available for this course</p>
        </div>
      )}
    </div>
  );
};

// CourseNavigation component
interface CourseNavigationProps {
  sections: Section[];
  videos: Video[];
  currentVideoId: number | null;
  onSelectVideo: (video: Video) => void;
}

export const CourseNavigation: React.FC<CourseNavigationProps> = ({ 
  sections, 
  videos, 
  currentVideoId, 
  onSelectVideo 
}) => {
  return (
    <div className="course-navigation">
      <div className="course-navigation-inner p-2 sm:p-3">
        {sections.length > 0 ? (
          <div className="space-y-3 sm:space-y-4 pb-6">
            {sections.map((section, index) => {
              const sectionVideos = videos.filter(v => v.section_id === section.id);
              const totalMinutes = sectionVideos.reduce(
                (acc, video) => acc + Math.round(video.duration / 60), 0
              );
              
              return (
                <div key={section.id} className="rounded-lg overflow-hidden bg-gradient-to-r from-black to-[#030507] shadow-lg">
                  <details open={index === 0 ? true : false} className="group">
                    <summary className="flex items-center justify-between p-3 sm:p-4 cursor-pointer focus:outline-none min-h-[54px] touch-manipulation">
                      <div className="flex items-center space-x-3 flex-1">
                        <div className="flex-1">
                          <div className="text-xs uppercase tracking-wider text-neon-green/70 font-mono mb-0.5">Module {index + 1}</div>
                          <h2 className="text-white font-medium leading-tight tracking-wide">{section.title}</h2>
                          <div className="flex items-center mt-1 text-xs text-gray-400">
                            <span>{sectionVideos.length} lessons</span>
                            <span className="mx-2">•</span>
                            <span>{totalMinutes} min</span>
                          </div>
                        </div>
                      </div>
                      <div className="transform transition-transform group-open:rotate-180 flex-shrink-0 bg-black rounded-full p-1">
                        <ChevronRight className="h-5 w-5 text-neon-green" />
                      </div>
                    </summary>
                    <div className="module-content-scrollable pl-2 sm:pl-4 pr-1 sm:pr-2 pb-2 sm:pb-3">
                      <div className="pr-1">
                        {sectionVideos.map((video, videoIndex) => (
                          <button
                            key={video.id}
                            onClick={() => onSelectVideo(video)}
                            className={`flex items-center w-full text-left p-2 sm:p-3 rounded-lg transition-all hover:bg-black/80 my-1 min-h-[60px] touch-manipulation ${
                              currentVideoId === video.id ? 'bg-black border-l-2 border-neon-green shadow-[0_0_10px_rgba(0,255,65,0.2)]' : 'border-l-2 border-transparent'
                            }`}
                          >
                            <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mr-3 bg-black border border-neon-green/30">
                              <span className="font-mono text-xs text-neon-green">{videoIndex + 1}</span>
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white truncate">{video.title}</p>
                              <div className="flex items-center text-xs text-gray-500 mt-1">
                                <PlayCircle className="h-3 w-3 mr-1 text-neon-green/70" />
                                <span>{Math.round(video.duration / 60)} min</span>
                              </div>
                            </div>
                            
                            {currentVideoId === video.id && (
                              <div className="ml-2 flex-shrink-0 w-2 h-2 rounded-full bg-neon-green animate-pulse"></div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-40 text-center p-4">
            <div className="w-16 h-16 rounded-full bg-cyber-dark flex items-center justify-center mb-4">
              <BookOpen className="h-6 w-6 text-gray-500" />
            </div>
            <p className="text-gray-400">No course sections available.</p>
          </div>
        )}
      </div>
    </div>
  );
}; 
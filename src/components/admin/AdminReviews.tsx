import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  MessageSquare, Star, ThumbsUp, 
  Search, RefreshCw, Trash2, Flag,
  MoreHorizontal, User, Mail, BookOpen, FilterX,
  Plus
} from 'lucide-react';
import { CalendarIcon } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/use-toast';
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import StarRating from '@/components/ui/StarRating';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { format } from 'date-fns';
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

interface Review {
  id: number;
  course_id: number;
  course_name: string;
  user_id: number;
  user_name: string;
  user_email: string;
  rating: number;
  content: string;
  created_at: string;
  updated_at: string;
  reports_count: number;
  helpful_count: number;
}

interface User {
  id: number;
  name: string;
  email: string;
}

// Function to highlight search term in text
const highlightSearchTerm = (text: string, searchTerm: string) => {
  if (!searchTerm.trim()) return text;
  
  const searchTermLower = searchTerm.toLowerCase().trim();
  
  if (!text.toLowerCase().includes(searchTermLower)) return text;
  
  const parts = text.split(new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  
  return parts.map((part, index) => 
    part.toLowerCase() === searchTermLower 
      ? <span key={index} className="bg-neon-green/20 text-neon-green font-medium px-0.5 rounded">{part}</span>
      : part
  );
};

// Add keyboard navigation helper for the StarRating component
const handleStarKeyDown = (
  e: React.KeyboardEvent<HTMLDivElement>,
  rating: number,
  onChange: (rating: number) => void
) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
    e.preventDefault();
    onChange(Math.min(rating + 1, 5));
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
    e.preventDefault();
    onChange(Math.max(rating - 1, 1));
  }
};

const AdminReviews = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [deleteLoading, setDeleteLoading] = useState<number | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filteredReviews, setFilteredReviews] = useState<Review[]>([]);
  const [currentTab, setCurrentTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchApplied, setSearchApplied] = useState(false);
  const [courseFilter, setCourseFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [courses, setCourses] = useState<{id: number, name: string}[]>([]);
  const [expandedReviews, setExpandedReviews] = useState<Record<number, boolean>>({});
  
  // New state for the create review dialog
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [newReview, setNewReview] = useState({
    courseId: '',
    userId: '',
    displayName: '',
    content: '',
    rating: 5,
    helpfulCount: 0,
    createdAt: new Date()
  });

  // Fetch reviews on component mount
  useEffect(() => {
    fetchReviews();
    fetchCourses();
    fetchUsers();
  }, []);
  
  // Apply filters whenever the filter criteria change
  useEffect(() => {
    if (!searchApplied) {
      applyFilters();
    }
  }, [reviews, currentTab, courseFilter, ratingFilter, sortBy, searchApplied]);
  
  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/api/admin/reviews');
      if (response.data.success) {
        setReviews(response.data.data);
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to fetch reviews",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('Error fetching reviews:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to load reviews",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchCourses = async () => {
    try {
      const response = await api.get('/api/admin/courses/list');
      if (response.data.success) {
        setCourses(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    }
  };
  
  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/admin/users');
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };
  
  const applyFilters = () => {
    let result = [...reviews];
    
    // Filter by search term - ONLY match review content
    if (searchTerm && searchApplied) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(review => 
        review.content.toLowerCase().includes(term)
      );
      
      // Log for debugging
      console.log(`Search applied: Found ${result.length} results for "${searchTerm}"`);
    }
    
    // Filter by course
    if (courseFilter !== 'all') {
      result = result.filter(review => review.course_id === parseInt(courseFilter));
    }
    
    // Filter by rating
    if (ratingFilter !== 'all') {
      result = result.filter(review => review.rating === parseInt(ratingFilter));
    }
    
    // Sort reviews
    result = result.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      } else if (sortBy === 'oldest') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      } else if (sortBy === 'highest_rated') {
        return b.rating - a.rating;
      } else if (sortBy === 'lowest_rated') {
        return a.rating - b.rating;
      } else if (sortBy === 'most_helpful') {
        return b.helpful_count - a.helpful_count;
      } else if (sortBy === 'most_reported') {
        return b.reports_count - a.reports_count;
      }
      return 0;
    });
    
    setFilteredReviews(result);
    return result; // Return for immediate use
  };
  
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy');
    } catch (e) {
      return 'Invalid date';
    }
  };
  
  const handleDeleteReview = async (reviewId: number) => {
    try {
      setDeleteLoading(reviewId);
      
      const response = await api.delete(`/api/admin/reviews/${reviewId}`);
      
      if (response.data.success) {
        // Update the reviews in the local state by removing the deleted one
        setReviews(prev => prev.filter(review => review.id !== reviewId));
        
        toast({
          title: "Review Deleted",
          description: "The review has been permanently deleted"
        });
      }
    } catch (error: any) {
      console.error(`Error deleting review ${reviewId}:`, error);
      
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to delete review",
        variant: "destructive"
      });
    } finally {
      setDeleteLoading(null);
    }
  };
  
  const handleSearch = () => {
    if (!searchTerm.trim()) {
      // If search is empty, just reset
      setSearchApplied(false);
      return;
    }
    
    setSearchApplied(true);
    
    // Apply filters with search
    const results = applyFilters();
    
    if (results.length === 0) {
      toast({
        title: "No Results",
        description: `No reviews found containing "${searchTerm}"`,
      });
    } else {
      toast({
        title: "Search Results",
        description: `Found ${results.length} reviews containing "${searchTerm}"`,
      });
    }
  };
  
  const clearSearch = () => {
    setSearchTerm('');
    setSearchApplied(false);
    
    toast({
      title: "Search Cleared",
      description: "Showing all reviews"
    });
  };
  
  const toggleReviewExpansion = (reviewId: number) => {
    setExpandedReviews(prev => ({
      ...prev,
      [reviewId]: !prev[reviewId]
    }));
  };
  
  const handleReviewKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, reviewId: number) => {
    // If Enter or Space is pressed on the review card, toggle expansion
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleReviewExpansion(reviewId);
    }
  };
  
  // New function to handle create review submission
  const handleCreateReview = async () => {
    // Validate inputs
    if (!newReview.courseId || !newReview.userId || !newReview.content || newReview.rating < 1) {
      toast({
        title: "Validation Error",
        description: "Please fill all required fields",
        variant: "destructive"
      });
      return;
    }
    
    try {
      setCreateLoading(true);
      
      const response = await api.post('/api/admin/reviews', {
        courseId: parseInt(newReview.courseId),
        userId: parseInt(newReview.userId),
        displayName: newReview.displayName.trim(),
        content: newReview.content,
        rating: newReview.rating,
        helpfulCount: newReview.helpfulCount,
        createdAt: newReview.createdAt.toISOString()
      });
      
      if (response.data.success) {
        toast({
          title: "Review Created",
          description: "The review has been successfully created"
        });
        
        // Close dialog and reset form
        setIsCreateDialogOpen(false);
        setNewReview({
          courseId: '',
          userId: '',
          displayName: '',
          content: '',
          rating: 5,
          helpfulCount: 0,
          createdAt: new Date()
        });
        
        // Refresh reviews
        fetchReviews();
      }
    } catch (error: any) {
      console.error('Error creating review:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to create review",
        variant: "destructive"
      });
    } finally {
      setCreateLoading(false);
    }
  };
  
  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white">Review Management</h1>
        <p className="text-gray-400 mt-1">
          Manage course reviews from students
        </p>
      </div>
      
      {/* Action buttons */}
      <div className="mb-6 flex justify-between">
        <Button 
          onClick={() => setIsCreateDialogOpen(true)}
          className="bg-neon-green hover:bg-neon-green/90 text-black"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add New Review
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          onClick={fetchReviews}
          disabled={isLoading}
          className="border-neon-green/30 hover:bg-neon-green/10"
        >
          <RefreshCw className={cn("h-4 w-4 mr-1", isLoading && "animate-spin")} />
          Refresh
        </Button>
      </div>
      
      {/* Search and Filters */}
      <div className="mb-6 grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Search */}
        <div className="lg:col-span-2 flex gap-2">
          <div className="relative flex-1">
            <Input
              type="text"
              placeholder="Search review content..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full bg-cyber-dark border-neon-green/30"
            />
            {searchTerm && (
              <button
                onClick={clearSearch}
                className="absolute right-10 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                aria-label="Clear search"
              >
                <FilterX className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button 
            variant="outline" 
            onClick={handleSearch}
            className="border-neon-green/30 hover:bg-neon-green/10"
          >
            <Search className="h-4 w-4 mr-1" />
            Search
          </Button>
        </div>
        
        {/* Course filter */}
        <div>
          <Select value={courseFilter} onValueChange={setCourseFilter}>
            <SelectTrigger className="bg-cyber-dark border-neon-green/30">
              <div className="flex items-center">
                <BookOpen className="h-4 w-4 mr-2 text-gray-400" />
                <SelectValue placeholder="Filter by course" />
              </div>
            </SelectTrigger>
            <SelectContent 
              className="bg-cyber-dark border-neon-green/30 text-white"
              style={{
                backgroundColor: '#121318',
                borderColor: 'rgba(0, 255, 65, 0.3)'
              }}
            >
              <SelectItem 
                value="all"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                All Courses
              </SelectItem>
              {courses.map(course => (
                <SelectItem 
                  key={course.id} 
                  value={course.id.toString()}
                  className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
                >
                  {course.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* Rating filter */}
        <div>
          <Select value={ratingFilter} onValueChange={setRatingFilter}>
            <SelectTrigger className="bg-cyber-dark border-neon-green/30">
              <div className="flex items-center">
                <Star className="h-4 w-4 mr-2 text-gray-400" />
                <SelectValue placeholder="Filter by rating" />
              </div>
            </SelectTrigger>
            <SelectContent 
              className="bg-cyber-dark border-neon-green/30 text-white"
              style={{
                backgroundColor: '#121318',
                borderColor: 'rgba(0, 255, 65, 0.3)'
              }}
            >
              <SelectItem 
                value="all"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                All Ratings
              </SelectItem>
              <SelectItem 
                value="5"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                ★★★★★ (5 stars)
              </SelectItem>
              <SelectItem 
                value="4"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                ★★★★☆ (4 stars)
              </SelectItem>
              <SelectItem 
                value="3"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                ★★★☆☆ (3 stars)
              </SelectItem>
              <SelectItem 
                value="2"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                ★★☆☆☆ (2 stars)
              </SelectItem>
              <SelectItem 
                value="1"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                ★☆☆☆☆ (1 star)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Sort options */}
      <div className="mb-4 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <div className="text-sm text-gray-400">Sort by:</div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="bg-cyber-dark border-neon-green/30 h-8 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent 
              className="bg-cyber-dark border-neon-green/30 text-white"
              style={{
                backgroundColor: '#121318',
                borderColor: 'rgba(0, 255, 65, 0.3)'
              }}
            >
              <SelectItem 
                value="newest"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                Newest First
              </SelectItem>
              <SelectItem 
                value="oldest"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                Oldest First
              </SelectItem>
              <SelectItem 
                value="highest_rated"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                Highest Rated
              </SelectItem>
              <SelectItem 
                value="lowest_rated"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                Lowest Rated
              </SelectItem>
              <SelectItem 
                value="most_helpful"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                Most Helpful
              </SelectItem>
              <SelectItem 
                value="most_reported"
                className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
              >
                Most Reported
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      {/* Reviews Grid */}
      {isLoading ? (
        // Loading state
        <div className="grid grid-cols-1 gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="bg-cyber-dark border-neon-green/20">
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-3/4 bg-gray-800" />
                <Skeleton className="h-4 w-1/2 bg-gray-800 mt-2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full bg-gray-800" />
                <Skeleton className="h-4 w-full bg-gray-800 mt-2" />
                <Skeleton className="h-4 w-3/4 bg-gray-800 mt-2" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-8 w-20 bg-gray-800" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : filteredReviews.length === 0 ? (
        // Empty state
        <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-8 text-center">
          <MessageSquare className="mx-auto h-12 w-12 text-gray-500 mb-4" />
          <h3 className="text-xl font-medium text-white">No reviews found</h3>
          <p className="text-gray-400 mt-2">
            {searchApplied 
              ? `No reviews match your search for "${searchTerm}"`
              : "There are no reviews matching your filters"
            }
          </p>
          {searchApplied && (
            <Button
              variant="outline"
              className="mt-4 border-neon-green/30"
              onClick={clearSearch}
            >
              Clear Search
            </Button>
          )}
        </div>
      ) : (
        // Reviews grid
        <div className="flex flex-col gap-3">
          {filteredReviews.map(review => (
            <Card 
              key={review.id}
              className={cn(
                "bg-cyber-dark border-neon-green/20 overflow-hidden transition-all duration-200 w-full",
                "hover:border-neon-green/40 focus-within:border-neon-green/40"
              )}
              tabIndex={0}
              onKeyDown={(e) => handleReviewKeyDown(e, review.id)}
            >
              <div className="p-2 flex flex-col gap-1">
                {/* Row 1: Review details */}
                <div className="flex justify-between items-center w-full text-xs">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-white">{review.user_name}</h3>
                    <StarRating rating={review.rating} size="sm" readonly={true} />
                    <span className="text-gray-400">
                      {formatDate(review.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <div className="text-gray-400 flex items-center mr-1">
                      <BookOpen className="h-3 w-3 mr-0.5 text-gray-500" />
                      <span title={review.course_name}>{review.course_name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1 text-red-400 hover:text-red-300 hover:bg-red-900/20 whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteReview(review.id);
                      }}
                      disabled={deleteLoading === review.id}
                    >
                      {deleteLoading === review.id ? (
                        <Spinner size="sm" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
                
                {/* Row 2: Review content */}
                <div 
                  className={cn(
                    "relative w-full pt-0.5",
                    expandedReviews[review.id] ? "max-h-[300px]" : "max-h-16",
                    expandedReviews[review.id] ? "overflow-y-auto" : "overflow-hidden"
                  )}
                  onClick={() => toggleReviewExpansion(review.id)}
                >
                  <p 
                    className={cn(
                      "text-gray-300 whitespace-pre-line text-xs w-full",
                      !expandedReviews[review.id] && "line-clamp-2"
                    )}
                  >
                    {searchApplied ? highlightSearchTerm(review.content, searchTerm) : review.content}
                  </p>
                  {!expandedReviews[review.id] && review.content.split('\n').length > 2 && (
                    <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-cyber-dark to-transparent pointer-events-none" />
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      
      {/* Create Review Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="bg-cyber-dark border-neon-green/30 text-white sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl">Create New Review</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Course Selection */}
            <div className="space-y-2">
              <Label htmlFor="course">Course *</Label>
              <Select 
                value={newReview.courseId} 
                onValueChange={(value) => setNewReview({...newReview, courseId: value})}
              >
                <SelectTrigger 
                  className="bg-cyber-dark-light border-neon-green/30 w-full" 
                  style={{ color: 'white' }}
                >
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent 
                  className="bg-cyber-dark border-neon-green/30 text-white"
                  style={{
                    backgroundColor: '#121318',
                    borderColor: 'rgba(0, 255, 65, 0.3)'
                  }}
                >
                  {courses.map(course => (
                    <SelectItem 
                      key={course.id} 
                      value={course.id.toString()}
                      className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
                    >
                      {course.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* User Selection */}
            <div className="space-y-2">
              <Label htmlFor="user">User *</Label>
              <Select 
                value={newReview.userId} 
                onValueChange={(value) => {
                  // Find the selected user
                  const selectedUser = users.find(user => user.id.toString() === value);
                  
                  // Update user ID and optionally the display name with user's name if available
                  setNewReview({
                    ...newReview, 
                    userId: value,
                    displayName: selectedUser?.name || ''
                  });
                }}
              >
                <SelectTrigger 
                  className="bg-cyber-dark-light border-neon-green/30 w-full" 
                  style={{ color: 'white' }}
                >
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent 
                  className="bg-cyber-dark border-neon-green/30 text-white"
                  style={{
                    backgroundColor: '#121318',
                    borderColor: 'rgba(0, 255, 65, 0.3)'
                  }}
                >
                  {users.map(user => (
                    <SelectItem 
                      key={user.id} 
                      value={user.id.toString()}
                      className="text-white hover:bg-neon-green/10 focus:bg-neon-green/10"
                    >
                      {user.name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Display Name */}
            <div className="space-y-2">
              <Label htmlFor="displayName">
                Display Name
                <span className="ml-1 text-xs text-gray-400">(Optional - defaults to user's name)</span>
              </Label>
              <Input 
                id="displayName"
                value={newReview.displayName}
                onChange={(e) => setNewReview({...newReview, displayName: e.target.value})}
                className="bg-cyber-dark-light border-neon-green/30"
                style={{ 
                  color: 'white', 
                  caretColor: 'white',
                  backgroundColor: '#121318'
                }}
                placeholder="Custom display name (leave empty to use user's name)"
              />
            </div>
            
            {/* Rating */}
            <div className="space-y-2">
              <Label htmlFor="rating">Rating *</Label>
              <div 
                className="flex items-center space-x-2" 
                tabIndex={0}
                onKeyDown={(e) => handleStarKeyDown(e, newReview.rating, (rating) => setNewReview({...newReview, rating}))}
              >
                <StarRating 
                  rating={newReview.rating} 
                  size="md" 
                  onChange={(rating) => setNewReview({...newReview, rating})} 
                  interactive={true}
                />
                <span className="text-sm text-gray-400">({newReview.rating} of 5 stars)</span>
              </div>
            </div>
            
            {/* Review Content */}
            <div className="space-y-2">
              <Label htmlFor="content">Review Content *</Label>
              <Textarea 
                id="content"
                value={newReview.content}
                onChange={(e) => setNewReview({...newReview, content: e.target.value})}
                placeholder="Enter review content..."
                style={{
                  color: 'white',
                  backgroundColor: '#121318',
                  caretColor: 'white'
                }}
                className="h-24 border-neon-green/30 resize-none placeholder:text-gray-500"
              />
            </div>
            
            {/* Helpful Count */}
            <div className="space-y-2">
              <Label htmlFor="helpfulCount">
                Helpful Marks
                <span className="ml-1 text-xs text-gray-400">(Optional)</span>
              </Label>
              <Input 
                id="helpfulCount"
                type="number"
                min="0"
                max="20"
                value={newReview.helpfulCount}
                onChange={(e) => setNewReview({...newReview, helpfulCount: parseInt(e.target.value) || 0})}
                className="bg-cyber-dark-light border-neon-green/30"
                style={{ 
                  color: 'white', 
                  caretColor: 'white',
                  backgroundColor: '#121318'
                }}
                placeholder="Enter number of helpful marks"
              />
            </div>
            
            {/* Created Date */}
            <div className="space-y-2">
              <Label htmlFor="createdAt">
                Date
                <span className="ml-1 text-xs text-gray-400">(Optional)</span>
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal bg-cyber-dark-light border-neon-green/30 text-white"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(newReview.createdAt, 'PPP')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-cyber-dark-light border-neon-green/30">
                  <Calendar
                    mode="single"
                    selected={newReview.createdAt}
                    onSelect={(date) => date && setNewReview({...newReview, createdAt: date})}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsCreateDialogOpen(false)}
              className="border-neon-green/30 hover:bg-neon-green/10"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateReview}
              disabled={createLoading}
              className="bg-neon-green hover:bg-neon-green/90 text-black"
            >
              {createLoading ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  Creating...
                </>
              ) : (
                <>Create Review</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminReviews; 
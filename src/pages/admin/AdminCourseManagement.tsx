import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Plus, Pencil, Trash2, Eye, Search, Calendar,
  BookOpen, FileVideo, ArrowUpDown, Tag, Upload, List, FileCheck
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from '@/components/ui/form';
import { parseCurriculum, stringifyCurriculum, createSampleCurriculum } from '@/lib/curriculum-utils';
import { formatImageUrl } from '@/lib/utils';

// Validation schema for course form, with custom curriculum validation
const courseSchema = z.object({
  name: z.string().min(3, { message: "Course name must be at least 3 characters" }),
  description: z.string().min(10, { message: "Description must be at least 10 characters" }),
  price: z.string().refine(
    (val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0,
    { message: "Price must be a valid number" }
  ),
  tags: z.string().optional(),
  short_description: z.string().optional(),
  specifications: z.string().optional(),
  curriculum: z.string().optional().refine(
    (val) => {
      if (!val) return true; // Optional field
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) && parsed.length > 0;
      } catch {
        return false;
      }
    },
    { message: "Curriculum must be a valid JSON array" }
  )
});

// Course interface
interface Course {
  id: number;
  name: string;
  description: string;
  price: number;
  image_url?: string;
  type: string;
  slug?: string;
  created_at?: string;
  updated_at?: string;
  last_update?: string;
  enrollment_count?: number;
  video_count?: number;
  tags?: string[];
  short_description?: string;
  specifications?: string;
  faqs?: string;
  curriculum?: string; // New structured format for curriculum
}

const AdminCourseManagement = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [currentCourseId, setCurrentCourseId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentCourse, setCurrentCourse] = useState<Course | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [courseImage, setCourseImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { toast } = useToast();

  // Form setup for adding course
  const addForm = useForm<z.infer<typeof courseSchema>>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      name: '',
      description: '',
      price: '0',
      tags: '',
      short_description: '',
      specifications: '',
      curriculum: ''
    },
  });

  // Form setup for editing course
  const editForm = useForm<z.infer<typeof courseSchema>>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      name: '',
      description: '',
      price: '0',
      tags: '',
      short_description: '',
      specifications: '',
      curriculum: ''
    },
  });
  
  useEffect(() => {
    fetchCourses();
  }, []);
  
  const fetchCourses = async () => {
    try {
      setIsLoading(true);
      
      // First try the debug endpoint to see if we can get courses
      try {
        const debugResponse = await api.get('/api/admin/courses-debug');
        if (debugResponse.data && debugResponse.data.success) {
          console.log('Debug courses retrieved:', debugResponse.data);
          // If debug endpoint returns courses successfully, use them
          setCourses(debugResponse.data.data);
          setIsLoading(false);
          return;
        }
      } catch (debugError) {
        console.error('Debug courses endpoint failed:', debugError);
        // Continue with normal endpoint if debug fails
      }
      
      // Normal endpoint
      console.log('Attempting to fetch courses from regular endpoint');
      const response = await api.get('/api/admin/courses');
      console.log('Courses response:', response);
      
      if (!response.data) {
        throw new Error('No data returned from courses endpoint');
      }
      
      if (!response.data.data) {
        throw new Error('Invalid data structure returned');
      }
      
      setCourses(response.data.data);
    } catch (error: any) {
      console.error('Failed to fetch courses:', error);
      // Set empty array to avoid undefined errors in UI
      setCourses([]);
      
      toast({
        title: "Error Loading Courses",
        description: error.message || "Failed to load courses. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleSort = (key: string) => {
    if (sortBy === key) {
      // Toggle direction if already sorting by this key
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // New sort key, default to ascending
      setSortBy(key);
      setSortDirection('asc');
    }
  };
  
  const sortedCourses = [...courses]
    .filter(course => 
      course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.description.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a: any, b: any) => {
      const valueA = a[sortBy];
      const valueB = b[sortBy];
      
      if (typeof valueA === 'string') {
        return sortDirection === 'asc' 
          ? valueA.localeCompare(valueB) 
          : valueB.localeCompare(valueA);
      } else {
        return sortDirection === 'asc' 
          ? valueA - valueB 
          : valueB - valueA;
      }
    });
  
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCourseImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const resetForm = () => {
    addForm.reset();
    editForm.reset();
    setCourseImage(null);
    setImagePreview(null);
  };
  
  // Helper function to validate curriculum data
  const validateCurriculumData = (curriculumString: string): string => {
    if (!curriculumString.trim()) return '';
    
    try {
      // Try to parse the string first
      const parsed = JSON.parse(curriculumString);
      
      // Validate that it's an array with the expected structure
      if (!Array.isArray(parsed) || parsed.length === 0) {
        toast({
          title: "Invalid Curriculum Format",
          description: "Curriculum must be an array of modules",
          variant: "destructive",
        });
        return curriculumString; // Return as-is, let the form validation handle it
      }
      
      // Ensure proper structure
      const hasValidStructure = parsed.every(module => 
        typeof module === 'object' &&
        typeof module.title === 'string' && 
        typeof module.description === 'string' &&
        typeof module.durationMinutes === 'number' && 
        Array.isArray(module.lessons) &&
        module.lessons.every((lesson: any) => 
          typeof lesson === 'object' &&
          typeof lesson.title === 'string' &&
          typeof lesson.durationMinutes === 'number' &&
          typeof lesson.type === 'string'
        )
      );
      
      if (!hasValidStructure) {
        toast({
          title: "Invalid Curriculum Structure",
          description: "Curriculum has invalid or missing fields",
          variant: "destructive",
        });
        return curriculumString; // Return as-is, let the form validation handle it
      }
      
      // Re-stringify properly
      return JSON.stringify(parsed, null, 2);
      
    } catch (e) {
      toast({
        title: "Invalid JSON",
        description: "Curriculum must be valid JSON",
        variant: "destructive",
      });
      return curriculumString; // Return as-is, let the form validation handle it
    }
  };
  
  // Helper to insert sample curriculum data
  const insertSampleCurriculum = (form: any) => {
    const sampleData = createSampleCurriculum();
    form.setValue('curriculum', JSON.stringify(sampleData, null, 2));
  };

  const handleAddCourse = async (values: z.infer<typeof courseSchema>) => {
    try {
      // Validate required fields explicitly before submitting
      if (!values.name || !values.description || !values.price) {
        toast({
          title: "Validation Error",
          description: "Name, description, and price are required fields",
          variant: "destructive",
        });
        return;
      }
      
      // Validate curriculum if provided
      if (values.curriculum) {
        values.curriculum = validateCurriculumData(values.curriculum);
      }
      
      setIsSaving(true);
      
      // Create form data for file upload
      const data = new FormData();
      data.append('name', values.name.trim());
      data.append('description', values.description.trim());
      
      // Ensure price is a valid number
      const priceNumber = parseFloat(values.price);
      if (isNaN(priceNumber)) {
        toast({
          title: "Validation Error",
          description: "Price must be a valid number",
          variant: "destructive",
        });
        return;
      }
      data.append('price', priceNumber.toString());
      
      // Only include tags if they exist
      if (values.tags) {
        data.append('tags', values.tags);
      }
      
      // Add new fields
      if (values.short_description) {
        data.append('short_description', values.short_description.trim());
      }
      
      if (values.specifications) {
        data.append('specifications', values.specifications.trim());
      }
      
      // Add new curriculum field
      if (values.curriculum) {
        data.append('curriculum', values.curriculum.trim());
      }
      
      // Only include image if one was selected
      if (courseImage) {
        data.append('image', courseImage);
      }
      
      console.log('Submitting course data:', Object.fromEntries(data.entries()));
      
      // First try to create a course without using the complex form data
      try {
        // Test the simple course creation endpoint first
        const simpleData = {
          name: values.name.trim(),
          description: values.description.trim(),
          price: priceNumber,
          short_description: values.short_description?.trim(),
          specifications: values.specifications?.trim(),
          curriculum: values.curriculum?.trim()
        };
        const response = await api.post('/api/admin/courses-simple', simpleData);
        
        if (response.data.success) {
          toast({
            title: "Success",
            description: "Course created successfully (using simple endpoint)",
          });
          
          // Reset form and close modal
          resetForm();
          setShowAddModal(false);
          
          // Refresh course list
          fetchCourses();
          return;
        }
      } catch (simpleError: any) {
        console.log('Simple course creation failed, trying with FormData:', simpleError);
      }
      
      // Continue with the original FormData approach
      const response = await api.post('/api/admin/courses', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: "Course created successfully",
        });
        
        // Reset form and close modal
        resetForm();
        setShowAddModal(false);
        
        // Refresh course list
        fetchCourses();
      }
    } catch (error: any) {
      console.error("Error creating course:", error);
      const errorMessage = error.response?.data?.message || error.message || "Failed to create course";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleEditCourse = async (values: z.infer<typeof courseSchema>) => {
    if (!currentCourse) return;
    
    try {
      // Validate required fields explicitly before submitting
      if (!values.name || !values.description || !values.price) {
        toast({
          title: "Validation Error",
          description: "Name, description, and price are required fields",
          variant: "destructive",
        });
        return;
      }
      
      // Validate curriculum if provided
      if (values.curriculum) {
        values.curriculum = validateCurriculumData(values.curriculum);
      }
      
      setIsSaving(true);
      
      // Create form data for file upload
      const data = new FormData();
      data.append('name', values.name.trim());
      data.append('description', values.description.trim());
      
      // Ensure price is a valid number
      const priceNumber = parseFloat(values.price);
      if (isNaN(priceNumber)) {
        toast({
          title: "Validation Error",
          description: "Price must be a valid number",
          variant: "destructive",
        });
        return;
      }
      data.append('price', priceNumber.toString());
      
      // Only include tags if they exist
      if (values.tags) {
        data.append('tags', values.tags);
      }
      
      // Add new fields
      if (values.short_description) {
        data.append('short_description', values.short_description.trim());
      }
      
      if (values.specifications) {
        data.append('specifications', values.specifications.trim());
      }
      
      // Add new curriculum field
      if (values.curriculum) {
        data.append('curriculum', values.curriculum.trim());
      }
      
      // Only include image if one was selected
      if (courseImage) {
        data.append('image', courseImage);
      }
      
      console.log('Submitting updated course data:', Object.fromEntries(data.entries()));
      
      const response = await api.put(`/api/admin/courses/${currentCourse.id}`, data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: "Course updated successfully",
        });
        
        // Reset form and close modal
        resetForm();
        setShowEditModal(false);
        setCurrentCourse(null);
        
        // Refresh course list
        fetchCourses();
      }
    } catch (error: any) {
      console.error("Error updating course:", error);
      const errorMessage = error.response?.data?.message || error.message || "Failed to update course";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleDeleteCourse = async (courseId: number) => {
    if (!window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      return;
    }
    
    try {
      const response = await api.delete(`/api/admin/courses/${courseId}`);
      
      // Check if the response exists and either has success=true or status=200/204
      if (response.data?.success || response.status === 200 || response.status === 204) {
        toast({
          title: "Success",
          description: "Course deleted successfully",
        });
        
        // Refresh course list
        fetchCourses();
      } else {
        throw new Error(response.data?.message || "Failed to delete course");
      }
    } catch (error: any) {
      console.error('Delete course error:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message || "Failed to delete course",
        variant: "destructive",
      });
    }
  };
  
  const handleUpdateLastUpdate = async (courseId: number) => {
    // Open date picker modal and store the current course ID
    setCurrentCourseId(courseId);
    setSelectedDate(new Date()); // Default to today
    setShowDatePickerModal(true);
  };
  
  const confirmUpdateLastUpdate = async () => {
    if (!currentCourseId) return;
    
    try {
      setIsSaving(true);
      
      // Format the date as ISO string (YYYY-MM-DD)
      const formattedDate = selectedDate.toISOString().split('T')[0];
      
      // Call the API endpoint to update the last_update date
      const response = await api.put(`/api/admin/courses/${currentCourseId}/last-update`, {
        lastUpdate: formattedDate
      });
      
      if (response.data && response.data.success) {
        toast({
          title: "Success",
          description: "Course last update date has been updated.",
        });
        
        // Refresh courses to show the updated date
        fetchCourses();
      }
    } catch (error: any) {
      console.error('Failed to update last update date:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update last update date.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
      setShowDatePickerModal(false);
      setCurrentCourseId(null);
    }
  };
  
  const openEditModal = (course: Course) => {
    setCurrentCourse(course);
    
    // Set form values
    editForm.reset({
      name: course.name,
      description: course.description,
      price: course.price.toString(),
      tags: course.tags ? course.tags.join(', ') : '',
      short_description: course.short_description || '',
      specifications: course.specifications || '',
      curriculum: course.curriculum || ''
    });
    
    // Set preview for image if exists
    if (course.image_url) {
      setImagePreview(formatImageUrl(course.image_url));
    }
    
    setShowEditModal(true);
  };
  
  return (
    <div className="p-6 bg-muted/20 rounded-lg shadow">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Course Management</h1>
        <Button
          onClick={() => {
            resetForm();
            setShowAddModal(true);
          }}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" /> Add Course
        </Button>
      </div>
      
      <div className="mb-6 flex gap-4 items-center">
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      
        {isLoading ? (
        <div className="flex justify-center items-center p-12">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          {courses.length === 0 ? (
            <div className="text-center p-12 border rounded-md bg-background">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Courses Found</h3>
              <p className="text-muted-foreground mb-4">
                Get started by creating your first course.
              </p>
              <Button 
                onClick={() => {
                  resetForm();
                  setShowAddModal(true);
                }}
                className="flex items-center gap-2 mx-auto"
              >
                <Plus className="h-4 w-4" /> Add Course
              </Button>
          </div>
        ) : (
        <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-background border-b">
                <th 
                      className="px-4 py-3 text-left cursor-pointer"
                      onClick={() => handleSort('id')}
                    >
                      <div className="flex items-center gap-1">
                        ID
                        {sortBy === 'id' && (
                          <ArrowUpDown className="h-4 w-4" />
                        )}
                      </div>
                    </th>
                    <th 
                      className="px-4 py-3 text-left cursor-pointer"
                  onClick={() => handleSort('name')}
                >
                      <div className="flex items-center gap-1">
                        Name
                      {sortBy === 'name' && (
                          <ArrowUpDown className="h-4 w-4" />
                      )}
                  </div>
                </th>
                <th 
                      className="px-4 py-3 text-left cursor-pointer"
                    onClick={() => handleSort('price')}
                >
                      <div className="flex items-center gap-1">
                      Price
                      {sortBy === 'price' && (
                          <ArrowUpDown className="h-4 w-4" />
                      )}
                  </div>
                </th>
                    <th className="px-4 py-3 text-left">Last Update</th>
                    <th 
                      className="px-4 py-3 text-left cursor-pointer"
                      onClick={() => handleSort('enrollment_count')}
                    >
                      <div className="flex items-center gap-1">
                        Enrollments
                        {sortBy === 'enrollment_count' && (
                          <ArrowUpDown className="h-4 w-4" />
                        )}
                      </div>
                </th>
                    <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
                <tbody>
                  {sortedCourses.map(course => (
                    <tr key={course.id} className="border-b hover:bg-muted/50">
                      <td className="px-4 py-3">{course.id}</td>
                      <td className="px-4 py-3 font-medium">{course.name}</td>
                      <td className="px-4 py-3">${parseFloat(course.price.toString()).toFixed(2)}</td>
                      <td className="px-4 py-3">
                        {course.last_update ? new Date(course.last_update).toLocaleDateString('en-US', {
                          day: 'numeric',
                          month: 'long'
                        }) : 'Not set'}
                  </td>
                      <td className="px-4 py-3">{course.enrollment_count || 0}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button
                          onClick={() => handleUpdateLastUpdate(course.id)}
                          title="Update Last Update Date"
                          size="icon"
                          variant="outline"
                          className="inline-flex h-8 w-8"
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                        <Link to={`/courses/${course.slug || course.id}`} target="_blank">
                          <Button
                            title="View Course"
                            size="icon"
                            variant="outline"
                            className="inline-flex h-8 w-8"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          onClick={() => openEditModal(course)}
                          title="Edit Course"
                          size="icon"
                          variant="outline"
                          className="inline-flex h-8 w-8"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          onClick={() => handleDeleteCourse(course.id)}
                          title="Delete Course"
                          size="icon"
                          variant="outline"
                          className="inline-flex h-8 w-8 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                    </td>
                  </tr>
                  ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}
      
      {/* Add Course Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-cyber-dark border border-neon-green/40 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-white mb-4">Add New Course</h2>
            
            <Form {...addForm}>
              <form onSubmit={addForm.handleSubmit(handleAddCourse)} className="space-y-4">
                <FormField
                  control={addForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Course Title</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter course title" 
                          {...field}
                          className="bg-cyber-dark-light border border-gray-700" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter course description" 
                          className="bg-cyber-dark-light border border-gray-700"
                  rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="short_description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Short Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter a brief description for course listings" 
                          className="bg-cyber-dark-light border border-gray-700"
                          rows={2}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="specifications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specifications</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter course specifications" 
                          className="bg-cyber-dark-light border border-gray-700"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-gray-400">
                        Enter as JSON array of strings, e.g., ["35 hours of training", "Certificate included"]
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="curriculum"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center">
                        <FileCheck className="mr-2 h-4 w-4 text-neon-green" />
                        <span>Course Curriculum</span>
                      </FormLabel>
                      <div className="flex items-center mb-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          className="text-xs bg-neon-green/10 hover:bg-neon-green/20 border-neon-green/30"
                          onClick={() => insertSampleCurriculum(addForm)}
                        >
                          Insert Sample Curriculum
                        </Button>
                        <div className="ml-2 text-xs text-gray-400">
                          Click to insert a properly formatted example
                        </div>
                      </div>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter curriculum structure" 
                          className="bg-cyber-dark-light border border-gray-700 font-mono text-sm"
                          rows={8}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-gray-400">
                        Enter as JSON array of modules, each with a title, duration, and lessons array.
                        <pre className="mt-1 p-2 bg-cyber-dark rounded-md overflow-x-auto">
{`[
  {
    "title": "Module 1: Introduction",
    "description": "Overview of key concepts",
    "durationMinutes": 45,
    "lessons": [
      {
        "title": "Lesson 1: Getting Started",
        "durationMinutes": 15,
        "type": "video"
      },
      {
        "title": "Lesson 2: Key Concepts",
        "durationMinutes": 20,
        "type": "video"
      }
    ]
  }
]`}
                        </pre>
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={addForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price ($)</FormLabel>
                        <FormControl>
                          <Input
                    type="number"
                    min="0"
                    step="0.01"
                            placeholder="99.99"
                            className="bg-cyber-dark-light border border-gray-700"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>
              
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={addForm.control}
                  name="tags"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tags (comma separated)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="security, network, beginner"
                            className="bg-cyber-dark-light border border-gray-700"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div>
                  <FormLabel className="block text-sm font-medium text-gray-300 mb-1">
                    Course Image
                  </FormLabel>
                  <div className="mt-1 flex items-center">
                    <div className="h-32 w-32 overflow-hidden rounded-md border border-gray-700 bg-cyber-dark-light mr-4">
                      {imagePreview ? (
                        <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-gray-500">
                          No image
                </div>
                      )}
              </div>
                    <label className="cursor-pointer btn-cyber px-4 py-2 inline-flex items-center">
                      <Upload className="mr-2 h-4 w-4" />
                      <span>Upload Image</span>
                <input
                  type="file"
                        className="hidden"
                  accept="image/*"
                  onChange={handleImageChange}
                      />
                </label>
                  </div>
              </div>
              
                <div className="flex justify-end space-x-3 mt-6">
                  <Button
                  type="button"
                    variant="outline"
                    onClick={() => setShowAddModal(false)}
                    className="border-gray-700 text-white"
                >
                  Cancel
                  </Button>
                  <Button 
                  type="submit"
                    disabled={isSaving}
                    className="bg-neon-green text-black hover:bg-neon-green/90"
                  >
                    {isSaving ? (
                      <>
                        <Spinner size="sm" className="mr-2 border-black border-t-transparent" />
                        Saving...
                      </>
                    ) : 'Create Course'}
                  </Button>
              </div>
            </form>
            </Form>
          </div>
        </div>
      )}
      
      {/* Edit Course Modal */}
      {showEditModal && currentCourse && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-cyber-dark border border-neon-green/40 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-white mb-4">Edit Course: {currentCourse.name}</h2>
            
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(handleEditCourse)} className="space-y-4">
                <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Course Title</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter course title" 
                          {...field}
                          className="bg-cyber-dark-light border border-gray-700" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter course description" 
                          className="bg-cyber-dark-light border border-gray-700"
                  rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="short_description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Short Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter a brief description for course listings" 
                          className="bg-cyber-dark-light border border-gray-700"
                          rows={2}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="specifications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specifications</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter course specifications" 
                          className="bg-cyber-dark-light border border-gray-700"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-gray-400">
                        Enter as JSON array of strings, e.g., ["35 hours of training", "Certificate included"]
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="curriculum"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center">
                        <FileCheck className="mr-2 h-4 w-4 text-neon-green" />
                        <span>Course Curriculum</span>
                      </FormLabel>
                      <div className="flex items-center mb-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          className="text-xs bg-neon-green/10 hover:bg-neon-green/20 border-neon-green/30"
                          onClick={() => insertSampleCurriculum(editForm)}
                        >
                          Insert Sample Curriculum
                        </Button>
                        <div className="ml-2 text-xs text-gray-400">
                          Click to insert a properly formatted example
                        </div>
                      </div>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter curriculum structure" 
                          className="bg-cyber-dark-light border border-gray-700 font-mono text-sm"
                          rows={8}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-gray-400">
                        Enter as JSON array of modules, each with a title, duration, and lessons array.
                        <pre className="mt-1 p-2 bg-cyber-dark rounded-md overflow-x-auto">
{`[
  {
    "title": "Module 1: Introduction",
    "description": "Overview of key concepts",
    "durationMinutes": 45,
    "lessons": [
      {
        "title": "Lesson 1: Getting Started",
        "durationMinutes": 15,
        "type": "video"
      },
      {
        "title": "Lesson 2: Key Concepts",
        "durationMinutes": 20,
        "type": "video"
      }
    ]
  }
]`}
                        </pre>
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={editForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price ($)</FormLabel>
                        <FormControl>
                          <Input
                    type="number"
                    min="0"
                    step="0.01"
                            placeholder="99.99"
                            className="bg-cyber-dark-light border border-gray-700"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>
              
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={editForm.control}
                  name="tags"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tags (comma separated)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="security, network, beginner"
                            className="bg-cyber-dark-light border border-gray-700"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div>
                  <FormLabel className="block text-sm font-medium text-gray-300 mb-1">
                    Course Image
                  </FormLabel>
                  <div className="mt-1 flex items-center">
                    <div className="h-32 w-32 overflow-hidden rounded-md border border-gray-700 bg-cyber-dark-light mr-4">
                      {imagePreview ? (
                        <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-gray-500">
                          No image
                  </div>
                )}
                    </div>
                    <label className="cursor-pointer btn-cyber px-4 py-2 inline-flex items-center">
                      <Upload className="mr-2 h-4 w-4" />
                      <span>Upload Image</span>
                <input
                  type="file"
                        className="hidden"
                  accept="image/*"
                  onChange={handleImageChange}
                      />
                </label>
                  </div>
              </div>
              
                <div className="flex justify-end space-x-3 mt-6">
                  <Button
                  type="button"
                    variant="outline"
                  onClick={() => {
                    setShowEditModal(false);
                    setCurrentCourse(null);
                  }}
                    className="border-gray-700 text-white"
                >
                  Cancel
                  </Button>
                  <Button 
                  type="submit"
                    disabled={isSaving}
                    className="bg-neon-green text-black hover:bg-neon-green/90"
                  >
                    {isSaving ? (
                      <>
                        <Spinner size="sm" className="mr-2 border-black border-t-transparent" />
                        Saving...
                      </>
                    ) : 'Update Course'}
                  </Button>
              </div>
            </form>
            </Form>
          </div>
        </div>
      )}
      
      {/* Date Picker Modal */}
      {showDatePickerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-cyber-dark border border-neon-green/40 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-white mb-4">Update Last Update Date</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Select Date
              </label>
              <input 
                type="date" 
                value={selectedDate.toISOString().split('T')[0]}
                onChange={(e) => setSelectedDate(new Date(e.target.value))}
                className="w-full p-2 bg-cyber-dark-light border border-gray-700 rounded"
              />
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDatePickerModal(false)}
                className="border-gray-700 text-white"
              >
                Cancel
              </Button>
              <Button 
                type="button"
                onClick={confirmUpdateLastUpdate}
                disabled={isSaving}
                className="bg-neon-green text-black hover:bg-neon-green/90"
              >
                {isSaving ? (
                  <>
                    <Spinner size="sm" className="mr-2 border-black border-t-transparent" />
                    Updating...
                  </>
                ) : 'Update Date'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCourseManagement;
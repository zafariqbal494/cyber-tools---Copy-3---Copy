import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/use-toast';
import { api } from '@/lib/api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Section {
  id: number;
  title: string;
  description: string;
  sequence: number;
}

interface AddYouTubeVideoDialogProps {
  courseId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVideoAdded: () => void;
}

export function AddYouTubeVideoDialog({ 
  courseId, 
  open, 
  onOpenChange,
  onVideoAdded
}: AddYouTubeVideoDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedSection, setSelectedSection] = useState<string>('none');

  useEffect(() => {
    if (open) {
      fetchSections();
    }
  }, [open, courseId]);

  const fetchSections = async () => {
    try {
      const response = await api.get(`/api/admin/courses/${courseId}/sections`);
      if (response.data.success) {
        setSections(response.data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch sections:', error);
      setSections([]);
    }
  };

  // Extract YouTube video ID and show thumbnail preview
  const handleYoutubeUrlChange = (url: string) => {
    setYoutubeUrl(url);
    
    // Extract YouTube video ID
    const youtubeRegex = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(youtubeRegex);
    
    if (match && match[2].length === 11) {
      const videoId = match[2];
      setThumbnailPreview(`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`);
    } else {
      setThumbnailPreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      toast({
        title: "Error",
        description: "Please enter a video title",
        variant: "destructive",
      });
      return;
    }
    
    if (!youtubeUrl.trim()) {
      toast({
        title: "Error",
        description: "Please enter a YouTube URL",
        variant: "destructive",
      });
      return;
    }
    
    // Validate YouTube URL
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    if (!youtubeRegex.test(youtubeUrl)) {
      toast({
        title: "Error",
        description: "Please enter a valid YouTube URL",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      const response = await api.post(`/api/admin/courses/${courseId}/videos`, {
        title,
        description,
        youtubeUrl,
        section_id: selectedSection === 'none' ? null : Number(selectedSection)
      });
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: "Video added successfully",
        });
        
        // Reset form
        setTitle('');
        setDescription('');
        setYoutubeUrl('');
        setThumbnailPreview(null);
        setSelectedSection('none');
        
        // Close dialog
        onOpenChange(false);
        
        // Refresh video list
        onVideoAdded();
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to add video",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error('Failed to add video:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message || "Failed to add video",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-cyber-dark/90 backdrop-blur-md border border-neon-green/30 text-white sm:max-w-lg rounded-xl shadow-lg shadow-neon-green/10 overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-red-500/5 rounded-full blur-3xl opacity-70"></div>
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-neon-green/5 rounded-full blur-3xl opacity-70"></div>
        
        <DialogHeader className="relative z-10">
          <DialogTitle className="text-neon-green flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-youtube">
              <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
              <path d="m10 15 5-3-5-3z" />
            </svg>
            Add YouTube Video
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div className="space-y-5">
          <div className="space-y-2">
              <Label htmlFor="title" className="text-gray-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-neon-green rounded-full"></span>
                Title
              </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter video title"
                className="bg-cyber-dark/60 border-gray-700/50 rounded-lg focus:border-neon-green/50 focus:ring-1 focus:ring-neon-green/50 transition-all"
              required
            />
          </div>
          
          <div className="space-y-2">
              <Label htmlFor="description" className="text-gray-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full"></span>
                Description (optional)
              </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter video description"
                className="bg-cyber-dark/60 border-gray-700/50 min-h-[80px] rounded-lg focus:border-neon-green/50 focus:ring-1 focus:ring-neon-green/50 transition-all"
              rows={3}
            />
          </div>
          
          <div className="space-y-2">
              <Label htmlFor="section" className="text-gray-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-neon-green rounded-full"></span>
                Module (optional)
              </Label>
            <Select value={selectedSection} onValueChange={setSelectedSection}>
                <SelectTrigger className="w-full bg-cyber-dark/60 border-gray-700/50 rounded-lg focus:border-neon-green/50 focus:ring-1 focus:ring-neon-green/50 transition-all">
                  <SelectValue placeholder="Select a module" />
              </SelectTrigger>
                <SelectContent className="bg-cyber-dark border-gray-700">
                  <SelectItem value="none" className="text-gray-400">No Module</SelectItem>
                {sections.map(section => (
                  <SelectItem key={section.id} value={section.id.toString()}>
                    {section.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
              <Label htmlFor="youtube-url" className="text-gray-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                YouTube URL
              </Label>
              <div className="relative">
            <Input
              id="youtube-url"
              value={youtubeUrl}
              onChange={(e) => handleYoutubeUrlChange(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
                  className="bg-cyber-dark/60 border-gray-700/50 pl-10 rounded-lg focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all"
              required
            />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-red-500">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-youtube">
                    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                    <path d="m10 15 5-3-5-3z" />
                  </svg>
                </div>
              </div>
              <p className="text-xs text-gray-500 italic pl-3">
              Supports YouTube links (youtube.com/watch?v= or youtu.be/)
            </p>
          </div>
          
            {thumbnailPreview ? (
              <div className="mt-6 bg-cyber-dark-light/30 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 shadow-md">
                <div className="p-3 border-b border-gray-700/50 flex justify-between items-center">
                  <h4 className="text-sm text-neon-green font-medium flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-image">
                      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                      <circle cx="9" cy="9" r="2" />
                      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                    </svg>
                    Thumbnail Preview
                  </h4>
                  <span className="bg-red-500/20 backdrop-blur-sm px-2 py-1 rounded-full text-xs text-red-400 border border-red-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                    YouTube
                  </span>
                </div>
                <div className="p-4">
                  <div className="relative rounded-lg overflow-hidden border border-gray-800/80 shadow-inner group/thumbnail">
              <img 
                src={thumbnailPreview} 
                alt="Thumbnail Preview" 
                      className="w-full h-52 object-cover brightness-90 group-hover/thumbnail:brightness-110 transition-all duration-300"
                    />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/thumbnail:opacity-100 transition-opacity bg-cyber-dark/70 backdrop-blur-sm">
                      <div className="bg-red-600 rounded-full p-4 transform group-hover/thumbnail:scale-110 transition-transform">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-play text-white">
                          <polygon points="6 3 20 12 6 21 6 3" />
                        </svg>
                      </div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-cyber-dark via-transparent to-transparent opacity-80"></div>
                    <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-md text-xs text-white border border-gray-700/30">
                      YouTube Video
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 bg-cyber-dark-light/30 backdrop-blur-sm rounded-xl overflow-hidden border border-gray-700/50 shadow-md">
                <div className="p-3 border-b border-gray-700/50">
                  <h4 className="text-sm text-gray-400 font-medium flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-image">
                      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                      <circle cx="9" cy="9" r="2" />
                      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                    </svg>
                    Thumbnail Preview
                  </h4>
                </div>
                <div className="p-8 text-center">
                  <div className="inline-flex mx-auto items-center justify-center w-20 h-20 rounded-full bg-cyber-dark mb-3 border border-gray-800/50">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-image text-gray-500">
                      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                      <circle cx="9" cy="9" r="2" />
                      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                    </svg>
                  </div>
                  <p className="text-gray-300 mb-2 text-lg">No thumbnail available</p>
                  <p className="text-sm text-gray-500 max-w-sm mx-auto">Enter a valid YouTube URL to see the thumbnail preview</p>
                </div>
            </div>
          )}
          </div>
          
          <DialogFooter className="gap-2 mt-6 pt-4 border-t border-gray-800/50">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              className="border-gray-700/50 text-gray-300 hover:bg-cyber-dark-light/50 hover:border-gray-600 transition-colors rounded-lg"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              className="bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/50 hover:border-red-500/70 rounded-lg transition-all hover:shadow-md hover:shadow-red-500/20"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Spinner className="h-4 w-4 mr-2" />
                  Adding...
                </>
              ) : (
                <span className="flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-plus">
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                  Add Video
                </span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
} 
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/use-toast';
import { Trash2, GripVertical, Plus, Layers } from 'lucide-react';
import { api } from '@/lib/api';

interface Section {
  id?: number;
  course_id: number;
  title: string;
  description: string;
  sequence: number;
}

interface SectionManagementDialogProps {
  courseId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSectionsUpdated: () => void;
}

export function SectionManagementDialog({ 
  courseId, 
  open, 
  onOpenChange,
  onSectionsUpdated
}: SectionManagementDialogProps) {
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchSections();
    }
  }, [open, courseId]);

  const fetchSections = async () => {
    try {
      setIsLoading(true);
      
      try {
        // Try regular endpoint first
        const response = await api.get(`/api/admin/courses/${courseId}/sections`);
        
        if (response.data.success) {
          setSections(response.data.data || []);
          return;
        } else {
          console.error('API returned unsuccessful response:', response.data);
        }
      } catch (primaryError) {
        console.error('Primary endpoint error:', primaryError);
        
        // Try debug endpoint as fallback
        try {
          console.log('Trying debug endpoint...');
          const debugResponse = await api.get(`/api/admin/courses/${courseId}/sections-debug`);
          
          if (debugResponse.data.success) {
            console.log('Debug endpoint success:', debugResponse.data);
            setSections(debugResponse.data.data || []);
            toast({
              title: "Note",
              description: "Using test data - sections API is not available",
            });
            return;
          }
        } catch (debugError) {
          console.error('Debug endpoint also failed:', debugError);
          throw primaryError; // Re-throw the original error
        }
      }
      
      toast({
        title: "Error",
        description: "Failed to load sections",
        variant: "destructive",
      });
    } catch (error: any) {
      console.error('Failed to fetch sections:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message || "Failed to load sections",
        variant: "destructive",
      });
      setSections([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddSection = () => {
    const newSection: Section = {
      course_id: courseId,
      title: 'New Section',
      description: '',
      sequence: sections.length + 1
    };
    
    setSections([...sections, newSection]);
  };

  const handleRemoveSection = (index: number) => {
    const updatedSections = [...sections];
    updatedSections.splice(index, 1);
    
    // Update sequence numbers
    updatedSections.forEach((section, idx) => {
      section.sequence = idx + 1;
    });
    
    setSections(updatedSections);
  };

  const handleSectionChange = (index: number, field: keyof Section, value: string) => {
    const updatedSections = [...sections];
    updatedSections[index] = {
      ...updatedSections[index],
      [field]: value
    };
    
    setSections(updatedSections);
  };

  const handleSaveSections = async () => {
    // Validate sections
    for (const section of sections) {
      if (!section.title.trim()) {
        toast({
          title: "Error",
          description: "All sections must have a title",
          variant: "destructive",
        });
        return;
      }
    }
    
    try {
      setIsSaving(true);
      
      // For tracking sections to delete
      const existingSectionIds = sections
        .filter(section => section.id)
        .map(section => section.id);
      
      // Process each section
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        
        if (section.id) {
          // Update existing section
          await api.put(`/api/admin/courses/${courseId}/sections/${section.id}`, {
            title: section.title,
            description: section.description,
            sequence: i + 1
          });
        } else {
          // Create new section
          await api.post(`/api/admin/courses/${courseId}/sections`, {
            title: section.title,
            description: section.description
          });
        }
      }
      
      toast({
        title: "Success",
        description: "Sections updated successfully",
      });
      
      // Close dialog
      onOpenChange(false);
      
      // Refresh sections in parent component
      onSectionsUpdated();
    } catch (error: any) {
      console.error('Failed to save sections:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message || "Failed to save sections",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-cyber-dark/90 backdrop-blur-md border border-neon-green/30 text-white sm:max-w-lg rounded-xl shadow-lg shadow-neon-green/10">
        <DialogHeader>
          <DialogTitle className="text-neon-green flex items-center gap-2">
            <Layers className="h-5 w-5" />
            Manage Course Modules
          </DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <Spinner className="h-10 w-10 text-neon-green" />
          </div>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            {sections.length === 0 ? (
              <div className="text-center py-12 px-4 bg-cyber-dark-light/30 backdrop-blur-sm rounded-xl border border-gray-800/50">
                <div className="inline-flex mx-auto items-center justify-center w-16 h-16 rounded-full bg-cyber-dark mb-4 border border-gray-800/50">
                  <Layers className="h-7 w-7 text-gray-500" />
                </div>
                <p className="text-gray-300 text-lg mb-2">No modules yet</p>
                <p className="text-sm text-gray-500">Add your first module to organize your course content</p>
              </div>
            ) : (
              sections.map((section, index) => (
                <div 
                  key={section.id || `new-${index}`} 
                  className="bg-cyber-dark-light/40 backdrop-blur-sm p-5 rounded-xl border border-gray-700/50 hover:border-neon-green/40 transition-all duration-300 flex gap-3 shadow-md group"
                >
                  <div className="p-2 self-center cursor-move bg-cyber-dark/60 rounded-lg border border-gray-800/70 group-hover:border-neon-green/30 transition-colors">
                    <GripVertical className="h-4 w-4 text-gray-500 group-hover:text-neon-green transition-colors" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="relative">
                      <Input
                        value={section.title}
                        onChange={(e) => handleSectionChange(index, 'title', e.target.value)}
                        placeholder="Module Title"
                        className="bg-cyber-dark/60 border-gray-700/50 pl-3 pr-10 rounded-lg focus:border-neon-green/50 focus:ring-1 focus:ring-neon-green/50 transition-all"
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 bg-cyber-dark-light/60 backdrop-blur-sm px-2 py-0.5 rounded-md text-xs text-gray-400 border border-gray-800/50">
                        #{section.sequence}
                      </div>
                    </div>
                    <Textarea
                      value={section.description}
                      onChange={(e) => handleSectionChange(index, 'description', e.target.value)}
                      placeholder="Module Description (optional)"
                      className="bg-cyber-dark/60 border-gray-700/50 min-h-[80px] rounded-lg focus:border-neon-green/50 focus:ring-1 focus:ring-neon-green/50 transition-all"
                      rows={2}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSection(index)}
                    className="self-start p-2 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition-colors border border-red-500/20 hover:border-red-500/30"
                    title="Remove Module"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
            
            <Button
              type="button"
              onClick={handleAddSection}
              className="w-full bg-cyber-dark/60 backdrop-blur-sm hover:bg-cyber-dark/80 border border-dashed border-neon-green/40 flex items-center justify-center gap-2 h-14 text-neon-green hover:text-white transition-colors shadow-inner rounded-xl"
            >
              <Plus className="h-5 w-5" /> Add New Module
            </Button>
          </div>
        )}
        
        <DialogFooter className="gap-2 mt-6 pt-4 border-t border-gray-800/50">
          <Button 
            type="button" 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            className="border-gray-700/50 text-gray-300 hover:bg-cyber-dark-light/50 hover:border-gray-600 transition-colors rounded-lg"
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button 
            type="button"
            className="bg-neon-green/20 hover:bg-neon-green/30 text-neon-green border border-neon-green/50 hover:border-neon-green/70 rounded-lg transition-all hover:shadow-md hover:shadow-neon-green/20"
            disabled={isLoading || isSaving}
            onClick={handleSaveSections}
          >
            {isSaving ? (
              <>
                <Spinner className="h-4 w-4 mr-2" />
                Saving...
              </>
            ) : (
              'Save Modules'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 
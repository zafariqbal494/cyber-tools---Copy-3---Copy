
import { useParams, useNavigate } from 'react-router-dom';
import { tools } from '@/data/toolsData';
import { Button } from "@/components/ui/button";
import { ArrowLeft } from 'lucide-react';
import ToolDetailContent from '@/components/tools/ToolDetailContent';

const ToolDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const tool = tools.find(tool => tool.id === id);
  
  if (!tool) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-mono mb-6">Tool not found</h1>
        <Button variant="outline" className="btn-cyber" onClick={() => navigate('/tools')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tools
        </Button>
      </div>
    );
  }

  return (
    <ToolDetailContent tool={tool} />
  );
};

export default ToolDetailPage;

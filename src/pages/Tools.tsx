
import { useState } from 'react';
import { tools } from '@/data/toolsData';
import ToolCard from '@/components/tools/ToolCard';
import { Input } from "@/components/ui/input";
import { Search } from 'lucide-react';

const Tools = () => {
  const [searchTerm, setSearchTerm] = useState('');
  
  const filteredTools = tools.filter(tool => {
    return tool.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
           tool.shortDescription.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-mono font-bold mb-4">
          Cybersecurity <span className="text-neon-green">Arsenal</span>
        </h1>
        <p className="text-white/70 max-w-2xl mx-auto">
          Browse our collection of professional-grade tools designed for ethical hackers,
          penetration testers, and security researchers.
        </p>
      </div>
      
      <div className="mb-8">
        <div className="relative w-full md:w-96 mx-auto">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-white/50" />
          <Input
            type="text"
            placeholder="Search tools..."
            className="pl-10 bg-cyber-light border-neon-green/30 text-white w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {filteredTools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTools.map(tool => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-white/70 mb-2">No tools match your search criteria.</p>
          <button 
            className="text-neon-green hover:underline" 
            onClick={() => setSearchTerm('')}
          >
            Clear search
          </button>
        </div>
      )}
    </div>
  );
};

export default Tools;

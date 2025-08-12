import { Link } from 'react-router-dom';
import { Database, Search, Key, Lock, FileText, Network } from 'lucide-react';
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Course } from '@/data/coursesData';

interface CourseCardProps {
  course: Course;
}

const CourseCard = ({ course }: CourseCardProps) => {
  const getIcon = () => {
    switch(course.icon) {
      case 'network': return <Network className="h-6 w-6 text-neon-green" />;
      case 'database': return <Database className="h-6 w-6 text-neon-green" />;
      case 'search': return <Search className="h-6 w-6 text-neon-green" />;
      case 'key': return <Key className="h-6 w-6 text-neon-green" />;
      case 'lock': return <Lock className="h-6 w-6 text-neon-green" />;
      case 'file-lock': return <FileText className="h-6 w-6 text-neon-green" />;
      default: return <Database className="h-6 w-6 text-neon-green" />;
    }
  };

  return (
    <Card className="cyber-border bg-cyber-light h-full flex flex-col hover:translate-y-[-5px] transition-all duration-300">
      <CardContent className="pt-6 flex-grow">
        <div className="mb-4 flex items-center justify-between">
          <div className="bg-cyber-dark p-2 rounded-md">
            {getIcon()}
          </div>
          <span className="text-xs font-mono text-neon-green bg-cyber-dark/80 px-2 py-1 border border-neon-green/40 rounded">
            {course.purchaseCount.toLocaleString()} Purchases
          </span>
        </div>
        
        <h3 className="text-xl font-mono font-semibold mb-2">{course.name}</h3>
        <p className="text-white/70 text-sm">{course.shortDescription}</p>
      </CardContent>
      
      <CardFooter className="pt-2 pb-6">
        <Link to={`/courses/${course.id}`} className="w-full">
          <Button variant="outline" className="btn-cyber w-full">
            View Details
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};

export default CourseCard;

import { Users, BookOpen, DollarSign, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from "@/components/ui/button";

interface AdminStatsProps {
  stats: {
    totalCourses: number;
    totalUsers: number;
    totalRevenue: number;
    pendingApprovals: number;
  };
  isLoading: boolean;
  onRefresh: () => void;
}

const AdminStats = ({ stats, isLoading, onRefresh }: AdminStatsProps) => {
  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button 
          variant="outline" 
          size="sm" 
          className="text-xs"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw className={`h-3 w-3 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Courses */}
        <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-4 hover:border-neon-green/40 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-xs uppercase font-semibold">Total Courses</p>
              <h3 className="text-white text-2xl font-bold mt-2">
                {isLoading ? '...' : stats.totalCourses}
              </h3>
            </div>
            <div className="bg-neon-green/10 p-2 rounded-lg">
              <BookOpen className="h-5 w-5 text-neon-green" />
            </div>
          </div>
        </div>
        
        {/* Total Users */}
        <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-4 hover:border-neon-green/40 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-xs uppercase font-semibold">Total Students</p>
              <h3 className="text-white text-2xl font-bold mt-2">
                {isLoading ? '...' : stats.totalUsers}
              </h3>
            </div>
            <div className="bg-blue-500/10 p-2 rounded-lg">
              <Users className="h-5 w-5 text-blue-500" />
            </div>
          </div>
        </div>
        
        {/* Total Revenue */}
        <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-4 hover:border-neon-green/40 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-xs uppercase font-semibold">Total Revenue</p>
              <h3 className="text-white text-2xl font-bold mt-2">
                {isLoading ? '...' : `$${(stats.totalRevenue || 0).toLocaleString()}`}
              </h3>
            </div>
            <div className="bg-green-500/10 p-2 rounded-lg">
              <DollarSign className="h-5 w-5 text-green-500" />
            </div>
          </div>
        </div>
        
        {/* Pending Approvals */}
        <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-4 hover:border-neon-green/40 transition-all">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-400 text-xs uppercase font-semibold">Pending Approvals</p>
              <h3 className="text-white text-2xl font-bold mt-2">
                {isLoading ? '...' : stats.pendingApprovals}
              </h3>
            </div>
            <div className="bg-yellow-500/10 p-2 rounded-lg">
              <AlertCircle className="h-5 w-5 text-yellow-500" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminStats; 
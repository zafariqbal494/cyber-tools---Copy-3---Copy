import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ArrowLeft, LogOut, RefreshCw } from 'lucide-react';
import { toast } from "@/components/ui/use-toast";
import { api, authAPI } from '@/lib/api';
import AdminStats from "@/components/admin/AdminStats";
import AdminNavigation from "@/components/admin/AdminNavigation";
import { Spinner } from "@/components/ui/spinner";

interface AdminStats {
  totalCourses: number;
  totalUsers: number;
  totalRevenue: number;
  pendingApprovals: number;
  recentPurchases: { id: number; user_email: string; course_name: string; amount: number; date: string }[];
  popularCourses: { id: number; name: string; enrollment_count: number }[];
}

const AdminPanel = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminStats, setAdminStats] = useState<AdminStats>({
    totalCourses: 0,
    totalUsers: 0,
    totalRevenue: 0,
    pendingApprovals: 0,
    recentPurchases: [],
    popularCourses: []
  });

  useEffect(() => {
    fetchAdminStats();
  }, []);

  const fetchAdminStats = async () => {
    try {
      setIsRefreshing(true);
      setError(null);
      
      // Get admin dashboard statistics using the API client
      const response = await api.get('/api/admin/stats');
      
      if (response.data.success) {
        setAdminStats(response.data.data);
      }
    } catch (error: any) {
      console.error('Error fetching admin stats:', error);
      
      // Extract the most useful error message
      const errorMessage = error.message || 'Failed to load admin dashboard data';
      
      setError(errorMessage);
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };
  
  const handleLogout = async () => {
    try {
      await authAPI.logout();
      navigate('/login');
    } catch (error: any) {
      console.error('Logout error:', error);
      toast({
        title: "Logout Failed",
        description: error.message || "Could not complete logout",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Admin Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            className="text-white/70 hover:text-white hover:bg-cyber-dark-light"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Site
          </Button>
          <h1 className="text-3xl font-mono font-bold text-white">Admin Dashboard</h1>
        </div>
        
        <Button 
          variant="outline"
          className="border-neon-green/30 text-white/70 hover:text-white hover:bg-cyber-dark-light"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Sidebar - Navigation */}
        <div className="lg:col-span-1">
          <div className="bg-cyber-dark border border-neon-green/20 rounded-lg p-4 shadow-lg">
            <AdminNavigation />
          </div>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-3">
          {/* Error Display */}
          {error && !isRefreshing && (
            <div className="mb-6 p-4 border border-red-500/30 bg-red-500/10 rounded-lg">
              <div className="flex justify-between items-center">
                <p className="text-red-400">{error}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={fetchAdminStats}
                  className="text-white hover:text-white hover:bg-red-500/20"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
              </div>
            </div>
          )}
          
          {/* Stats Overview Cards */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white mb-4">Dashboard Overview</h2>
            <AdminStats stats={adminStats} isLoading={isLoading} onRefresh={fetchAdminStats} />
          </div>
          
          {/* Recent Purchases */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">Recent Purchases</h2>
              <Link to="/admin/payments" className="text-neon-green text-sm hover:underline">
                View All
              </Link>
            </div>
            <div className="bg-cyber-dark border border-neon-green/20 rounded-lg shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-800">
                  <thead className="bg-cyber-dark-light">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Course
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-cyber-dark divide-y divide-gray-800">
                    {isLoading ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-4 text-center text-gray-400">
                          <div className="flex justify-center items-center">
                            <Spinner size="sm" className="mr-2" />
                          Loading recent purchases...
                          </div>
                        </td>
                      </tr>
                    ) : isRefreshing ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-4 text-center text-gray-400">
                          <div className="flex justify-center items-center">
                            <Spinner size="sm" className="mr-2" />
                            Refreshing data...
                          </div>
                        </td>
                      </tr>
                    ) : adminStats.recentPurchases.length > 0 ? (
                      adminStats.recentPurchases.map((purchase) => (
                        <tr key={purchase.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            {purchase.user_email}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            {purchase.course_name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            ${purchase.amount}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            {purchase.date ? new Date(purchase.date).toLocaleDateString() : 'N/A'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-6 py-4 text-center text-gray-400">
                          No recent purchases
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          
          {/* Popular Courses */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">Popular Courses</h2>
              <Link to="/admin/courses" className="text-neon-green text-sm hover:underline">
                View All
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {isLoading ? (
                <div className="col-span-full text-center py-10 text-gray-400">
                  <Spinner className="mx-auto mb-2" />
                  Loading popular courses...
                </div>
              ) : isRefreshing ? (
                <div className="col-span-full text-center py-10 text-gray-400">
                  <Spinner className="mx-auto mb-2" />
                  Refreshing data...
                </div>
              ) : adminStats.popularCourses.length > 0 ? (
                adminStats.popularCourses.map((course) => (
                  <div 
                    key={course.id}
                    className="bg-cyber-dark-light border border-neon-green/20 rounded-lg p-4 hover:border-neon-green/60 transition-colors"
                  >
                    <h3 className="font-bold text-white mb-2">{course.name}</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">
                        {course.enrollment_count} enrollments
                      </span>
                      <Link 
                        to={`/admin/courses/${course.id}/videos`}
                        className="text-neon-green text-xs hover:underline"
                      >
                        Manage
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-10 text-gray-400">
                  No courses found
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel; 
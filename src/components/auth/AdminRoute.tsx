import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { authAPI } from '@/lib/api';

interface AdminRouteProps {
  children: React.ReactNode;
}

const AdminRoute = ({ children }: AdminRouteProps) => {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        const response = await authAPI.getCurrentUser();
        setIsAdmin(response.success && response.data.role === 'admin');
        setIsLoading(false);
      } catch (error) {
        setIsAdmin(false);
        setIsLoading(false);
      }
    };

    checkAdminStatus();
  }, []);

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-neon-green"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/login?redirect=admin" replace />;
  }

  return <>{children}</>;
};

export default AdminRoute; 
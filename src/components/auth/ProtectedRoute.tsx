import { Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { authAPI } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';

// Define component props type
interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

    const checkAuthentication = async () => {
      try {
        const response = await authAPI.getCurrentUser();
        clearTimeout(timeoutId);
        setIsAuthenticated(response.success);
        setIsLoading(false);
      } catch (error: any) {
        clearTimeout(timeoutId);
        // Only handle actual auth failures, not timeouts/network issues
        if (error.status === 401) {
          setIsAuthenticated(false);
        } else {
          // Show toast for connectivity issues
          toast({
            title: "Connection issue",
            description: "Couldn't verify your login status. Please try again.",
            variant: "destructive"
          });
        }
        setIsLoading(false);
      }
    };

    checkAuthentication();

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [toast]);

  if (isLoading) {
    // Loading state while checking authentication
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neon-green"></div>
          <p className="text-neon-green">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to login page
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: window.location.pathname }} />;
  }

  // If authenticated, render the children
  return <>{children}</>;
};

export default ProtectedRoute; 
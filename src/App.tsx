import { Suspense, lazy, useState, useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/layout/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminRoute from "./components/auth/AdminRoute";

// Eagerly load main pages
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";

// Lazy load other pages for better performance
const Tools = lazy(() => import('./pages/Tools'));
const Courses = lazy(() => import('./pages/Courses'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const UserDashboard = lazy(() => import('./pages/user/UserDashboard'));
const UserCourseView = lazy(() => import('./pages/user/UserCourseView'));
const UserCourseList = lazy(() => import('./pages/user/UserCourseList'));
const AdminCourseManagement = lazy(() => import('./pages/admin/AdminCourseManagement'));
const AdminVideoManagement = lazy(() => import('./pages/admin/AdminVideoManagement'));
const AdminUserManagement = lazy(() => import('./pages/admin/AdminUserManagement'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const PaymentManagement = lazy(() => import('./pages/admin/PaymentManagement'));

// Tool pages
const ToolDetailPage = lazy(() => import('./pages/tools/ToolDetailPage'));

// Course pages
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage'));

// Loading component for Suspense fallback
const Loading = () => (
  <div className="h-[60vh] flex items-center justify-center">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-neon-green"></div>
  </div>
);

// Error component for query errors
const QueryErrorBoundary = ({ children }: { children: React.ReactNode }) => {
  return (
    <ErrorBoundary fallback={
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="text-red-500 text-2xl">Something went wrong</div>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-neon-green text-black rounded hover:bg-opacity-80"
        >
          Reload page
        </button>
      </div>
    }>
      {children}
    </ErrorBoundary>
  );
};

// Type for API errors
interface ApiError extends Error {
  response?: {
    status?: number;
    data?: any;
  };
}

// Create the query client with improved configuration
const createQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        const apiError = error as ApiError;
        // Don't retry on 404 or 401 errors
        if (
          apiError.response?.status === 404 || 
          apiError.response?.status === 401 ||
          apiError.response?.status === 403
        ) {
          return false;
        }
        // Retry other errors up to 2 times
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
      refetchOnWindowFocus: false,
      staleTime: 2 * 60 * 1000, // 2 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
    },
    mutations: {
      retry: false,
    }
  }
});

const App = () => {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<Index />} />
                
                {/* Tools routes */}
                <Route path="/tools" element={
                  <QueryErrorBoundary>
                    <Suspense fallback={<Loading />}>
                      <Tools />
                    </Suspense>
                  </QueryErrorBoundary>
                } />
                <Route path="/tools/:id" element={
                  <QueryErrorBoundary>
                    <Suspense fallback={<Loading />}>
                      <ToolDetailPage />
                    </Suspense>
                  </QueryErrorBoundary>
                } />
                
                {/* Courses routes */}
                <Route path="/courses" element={
                  <QueryErrorBoundary>
                    <Suspense fallback={<Loading />}>
                      <Courses />
                    </Suspense>
                  </QueryErrorBoundary>
                } />
                <Route path="/courses/:id" element={
                  <QueryErrorBoundary>
                    <Suspense fallback={<Loading />}>
                      <CourseDetailPage />
                    </Suspense>
                  </QueryErrorBoundary>
                } />
                
                {/* Authentication route */}
                <Route path="/login" element={<LoginPage />} />
                
                {/* User Dashboard routes */}
                <Route path="/dashboard" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <Suspense fallback={<Loading />}>
                        <UserDashboard />
                      </Suspense>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/dashboard/courses" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <Suspense fallback={<Loading />}>
                        <UserCourseList />
                      </Suspense>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/dashboard/courses/:id" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <Suspense fallback={<Loading />}>
                        <UserCourseView />
                      </Suspense>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                
                {/* Admin routes - protected with both ProtectedRoute and AdminRoute */}
                <Route path="/admin" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <AdminRoute>
                        <Suspense fallback={<Loading />}>
                          <AdminPanel />
                        </Suspense>
                      </AdminRoute>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/admin/courses" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <AdminRoute>
                        <Suspense fallback={<Loading />}>
                          <AdminCourseManagement />
                        </Suspense>
                      </AdminRoute>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/admin/courses/:id/videos" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <AdminRoute>
                        <Suspense fallback={<Loading />}>
                          <AdminVideoManagement />
                        </Suspense>
                      </AdminRoute>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/admin/videos" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <AdminRoute>
                        <Suspense fallback={<Loading />}>
                          <AdminVideoManagement />
                        </Suspense>
                      </AdminRoute>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/admin/users" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <AdminRoute>
                        <Suspense fallback={<Loading />}>
                          <AdminUserManagement />
                        </Suspense>
                      </AdminRoute>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/admin/payments" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <AdminRoute>
                        <Suspense fallback={<Loading />}>
                          <PaymentManagement />
                        </Suspense>
                      </AdminRoute>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                <Route path="/admin/reviews" element={
                  <QueryErrorBoundary>
                    <ProtectedRoute>
                      <AdminRoute>
                        <Suspense fallback={<Loading />}>
                          <AdminReviewsPage />
                        </Suspense>
                      </AdminRoute>
                    </ProtectedRoute>
                  </QueryErrorBoundary>
                } />
                
                {/* 404 route */}
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
            <Toaster />
            <Sonner position="top-right" />
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;

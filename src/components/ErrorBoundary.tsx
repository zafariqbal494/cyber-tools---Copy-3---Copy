import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { logger } from '@/lib/logger';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { 
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to our logging service
    logger.error('Error boundary caught error:', { 
      error: error.toString(),
      stack: error.stack,
      componentStack: errorInfo.componentStack
    });
    
    this.setState({ 
      error,
      errorInfo
    });
  }

  handleRefresh = () => {
    // Reload the current page
    window.location.reload();
  };

  handleGoHome = () => {
    // Navigate to the home page
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      // If there's a custom fallback, use it
      if (this.props.fallback) {
        return this.props.fallback;
      }
      
      // Default fallback UI
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center bg-cyber-dark border border-neon-green/20 rounded-lg shadow-lg mx-auto max-w-2xl my-8">
          <AlertTriangle size={48} className="text-orange-500 mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Something went wrong</h2>
          <div className="mb-6 text-gray-400">
            <p className="mb-2">We've encountered an unexpected error.</p>
            <p>Our team has been notified and is working on a fix.</p>
          </div>
          
          {/* Error details (collapsed in production) */}
          {process.env.NODE_ENV !== 'production' && this.state.error && (
            <details className="mb-6 p-4 bg-cyber-dark-light rounded-md text-left overflow-auto max-h-56">
              <summary className="text-neon-green cursor-pointer">View error details</summary>
              <pre className="mt-2 text-xs text-gray-400 overflow-auto">
                <code>{this.state.error.toString()}</code>
                {this.state.error.stack && (
                  <div className="mt-2 pt-2 border-t border-gray-700">
                    <code>{this.state.error.stack}</code>
                  </div>
                )}
                {this.state.errorInfo && (
                  <div className="mt-2 pt-2 border-t border-gray-700">
                    <code>{this.state.errorInfo.componentStack}</code>
                  </div>
                )}
              </pre>
            </details>
          )}
          
          <div className="flex gap-4">
            <button
              onClick={this.handleRefresh}
              className="flex items-center gap-2 px-4 py-2 bg-neon-green/10 text-neon-green rounded-md border border-neon-green/30 hover:bg-neon-green/20 transition-colors"
            >
              <RefreshCcw size={16} />
              Refresh Page
            </button>
            <button
              onClick={this.handleGoHome}
              className="px-4 py-2 bg-cyber-dark-light text-white rounded-md border border-gray-700 hover:bg-cyber-dark-lighter transition-colors"
            >
              Go to Home Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary; 
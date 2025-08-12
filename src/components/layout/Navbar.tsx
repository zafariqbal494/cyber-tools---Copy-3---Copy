import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Menu, X, Lock, UserCircle2 } from 'lucide-react';
import axios from 'axios';

interface UserData {
  id: number;
  email: string;
  role: string;
}

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is authenticated
    const checkAuth = async () => {
      try {
        const response = await axios.get('/api/auth/me', { withCredentials: true });
        if (response.data.success) {
          setUser(response.data.data);
        } else {
          setUser(null);
        }
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const renderAuthButtons = () => {
    if (loading) return null;

    if (user) {
      // User is logged in - show appropriate dashboard link
      if (user.role === 'admin') {
        return (
          <>
            <Link to="/admin" className="flex items-center gap-1 font-mono text-white/80 hover:text-neon-green transition-colors text-xs">
              <Lock className="h-3 w-3" />
              ADMIN PANEL
            </Link>
            <Link to="/dashboard" className="flex items-center gap-1 font-mono text-white/80 hover:text-neon-green transition-colors text-xs">
              <UserCircle2 className="h-3 w-3" />
              MY DASHBOARD
            </Link>
          </>
        );
      } else {
        return (
          <Link to="/dashboard" className="flex items-center gap-1 font-mono text-white/80 hover:text-neon-green transition-colors text-xs">
            <UserCircle2 className="h-3 w-3" />
            MY DASHBOARD
          </Link>
        );
      }
    } else {
      // User is not logged in - show login link
      return (
        <Link to="/login" className="flex items-center gap-1 font-mono text-white/80 hover:text-neon-green transition-colors text-xs">
          <UserCircle2 className="h-3 w-3" />
          LOGIN
        </Link>
      );
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-cyber-dark/90 backdrop-blur-md border-b border-neon-green/20">
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2 group">
            <Shield className="h-6 w-6 text-neon-green group-hover:animate-glow" />
            <span className="font-mono font-bold text-lg text-white">
              CYBER<span className="text-neon-green">SANCTUARY</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            <Link to="/" className="font-mono text-white/80 hover:text-neon-green transition-colors">HOME</Link>
            <Link to="/tools" className="font-mono text-white/80 hover:text-neon-green transition-colors">TOOLS</Link>
            <Link to="/courses" className="font-mono text-white/80 hover:text-neon-green transition-colors">COURSES</Link>
            <a href="https://t.me/octoproz" target="_blank" rel="noopener noreferrer" className="btn-cyber">CONTACT</a>
            {renderAuthButtons()}
          </div>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden text-white/80 hover:text-neon-green"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-neon-green/20 mt-3 flex flex-col gap-4">
            <Link 
              to="/" 
              className="font-mono text-white/80 hover:text-neon-green py-2"
              onClick={() => setIsMenuOpen(false)}
            >
              HOME
            </Link>
            <Link 
              to="/tools" 
              className="font-mono text-white/80 hover:text-neon-green py-2"
              onClick={() => setIsMenuOpen(false)}
            >
              TOOLS
            </Link>
            <Link 
              to="/courses" 
              className="font-mono text-white/80 hover:text-neon-green py-2"
              onClick={() => setIsMenuOpen(false)}
            >
              COURSES
            </Link>
            <a 
              href="https://t.me/octoproz" 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn-cyber w-full text-center mt-2"
              onClick={() => setIsMenuOpen(false)}
            >
              CONTACT
            </a>
            
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link 
                    to="/admin" 
                    className="flex items-center gap-1 font-mono text-white/80 hover:text-neon-green py-2 text-xs"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Lock className="h-3 w-3" />
                    ADMIN PANEL
                  </Link>
                )}
                <Link 
                  to="/dashboard" 
                  className="flex items-center gap-1 font-mono text-white/80 hover:text-neon-green py-2 text-xs"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <UserCircle2 className="h-3 w-3" />
                  MY DASHBOARD
                </Link>
              </>
            ) : (
              <Link 
                to="/login" 
                className="flex items-center gap-1 font-mono text-white/80 hover:text-neon-green py-2 text-xs"
                onClick={() => setIsMenuOpen(false)}
              >
                <UserCircle2 className="h-3 w-3" />
                LOGIN
              </Link>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;

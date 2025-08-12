import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authAPI } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

interface LoginFormProps {
  onLoginSuccess: () => void;
}

const LoginForm = ({ onLoginSuccess }: LoginFormProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);
    
    try {
      const response = await authAPI.login(email, password);
      
      if (response.success) {
        if (response.data.role === 'admin') {
          toast({
            title: "Login Successful",
            description: "Welcome to the admin panel",
          });
          onLoginSuccess();
        } else {
          setLoginError('Access denied. Admin permissions required.');
        }
      }
    } catch (error: any) {
      setLoginError(error.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-cyber-dark border border-neon-green/30 rounded-md overflow-hidden">
      <div className="px-6 py-4 bg-gradient-to-r from-neon-green/20 to-transparent border-b border-neon-green/30">
        <h2 className="text-xl font-mono font-semibold text-white">Admin Login</h2>
        <p className="text-sm text-white/70">Please login to access the admin panel</p>
      </div>
      
      <form onSubmit={handleLogin} className="p-6 space-y-4">
        {loginError && (
          <div className="p-3 bg-red-500/20 border border-red-500/30 rounded text-white text-sm">
            {loginError}
          </div>
        )}
        
        <div>
          <label htmlFor="email" className="block text-white/70 text-sm mb-2">Email</label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-cyber-light border-neon-green/30 text-white"
            required
          />
        </div>
        
        <div>
          <label htmlFor="password" className="block text-white/70 text-sm mb-2">Password</label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-cyber-light border-neon-green/30 text-white"
            required
          />
        </div>
        
        <Button 
          type="submit" 
          className="w-full bg-neon-green hover:bg-neon-green/90 text-cyber-dark font-mono"
          disabled={isLoading}
        >
          {isLoading ? 'Logging in...' : 'Login'}
        </Button>
      </form>
    </div>
  );
};

export default LoginForm; 
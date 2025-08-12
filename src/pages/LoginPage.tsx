import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Loader2 } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { authAPI } from '@/lib/api';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// Define the validation schema with Zod
const loginSchema = z.object({
  email: z.string()
    .email('Invalid email address')
    .min(1, 'Email is required'),
  password: z.string()
    .min(6, 'Password must be at least 6 characters long')
    .max(100, 'Password is too long')
});

// TypeScript type from the schema
type LoginFormInputs = z.infer<typeof loginSchema>;

const LoginPage = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Initialize react-hook-form with zod validation
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const onSubmit = async (data: LoginFormInputs) => {
    setLoading(true);

    try {
      const response = await authAPI.login(data.email, data.password);

      if (response.success) {
        toast({
          title: "Login successful",
          description: "Welcome back!",
          variant: "default",
        });

        // Check user role for redirect
        if (response.data.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.response?.data?.message || "Please check your credentials and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-20 min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md bg-cyber-dark border border-neon-green/40 rounded-lg p-8 shadow-lg">
        <div className="flex justify-center mb-6">
          <Shield className="h-12 w-12 text-neon-green" />
        </div>
        <h1 className="text-2xl font-bold text-center text-white mb-6">Login to Your Account</h1>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              {...register('email')}
              className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-neon-green focus:border-transparent"
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby="email-error"
            />
            {errors.email && (
              <p id="email-error" className="mt-1 text-sm text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>
          
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              {...register('password')}
              className="w-full bg-cyber-dark-light border border-gray-700 rounded-md py-2 px-3 text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-neon-green focus:border-transparent"
              aria-invalid={errors.password ? 'true' : 'false'}
              aria-describedby="password-error"
            />
            {errors.password && (
              <p id="password-error" className="mt-1 text-sm text-red-400">
                {errors.password.message}
              </p>
            )}
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-neon-green text-cyber-dark font-bold py-2 px-4 rounded-md hover:bg-neon-green/90 transition-colors duration-300 flex items-center justify-center"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 
                Logging In...
              </>
            ) : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage; 
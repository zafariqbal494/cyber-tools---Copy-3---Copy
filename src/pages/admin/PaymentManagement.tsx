import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle, X, Filter, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { Spinner } from '@/components/ui/spinner';

interface Payment {
  id: number;
  user_email: string;
  product_id: number;
  product_name: string;
  product_type: 'course' | 'tool';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  screenshot_url: string;
  transaction_date: string;
  updated_at: string;
}

const PaymentManagement = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'approved', 'rejected'
  const { toast } = useToast();

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      setIsLoading(true);
      console.log('Fetching payments from API...');
      
      try {
        // Try the regular endpoint first
        const response = await api.get('/api/admin/payments');
        
        console.log('API response:', response.data);
        
        if (response.data.success) {
          setPayments(response.data.data || []);
          return;
        } else {
          console.error('API returned unsuccessful response:', response.data);
        }
      } catch (primaryError) {
        console.error('Primary endpoint error:', primaryError);
        
        // Try the direct endpoint as first fallback
        try {
          console.log('Trying direct endpoint...');
          const directResponse = await api.get('/api/admin/payments-direct');
          
          if (directResponse.data.success) {
            console.log('Direct endpoint success:', directResponse.data);
            setPayments(directResponse.data.data || []);
            toast({
              title: "Note",
              description: "Using direct API endpoint",
            });
            return;
          }
        } catch (directError) {
          console.error('Direct endpoint failed:', directError);
          
          // Try the debug endpoint as second fallback
          try {
            console.log('Trying debug endpoint...');
            const debugResponse = await api.get('/api/admin/payments-debug');
            
            if (debugResponse.data.success) {
              console.log('Debug endpoint success:', debugResponse.data);
              setPayments(debugResponse.data.data || []);
              toast({
                title: "Note",
                description: "Using test data - regular payment API is not available",
              });
              return;
            }
          } catch (debugError) {
            console.error('Debug endpoint also failed:', debugError);
            throw primaryError; // Re-throw the original error
          }
        }
      }
      
      // If we get here, all endpoints failed but didn't throw
      toast({
        title: "Error",
        description: "Failed to load payments. All API endpoints returned errors.",
        variant: "destructive",
      });
    } catch (error: any) {
      console.error('Failed to fetch payments:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to load payments. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async (paymentId: number, status: 'approved' | 'rejected') => {
    try {
      const response = await api.put(`/api/admin/payments/${paymentId}/status`, { status });
      
      if (response.data.success) {
        toast({
          title: "Success",
          description: `Payment ${status} successfully`,
        });
        
        // Update local state
        setPayments(prevPayments => 
          prevPayments.map(payment => 
            payment.id === paymentId ? { ...payment, status } : payment
          )
        );
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || `Failed to ${status} payment`,
        variant: "destructive",
      });
    }
  };

  // Filter payments based on selected filter
  const filteredPayments = filter === 'all' 
    ? payments 
    : payments.filter(payment => payment.status === filter);

  return (
    <div className="container mx-auto px-4 py-16 min-h-screen">
      <div className="mb-8">
        <Link to="/admin" className="text-neon-green flex items-center hover:underline">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Admin Panel
        </Link>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mt-4 gap-4">
          <h1 className="text-2xl font-bold text-white">Payment Management</h1>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center space-x-2">
              <Button 
                variant={filter === 'all' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilter('all')}
              >
                All
              </Button>
              <Button 
                variant={filter === 'pending' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilter('pending')}
                className={filter === 'pending' ? 'bg-yellow-500 hover:bg-yellow-600' : ''}
              >
                Pending
              </Button>
              <Button 
                variant={filter === 'approved' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilter('approved')}
                className={filter === 'approved' ? 'bg-green-500 hover:bg-green-600' : ''}
              >
                Approved
              </Button>
              <Button 
                variant={filter === 'rejected' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setFilter('rejected')}
                className={filter === 'rejected' ? 'bg-red-500 hover:bg-red-600' : ''}
              >
                Rejected
              </Button>
            </div>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchPayments}
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>
      
      <div className="bg-cyber-dark border border-neon-green/20 rounded-lg shadow-lg overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center">
            <Spinner className="mx-auto mb-2" />
            <p className="text-gray-400">Loading payments...</p>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="py-20 text-center">
            <AlertCircle className="h-10 w-10 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-400">No {filter !== 'all' ? filter : ''} payments found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-800">
              <thead className="bg-cyber-dark-light">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-cyber-dark divide-y divide-gray-800">
                {filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {payment.user_email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {payment.product_name}
                      <span className="ml-1 text-xs text-gray-500">
                        ({payment.product_type})
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      ${payment.amount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {new Date(payment.transaction_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        payment.status === 'approved' 
                          ? 'bg-green-500/20 text-green-400' 
                          : payment.status === 'rejected'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {payment.status === 'pending' && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleUpdateStatus(payment.id, 'approved')}
                            className="text-green-500 hover:text-green-400"
                            title="Approve Payment"
                          >
                            <CheckCircle className="h-5 w-5" />
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(payment.id, 'rejected')}
                            className="text-red-500 hover:text-red-400"
                            title="Reject Payment"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      )}
                      {payment.status !== 'pending' && (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentManagement; 
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X, FileImage, User, DollarSign, Calendar } from 'lucide-react';
import { toast } from "@/hooks/use-toast";
import { paymentAPI } from "@/lib/api";

interface Payment {
  id: number;
  user_email: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  screenshot_url: string;
  transaction_date: string;
  product_name: string;
}

interface PaymentsListProps {
  payments: Payment[];
  isLoading: boolean;
  onRefresh: () => void;
}

const PaymentsList = ({ payments, isLoading, onRefresh }: PaymentsListProps) => {
  const [viewingScreenshot, setViewingScreenshot] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter payments based on search query
  const filteredPayments = payments.filter(payment => 
    payment.user_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    payment.product_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleApprove = async (id: number) => {
    try {
      const response = await paymentAPI.updatePaymentStatus(id, 'approved');
      
      if (response.success) {
        toast({
          title: "Payment Approved",
          description: "Access has been granted. Confirmation email has been sent.",
        });
        onRefresh();
      }
    } catch (error) {
      console.error('Approve payment error:', error);
      toast({
        title: "Error",
        description: "Failed to approve payment. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  const handleReject = async (id: number) => {
    try {
      const response = await paymentAPI.updatePaymentStatus(id, 'rejected');
      
      if (response.success) {
        toast({
          title: "Payment Rejected",
          description: "The user has been notified about the rejected payment.",
          variant: "destructive"
        });
        onRefresh();
      }
    } catch (error) {
      console.error('Reject payment error:', error);
      toast({
        title: "Error",
        description: "Failed to reject payment. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  const getScreenshotUrl = (filename: string) => {
    return `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/uploads/${filename}`;
  };

  return (
    <div className="bg-cyber-dark border border-neon-green/30 rounded-md overflow-hidden">
      <div className="px-6 py-4 bg-gradient-to-r from-neon-green/20 to-transparent border-b border-neon-green/30">
        <h2 className="text-xl font-mono font-semibold text-white">Payment Management</h2>
        <p className="text-sm text-white/70">Review and verify payments before granting access</p>
      </div>
      
      <div className="p-6 border-b border-neon-green/20">
        <Input
          type="text"
          placeholder="Search by email or product name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bg-cyber-light border-neon-green/30 text-white"
        />
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-white/70">Loading payments...</div>
      ) : filteredPayments.length === 0 ? (
        <div className="p-12 text-center text-white/70">No payments found</div>
      ) : (
        <div className="p-6">
          <div className="space-y-4">
            {filteredPayments.map(payment => (
              <div 
                key={payment.id} 
                className={`p-4 border ${
                  payment.status === 'approved' ? 'border-green-500/30 bg-green-500/10' :
                  payment.status === 'rejected' ? 'border-red-500/30 bg-red-500/10' :
                  'border-neon-green/30 bg-cyber-light/50'
                } rounded-md`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="font-mono text-lg font-semibold text-white">{payment.product_name}</div>
                    <div className="flex items-center gap-4 text-white/70 text-sm">
                      <div className="flex items-center gap-1">
                        <User className="h-4 w-4 text-neon-green/70" />
                        {payment.user_email}
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4 text-neon-green/70" />
                        ${payment.amount}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4 text-neon-green/70" />
                        {new Date(payment.transaction_date).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-neon-green/30 text-white hover:bg-neon-green/10"
                      onClick={() => setViewingScreenshot(payment.screenshot_url)}
                    >
                      <FileImage className="h-4 w-4 mr-1" />
                      View Proof
                    </Button>
                    
                    {payment.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          className="bg-green-500 hover:bg-green-600 text-white"
                          onClick={() => handleApprove(payment.id)}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReject(payment.id)}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </>
                    )}
                    
                    {payment.status === 'approved' && (
                      <span className="text-sm font-medium text-green-500 bg-green-500/20 px-2 py-1 rounded">
                        Approved
                      </span>
                    )}
                    
                    {payment.status === 'rejected' && (
                      <span className="text-sm font-medium text-red-500 bg-red-500/20 px-2 py-1 rounded">
                        Rejected
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Screenshot Viewer Modal */}
      {viewingScreenshot && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-6">
          <div className="bg-cyber-dark border border-neon-green/30 rounded-md max-w-2xl w-full relative">
            <div className="p-4 border-b border-neon-green/30 flex items-center justify-between">
              <h3 className="font-mono font-semibold">Payment Screenshot</h3>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white/70 hover:text-white"
                onClick={() => setViewingScreenshot(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-6">
              <img 
                src={getScreenshotUrl(viewingScreenshot)} 
                alt="Payment screenshot" 
                className="max-w-full max-h-[70vh] object-contain mx-auto"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0yNCAyMi41MjVoLTI0di0yMWgyNHYyMXptLTEtMjBoLTIydjE5aDIydi0xOXptLTEgMThoLTIwdi0xN2gyMHYxN3ptLTItMTVoLTE2djEzaDE2di0xM3ptLTItMmgtMTJ2MWgxMnYtMXptLTEwIDExLjc1bC0yLTIgMi4yNS0yLjI1LTEuNS0xLjUtMy43NSAzLjc1IDMuNzUgMy43NSAxLjUtMS41LTIuMjUtMi4yNSAyIDJ6bTctLjI1bDIuMjUgMi4yNSAxLjUtMS41LTMuNzUtMy43NS0zLjc1IDMuNzUgMS41IDEuNSAyLjI1LTIuMjUtMiAyIDIuMjUgMi4yNS0yLjI1IDIuMjUgMy43NSAzLjc1IDMuNzUtMy43NS0zLjc1LTMuNzUgMS41LTEuNS0yLjI1LTIuMjUgMi0yelsiIGZpbGw9IiNmZjAwMDAifTwvc3ZnPg==';
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsList; 
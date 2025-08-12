import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bitcoin, Copy, Check, AlertTriangle, Upload, X, ArrowRight, Mail, User } from 'lucide-react';
import { toast } from "@/hooks/use-toast";
import { Form, FormField, FormItem, FormControl } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { api } from '@/lib/api';
import VerificationModal from './VerificationModal';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolName: string;
  price: number;
  productId?: number;
}

interface PaymentFormValues {
  email: string;
  username: string;
}

const PaymentModal = ({ isOpen, onClose, toolName, price, productId = 1 }: PaymentModalProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [copied, setCopied] = useState(false);
  const [fileSelected, setFileSelected] = useState(false);
  const [fileName, setFileName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [orderDetails, setOrderDetails] = useState<{ orderId: number; amount: number; email: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const form = useForm<PaymentFormValues>({
    defaultValues: {
      email: '',
      username: '',
    }
  });
  
  // Bitcoin wallet address (example)
  const walletAddress = "0x1234567890abcdef1234567890abcdef12345678";
  
  const handleCopy = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Address Copied",
      description: "Bitcoin address copied to clipboard",
    });
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFileSelected(true);
      setFileName(e.target.files[0].name);
    } else {
      setFileSelected(false);
      setFileName('');
    }
  };
  
  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };
  
  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      setIsSubmitting(true);
      
      // Check if a file is selected
      if (!fileInputRef.current?.files || fileInputRef.current.files.length === 0) {
        toast({
          title: "Missing Screenshot",
          description: "Please upload a screenshot of your payment",
          variant: "destructive"
        });
        setIsSubmitting(false);
        return;
      }
      
      // Validate file size before uploading (max 8MB)
      const fileSize = fileInputRef.current.files[0].size;
      const maxSize = 8 * 1024 * 1024; // 8MB
      
      if (fileSize > maxSize) {
        toast({
          title: "File Too Large",
          description: "Screenshot must be less than 8MB in size",
          variant: "destructive"
        });
        setIsSubmitting(false);
        return;
      }
      
      // Create form data for file upload
      const formData = new FormData();
      formData.append('user_email', data.email);
      formData.append('username', data.username);
      formData.append('product_id', productId.toString());
      formData.append('amount', price.toString());
      
      if (fileInputRef.current.files[0]) {
        formData.append('screenshot', fileInputRef.current.files[0]);
      }
      
      const response = await api.post(
        '/api/payments',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          timeout: 30000,
          withCredentials: true
        }
      );
      
      // Set order details and show verification modal
      setOrderDetails({
        orderId: response.data.orderId || Math.floor(Math.random() * 1000), // Fallback if no orderId
        amount: Number(price), // Ensure price is converted to number
        email: data.email
      });
      setVerificationModalOpen(true);
      onClose(); // Close payment modal
      
    } catch (error) {
      console.error('Payment submission error:', error);
      
      let errorMessage = "There was an error submitting your payment. Please try again.";
      
      if (error.response) {
        if (error.response.status === 500) {
          errorMessage = "Server error. Please try again later or contact support.";
        } else if (error.response.data && error.response.data.message) {
          errorMessage = error.response.data.message;
        }
      } else if (error.request) {
        errorMessage = "No response from server. Please check your internet connection and try again.";
      }
      
      toast({
        title: "Payment Submission Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  });

  const goToNextStep = () => {
    if (form.getValues().email && form.getValues().username) {
      setCurrentStep(2);
    } else {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
    }
  };
  
  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="mx-auto w-[calc(100%-32px)] max-w-xs sm:max-w-md bg-cyber-dark border border-neon-green/30 text-white p-0 overflow-hidden rounded-lg">
          <div className="absolute right-4 top-4 z-50">
            <button onClick={onClose} className="rounded-full p-1 hover:bg-white/10">
              <X className="h-4 w-4 text-white/70" />
            </button>
          </div>
          
          <div className="bg-gradient-to-r from-neon-green/20 to-transparent p-3">
            <DialogHeader>
              <div className="flex flex-col items-start">
                <div className="bg-yellow-500/20 px-2 py-1 rounded border border-yellow-500/30 mb-2">
                  <span className="text-yellow-500 font-mono font-bold">${price}</span>
                </div>
                <DialogTitle className="text-lg font-mono text-white">
                  {toolName}
                </DialogTitle>
              </div>
            </DialogHeader>
          </div>
          
          {/* Payment Steps Indicator */}
          <div className="flex items-center px-6 py-3 bg-black/30 border-y border-neon-green/20 -mt-4">
            <div className={`flex items-center ${currentStep === 1 ? 'text-neon-green' : 'text-white/50'}`}>
              <span className="h-5 w-5 rounded-full flex items-center justify-center text-xs border mr-2 bg-cyber-dark">1</span>
              <span className="text-sm font-mono">Details</span>
            </div>
            
            <ArrowRight className="h-3 w-3 mx-3 text-white/30" />
            
            <div className={`flex items-center ${currentStep === 2 ? 'text-neon-green' : 'text-white/50'}`}>
              <span className="h-5 w-5 rounded-full flex items-center justify-center text-xs border mr-2 bg-cyber-dark">2</span>
              <span className="text-sm font-mono">Payment</span>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="p-4 pt-3 sm:p-6 sm:pt-4 space-y-4 sm:space-y-6 -mt-4">
            {currentStep === 1 ? (
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <Label htmlFor="username" className="text-xs sm:text-sm mb-1 sm:mb-2 block text-white/80 font-mono">
                    Username / Nickname
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-neon-green" />
                    <Input
                      id="username"
                      type="text"
                      placeholder="Choose a username or nickname"
                      className="pl-9 sm:pl-10 text-xs sm:text-sm bg-cyber-light border-neon-green/30 text-white"
                      {...form.register('username')}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="email" className="text-xs sm:text-sm mb-1 sm:mb-2 block text-white/80 font-mono">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-neon-green" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      className="pl-9 sm:pl-10 text-xs sm:text-sm bg-cyber-light border-neon-green/30 text-white"
                      {...form.register('email')}
                    />
                  </div>
                </div>
              
                <div className="pt-2 sm:pt-4">
                  <Button 
                    type="button" 
                    onClick={goToNextStep}
                    className="w-full bg-neon-green hover:bg-neon-green/90 text-cyber-dark font-mono text-xs sm:text-sm py-1.5 sm:py-2"
                  >
                    Continue to Payment
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <h2 className="text-base sm:text-lg font-mono font-semibold text-white">Bitcoin Payment</h2>
                  <p className="text-xs sm:text-sm text-white/70 mt-1">
                   Transfer  ${price} USDT of Bitcoin to mentioned Wallet Address
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="wallet-address" className="text-xs sm:text-sm mb-1 sm:mb-2 block text-white/80 font-mono">
                    <span className="text-neon-green font-bold">Network:</span> Tron (TRC20)
                  </Label>
                  <div className="relative">
                    <Input
                      id="wallet-address"
                      value={walletAddress}
                      readOnly
                      className="pr-10 sm:pr-12 font-mono text-xs sm:text-sm bg-cyber-light border-neon-green/30 text-white"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-neon-green hover:text-white"
                      aria-label="Copy Bitcoin address"
                    >
                      {copied ? <Check className="h-4 w-4 sm:h-5 sm:w-5" /> : <Copy className="h-4 w-4 sm:h-5 sm:w-5" />}
                    </button>
                  </div>
                  
                  <div className="mt-3 sm:mt-4 bg-cyber-light bg-opacity-50 p-2 sm:p-3 rounded border border-neon-green/20">
                    <div className="flex items-start">
                      <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500 mt-0.5 mr-2 flex-shrink-0" />
                      <p className="text-xs sm:text-sm text-white/80 font-mono">
                        Ensure you send the correct amount using a compatible network (TRC20). 
                        Save a screenshot of your transaction for verification.
                      </p>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h2 className="text-base sm:text-lg font-mono font-semibold text-white">Proof of Payment</h2>
                  
                  <div className="mt-2 sm:mt-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                      <Button
                        type="button"
                        onClick={triggerFileInput}
                        className="bg-cyber-light border border-neon-green/30 text-neon-green hover:bg-cyber-light/80 font-mono text-xs sm:text-sm py-1.5 px-3 w-fit"
                      >
                        Select Screenshot
                      </Button>
                      <div className="bg-cyber-light/50 px-2 py-1 rounded border border-neon-green/20 w-full sm:w-[200px] overflow-hidden">
                        <p className="text-xs text-white/70 font-mono truncate">
                          {fileSelected ? fileName : 'No file chosen'}
                        </p>
                      </div>
                    </div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/*"
                    />
                  </div>
                </div>
                
                <div className="flex flex-col space-y-2 sm:space-y-3 pt-2 sm:pt-4">
                  <Button 
                    type="submit" 
                    className="bg-neon-green hover:bg-neon-green/90 text-cyber-dark font-mono text-xs sm:text-sm py-1.5 sm:py-2"
                    disabled={!fileSelected || isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-cyber-dark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                      </span>
                    ) : (
                      <>
                        <Upload className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        Submit Payment Proof
                      </>
                    )}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline" 
                    onClick={() => setCurrentStep(1)}
                    className="border-neon-green/30 text-white/70 hover:bg-white/10 font-mono text-xs sm:text-sm py-1 sm:py-1.5"
                  >
                    Back to Details
                  </Button>
                </div>
              </div>
            )}
          </form>
        </DialogContent>
      </Dialog>
      
      {orderDetails && (
        <VerificationModal
          isOpen={verificationModalOpen}
          onClose={() => setVerificationModalOpen(false)}
          orderDetails={orderDetails}
        />
      )}
    </>
  );
};

export default PaymentModal;

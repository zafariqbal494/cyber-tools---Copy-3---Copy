import { Dialog, DialogContent } from "@/components/ui/dialog";
import { X } from 'lucide-react';

interface VerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderDetails: {
    orderId: number;
    amount: number;
    email: string;
  };
}

const VerificationModal = ({ isOpen, onClose, orderDetails }: VerificationModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="mx-auto w-[calc(100%-32px)] max-w-xs sm:max-w-md bg-cyber-dark border border-neon-green/30 text-white p-0 overflow-hidden rounded-lg">
        <div className="absolute right-2 top-2 z-50">
          <button onClick={onClose} className="rounded-full p-1 hover:bg-white/10">
            <X className="h-4 w-4 text-white/70" />
          </button>
        </div>

        <div className="p-4">
          <h2 className="text-xl font-bold font-mono mb-2 bg-gradient-to-r from-neon-green to-yellow-500 bg-clip-text text-transparent text-center">
            Verification Submitted
          </h2>

          <p className="text-white/80 text-xs sm:text-sm mb-2 font-mono leading-relaxed text-center">
            Your payment proof has been submitted successfully.
          </p>

          <div className="space-y-2 bg-black/30 p-3 rounded-lg border border-neon-green/20">
            <div className="flex justify-between items-center">
              <span className="text-white/60 font-mono text-xs">Order ID:</span>
              <span className="text-white-60 font-mono text-xs">{orderDetails.orderId}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-white/60 font-mono text-xs">Amount:</span>
              <span className="text-white-60 font-mono text-xs">${typeof orderDetails.amount === 'number' ? orderDetails.amount.toFixed(2) : orderDetails.amount}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-white/60 font-mono text-xs">Status:</span>
              <span className="text-yellow-500 font-mono text-xs uppercase bg-yellow-500/20 px-2 py-0.5 rounded border border-yellow-500/30">
                Pending Verification
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-white/60 font-mono text-xs">Email:</span>
              <span className="text-white-60 font-mono text-xs">{orderDetails.email}</span>
            </div>
          </div>

          <div className="space-y-2 mt-3">
            <h3 className="text-base font-mono font-bold text-white">What's Next?</h3>
            
            <div className="space-y-2 text-xs font-mono">
              <div className="flex gap-2">
                <span className="text-neon-green">1.</span>
                <p className="text-white/80">
                  Our team will verify your payment proof (usually within 10 minutes).
                </p>
              </div>
              
              <div className="flex gap-2">
                <span className="text-neon-green">2.</span>
                <p className="text-white/80">
                  Once verified, you'll receive an email confirmation with login credentials.
                </p>
              </div>
              
              <div className="flex gap-2">
                <span className="text-neon-green">3.</span>
                <p className="text-white/80">
                  If there are any issues with your payment, we'll contact you via email.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <button
              onClick={onClose}
              className="w-full bg-neon-green/90 hover:bg-neon-green text-cyber-dark font-mono py-2 rounded transition-all duration-200 text-xs uppercase tracking-wider font-black relative overflow-hidden border border-neon-green/20"
            >
              <span className="relative z-10 font-extrabold">BROWSE MORE COURSES</span>
            </button>
            
            <div className="mt-2 text-center text-xs text-white/60 font-mono">
              Need help? Contact us on Telegram{' '}
              <a 
                href="https://t.me/CyberTraining" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-neon-green hover:underline"
              >
                t.me/CyberTraining
              </a>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VerificationModal;
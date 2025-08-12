import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tool } from '@/data/toolsData';
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Bitcoin, Database, Search, Key, Lock, FileText, Network, Shield, HelpCircle } from 'lucide-react';
import PaymentModal from '@/components/tools/PaymentModal';
import { useIsMobile } from '@/hooks/use-mobile';
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

interface ToolDetailContentProps {
  tool: Tool;
}

const ToolDetailContent = ({ tool }: ToolDetailContentProps) => {
  const navigate = useNavigate();
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const isMobile = useIsMobile();
  const [isScrolled, setIsScrolled] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  
  const getIcon = () => {
    switch(tool.icon) {
      case 'network': return <Network className="h-10 w-10 text-neon-green" />;
      case 'database': return <Database className="h-10 w-10 text-neon-green" />;
      case 'search': return <Search className="h-10 w-10 text-neon-green" />;
      case 'key': return <Key className="h-10 w-10 text-neon-green" />;
      case 'lock': return <Lock className="h-10 w-10 text-neon-green" />;
      case 'file-lock': return <FileText className="h-10 w-10 text-neon-green" />;
      default: return <Database className="h-10 w-10 text-neon-green" />;
    }
  };

  // FAQs for the tool
  const faqs = [
    {
      question: `How does ${tool.name} work?`,
      answer: `${tool.name} works by utilizing advanced algorithms to analyze network traffic and identify vulnerabilities. Our tool is designed with ease-of-use in mind while providing professional-grade results.`
    },
    {
      question: "Is this tool legal to use?",
      answer: "Yes, this tool is legal when used for ethical purposes such as securing your own networks or networks you have permission to test. Always obtain proper authorization before performing security assessments."
    },
    {
      question: "Do I need technical expertise to use this tool?",
      answer: "Basic understanding of networking concepts is recommended, but our tool is designed with an intuitive interface that guides users through the process."
    },
    {
      question: "Does the purchase include updates?",
      answer: "Yes, your purchase includes lifetime updates to ensure the tool remains effective against emerging threats."
    },
    {
      question: "How is the payment processed?",
      answer: "We process payments via Bitcoin to ensure your privacy. The transaction is secure and anonymous."
    }
  ];

  return (
    <div className="container mx-auto px-4 py-12 pb-24 md:pb-12">
      <Button 
        variant="ghost" 
        className="mb-8 text-white/70 hover:text-white hover:bg-cyber-light"
        onClick={() => navigate('/tools')}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Tools
      </Button>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-cyber-light p-4 rounded-md border border-neon-green/30">
              {getIcon()}
            </div>
            <div>
              <h1 className="text-3xl font-mono font-bold mb-2">{tool.name}</h1>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono text-neon-green bg-cyber-dark/80 px-2 py-1 border border-neon-green/40 rounded">
                  {tool.purchaseCount.toLocaleString()} Purchases
                </span>
              </div>
            </div>
          </div>
          
          {/* Mobile Payment Summary (now placed directly after the tool name) */}
          {isMobile && (
            <div className="cyber-border bg-cyber-light p-4 mb-6">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-xl font-mono font-bold">${tool.price}</h3>
                <span className="text-sm font-mono text-neon-green bg-cyber-dark/80 px-2 py-1 border border-neon-green/40 rounded">
                  {tool.purchaseCount.toLocaleString()} Purchases
                </span>
              </div>
              <p className="text-white/60 mb-4 text-sm">One-time purchase</p>
              
              <Button 
                className="btn-cyber w-full py-5 flex items-center justify-center gap-2"
                onClick={() => setIsPaymentModalOpen(true)}
              >
                <Bitcoin className="h-5 w-5" />
                Pay with Bitcoin
              </Button>
              
              <div className="flex flex-wrap gap-2 mt-4">
                <div className="flex items-center gap-2 bg-cyber-dark/60 p-2 rounded flex-1">
                  <Lock className="text-neon-green h-4 w-4 flex-shrink-0" />
                  <p className="text-white/80 text-xs">Secure Transaction</p>
                </div>
                <div className="flex items-center gap-2 bg-cyber-dark/60 p-2 rounded flex-1">
                  <Shield className="text-neon-green h-4 w-4 flex-shrink-0" />
                  <p className="text-white/80 text-xs">Ethical Use Only</p>
                </div>
              </div>
            </div>
          )}
          
          <p className="text-white/80 mb-8 text-lg">{tool.description}</p>
          
          <h2 className="text-xl font-mono font-semibold mb-4">Specifications</h2>
          <ul className="space-y-2 mb-8">
            {tool.specifications.map((spec, index) => (
              <li key={index} className="flex items-center gap-2">
                <div className="h-2 w-2 bg-neon-green rounded-full" />
                <span className="text-white/80">{spec}</span>
              </li>
            ))}
          </ul>
          
          {/* FAQ Section */}
          <div className="mt-12 mb-8">
            <div className="cyber-border bg-cyber-darker bg-opacity-50 p-6 rounded-lg overflow-hidden relative">
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-20 h-20 bg-neon-green/5 rounded-full blur-2xl"></div>
              <div className="absolute bottom-0 left-0 w-16 h-16 bg-neon-green/5 rounded-full blur-xl"></div>
              
              <div className="flex items-center gap-3 mb-8">
                <HelpCircle className="text-neon-green h-6 w-6" />
                <h2 className="text-2xl font-mono font-bold">Frequently Asked Questions</h2>
              </div>
              
              <Accordion 
                type="single" 
                collapsible 
                className="w-full space-y-4"
              >
                {faqs.map((faq, index) => (
                  <AccordionItem 
                    key={index} 
                    value={`item-${index}`}
                    className={cn(
                      "cyber-border bg-cyber-light/50 overflow-hidden transition-all duration-200",
                      "border border-neon-green/20 rounded-md",
                      "hover:border-neon-green/40 group"
                    )}
                  >
                    <AccordionTrigger 
                      className={cn(
                        "text-white group-hover:text-neon-green font-mono py-5 px-4",
                        "flex items-center justify-between w-full",
                        "text-left text-base font-medium transition-all"
                      )}
                    >
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className={cn(
                      "text-white/80 px-4 pb-5 pt-1",
                      "animate-accordion-down data-[state=closed]:animate-accordion-up"
                    )}>
                      <div className="border-l-2 border-neon-green/30 pl-4">
                        {faq.answer}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              
              <div className="mt-6 pt-2 border-t border-neon-green/10 text-white/60 text-center text-sm">
                For Any Query Contact Us on Telegram t.me/Octoproz
              </div>
            </div>
          </div>
        </div>
        
        {/* Hide desktop payment card on mobile */}
        {!isMobile && (
          <div className="lg:col-span-1">
            <div className="cyber-border bg-cyber-light p-6 sticky top-24">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-2xl font-mono font-bold">${tool.price}</h3>
                <span className="text-sm font-mono text-neon-green bg-cyber-dark/80 px-2 py-1 border border-neon-green/40 rounded">
                  {tool.purchaseCount.toLocaleString()} Purchases
                </span>
              </div>
              <p className="text-white/60 mb-6">One-time purchase</p>
              
              <Button 
                className="btn-cyber w-full py-6 flex items-center justify-center gap-2 text-lg"
                onClick={() => setIsPaymentModalOpen(true)}
              >
                <Bitcoin className="h-5 w-5" />
                Pay with Bitcoin
              </Button>
              
              <Separator className="my-6 bg-white/10" />
              
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Lock className="text-neon-green h-5 w-5" />
                  <p className="text-white/80 text-sm">Secure Transaction</p>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="text-neon-green h-5 w-5" />
                  <p className="text-white/80 text-sm">For Ethical Use Only</p>
                </div>
                <div className="flex items-center gap-2">
                  <Key className="text-neon-green h-5 w-5" />
                  <p className="text-white/80 text-sm">Instant Access After Payment</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Sticky payment button for mobile */}
      {isMobile && (
        <div className={`fixed left-0 right-0 bottom-0 p-4 bg-cyber-darker border-t border-neon-green/30 
          transition-all duration-300 ${isScrolled ? 'translate-y-0' : 'translate-y-full'}`}>
          <Button 
            className="btn-cyber w-full py-5 flex items-center justify-center gap-2"
            onClick={() => setIsPaymentModalOpen(true)}
          >
            <Bitcoin className="h-5 w-5" />
            Pay with Bitcoin - ${tool.price}
          </Button>
        </div>
      )}
      
      <PaymentModal 
        isOpen={isPaymentModalOpen} 
        onClose={() => setIsPaymentModalOpen(false)} 
        toolName={tool.name}
        price={tool.price}
      />
    </div>
  );
};

export default ToolDetailContent;

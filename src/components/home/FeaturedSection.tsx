import { Shield, Database, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
const FeaturedSection = () => {
  const features = [{
    icon: <Shield className="h-8 w-8 text-neon-green" />,
    title: "Advanced Protection",
    description: "Our arsenal includes cutting-edge penetration testing tools designed for legitimate security professionals."
  }, {
    icon: <Database className="h-8 w-8 text-neon-green" />,
    title: "Vast Database",
    description: "Access an extensive collection of vulnerability scanners, network analyzers and exploitation frameworks."
  }, {
    icon: <Lock className="h-8 w-8 text-neon-green" />,
    title: "Secure Transactions",
    description: "Anonymous payments via Bitcoin, ensuring your privacy remains protected at all times."
  }];
  return <section id="about" className="bg-cyber-dark py-[8px]">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-mono font-bold mb-4">Why Choose <span className="text-neon-green">CyberSanctuary</span></h2>
          <p className="text-white/70 max-w-2xl mx-auto">
            We provide professional-grade cybersecurity tools for ethical hackers, penetration testers, and security researchers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => <Card key={index} className="cyber-border bg-cyber-light p-6 transition-all duration-300 hover:translate-y-[-5px]">
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-xl font-mono font-semibold mb-3">{feature.title}</h3>
              <p className="text-white/70 mb-4">{feature.description}</p>
            </Card>)}
        </div>

        <div className="mt-16 text-center">
          <Link to="/tools">
            <Button variant="outline" className="btn-cyber">
              Explore Our Arsenal
            </Button>
          </Link>
        </div>
      </div>
    </section>;
};
export default FeaturedSection;
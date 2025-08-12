import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import MatrixBackground from './MatrixBackground';
const Hero = () => {
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    setIsVisible(true);
  }, []);
  return <div className="relative h-screen flex items-center justify-center px-4 overflow-hidden">
      <MatrixBackground />
      
      <div className="absolute inset-0 bg-gradient-to-b from-cyber-dark/80 via-cyber-dark/60 to-cyber-dark z-10 py-0 my-[50px]"></div>
      
      <div className="relative z-20 max-w-5xl mx-auto text-center transform transition-all duration-1000 ease-out" style={{
      opacity: isVisible ? 1 : 0,
      transform: isVisible ? 'translateY(0)' : 'translateY(2rem)'
    }}>
        <div className="flex justify-center mb-6">
          <ShieldCheck className="text-neon-green w-16 h-16 animate-pulse-neon" />
        </div>
      
        <h1 className="font-mono text-4xl md:text-6xl lg:text-7xl font-bold mb-6">
          <span className="text-white">Elite Cyber Security Tools</span><br />
          <span className="text-neon-green animate-glow">for Ethical Hackers</span>
        </h1>
        
        <p className="text-white/80 text-xl md:text-2xl max-w-3xl mx-auto mb-10">
          使用顶级实用程序增强您的数字防御。
        </p>
        
<div className="flex flex-col sm:flex-row gap-4 justify-center">
  <Link to="/tools" className="btn-cyber text-lg px-8 py-3 animate-pulse-neon">
    Browse Tools
  </Link>
  <Link to="/Courses" className="btn-cyber bg-transparent text-lg px-8 py-3">
    Browse Courses
  </Link>
</div>
      </div>
      
      
    </div>;
};
export default Hero;

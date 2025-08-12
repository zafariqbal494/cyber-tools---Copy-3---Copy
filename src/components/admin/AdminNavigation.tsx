import { Link, useLocation } from 'react-router-dom';
import {   LayoutDashboard, BookOpen, FileVideo, Users,   CreditCard, Settings, FileText, Bell, Star } from 'lucide-react';

const AdminNavigation = () => {
  const location = useLocation();
  const currentPath = location.pathname;
  
  const navItems = [
    {
      label: 'Dashboard',
      icon: <LayoutDashboard className="h-4 w-4 mr-2" />,
      path: '/admin',
      active: currentPath === '/admin'
    },
    {
      label: 'Courses',
      icon: <BookOpen className="h-4 w-4 mr-2" />,
      path: '/admin/courses',
      active: currentPath.includes('/admin/courses') && !currentPath.includes('/videos')
    },
    {
      label: 'Video Management',
      icon: <FileVideo className="h-4 w-4 mr-2" />,
      path: '/admin/videos',
      active: currentPath.includes('/videos')
    },
        {      label: 'Students',      icon: <Users className="h-4 w-4 mr-2" />,      path: '/admin/users',      active: currentPath.includes('/admin/users')    },    {      label: 'Payments',      icon: <CreditCard className="h-4 w-4 mr-2" />,      path: '/admin/payments',      active: currentPath.includes('/admin/payments')    },    {      label: 'Reviews',      icon: <Star className="h-4 w-4 mr-2" />,      path: '/admin/reviews',      active: currentPath.includes('/admin/reviews')    },    {      label: 'Reports',      icon: <FileText className="h-4 w-4 mr-2" />,      path: '/admin/reports',      active: currentPath.includes('/admin/reports')    },    {      label: 'Notifications',
      icon: <Bell className="h-4 w-4 mr-2" />,
      path: '/admin/notifications',
      active: currentPath.includes('/admin/notifications')
    },
    {
      label: 'Settings',
      icon: <Settings className="h-4 w-4 mr-2" />,
      path: '/admin/settings',
      active: currentPath.includes('/admin/settings')
    },
  ];
  
  return (
    <nav className="space-y-1">
      {navItems.map((item, index) => (
        <Link
          key={index}
          to={item.path}
          className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
            item.active 
              ? 'bg-neon-green/10 text-neon-green' 
              : 'text-gray-400 hover:text-white hover:bg-cyber-dark-light'
          }`}
        >
          {item.icon}
          {item.label}
        </Link>
      ))}
    </nav>
  );
};

export default AdminNavigation; 
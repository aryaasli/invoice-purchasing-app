import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const DashboardLayout = ({ children }) => {
  // Start with closed sidebar on mobile, open on desktop
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    // Check if window is defined (client-side)
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024; // Open only on desktop
    }
    return false; // Default to closed for SSR
  });
  const [activeMenu, setActiveMenu] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();

  // Auto-detect active menu based on current route
  useEffect(() => {
    const path = location.pathname;
    if (path === '/dashboard' || path === '/') {
      setActiveMenu('overview');
    } else if (path === '/users') {
      setActiveMenu('users');
    } else if (path === '/invoices') {
      setActiveMenu('invoices');
    } else if (path === '/upload') {
      setActiveMenu('upload');
    } else if (path === '/reports') {
      setActiveMenu('reports');
    }
  }, [location]);

  // Handle window resize - close sidebar on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false); // Force close on mobile
      }
    };

    // Initial check
    handleResize();

    // Add event listener
    window.addEventListener('resize', handleResize);
    
    // Cleanup
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close sidebar when clicking menu item on mobile
  const handleMenuChange = (menu) => {
    setActiveMenu(menu);
    // Close sidebar on mobile after selecting menu
    if (window.innerWidth < 1024) { // lg breakpoint
      setSidebarOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeMenu={activeMenu}
        onMenuChange={handleMenuChange}
      />

      {/* Main Content */}
      <main className="min-h-screen lg:ml-64">
        {/* Header */}
        <Header
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* Page Content */}
        {children}
      </main>
    </div>
  );
};

export default DashboardLayout;

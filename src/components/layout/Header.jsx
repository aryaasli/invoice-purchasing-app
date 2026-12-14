import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Search, AlertCircle } from 'lucide-react';

const Header = ({ onMenuToggle, searchQuery, onSearchChange }) => {
  const location = useLocation();

  // Get page title based on current route
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard' || path === '/') return 'Dashboard';
    if (path === '/users') return 'User Management';
    if (path === '/invoices') return 'All Invoices';
    if (path === '/upload') return 'Upload Invoice';
    if (path === '/reports') return 'Reports';
    return 'Dashboard';
  };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200">
      <div className="h-full px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuToggle}
            className="p-2 hover:bg-slate-100 rounded-md transition-colors lg:hidden"
          >
            <Menu className="w-5 h-5 text-slate-600" />
          </button>
          <h1 className="text-lg font-medium text-slate-900">{getPageTitle()}</h1>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-md mx-6 hidden md:block">
          <div className="relative">
            <Search 
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" 
              strokeWidth={1.5} 
            />
            <input
              type="text"
              placeholder="Search invoices..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          <button className="p-2 hover:bg-slate-100 rounded-md transition-colors relative">
            <AlertCircle className="w-5 h-5 text-slate-600" strokeWidth={1.5} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full"></span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;

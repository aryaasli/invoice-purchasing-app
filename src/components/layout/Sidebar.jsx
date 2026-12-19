import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FileText, Archive, Upload, Users, TrendingUp, User, LogOut, X } from 'lucide-react';

const Sidebar = ({ isOpen, onClose, activeMenu, onMenuChange }) => {
  const navigate = useNavigate();
  const { user, signOut, isMasterAdmin } = useAuth();
  
  const isAdmin = isMasterAdmin();

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Menu items - User Management only for Master Admin, Upload only for Admin/Master Admin
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: FileText },
    { id: 'invoices', label: 'All Invoices', icon: Archive },
    ...(isAdmin ? [{ id: 'upload', label: 'Upload New', icon: Upload }] : []),
    ...(isAdmin ? [{ id: 'users', label: 'User Management', icon: Users }] : []),
    { id: 'reports', label: 'Reports', icon: TrendingUp },
  ];

  const handleMenuClick = (menuId) => {
    onMenuChange(menuId);
    
    // Navigate to specific routes
    if (menuId === 'overview') {
      navigate('/dashboard');
    } else if (menuId === 'invoices') {
      navigate('/invoices');
    } else if (menuId === 'users') {
      navigate('/users');
    } else if (menuId === 'upload') {
      navigate('/upload');
    } else if (menuId === 'reports') {
      navigate('/reports');
    } else if (menuId === 'profile') {
      navigate('/profile');
    }
    
    // Auto-close sidebar on mobile after navigation
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  return (
    <>
      {/* Sidebar - CRITICAL: Hidden by default on mobile with display:none fallback */}
      <aside
        className={`fixed left-0 top-0 h-full bg-white border-r border-slate-200 transition-transform duration-300 ease-in-out z-30 w-64
          ${isOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full lg:translate-x-0'}`}
        style={!isOpen && window.innerWidth < 1024 ? { display: 'none' } : {}}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="Logo" className="w-8 h-8" />
              <span className="font-medium text-slate-900 text-sm">InvoiceArchive</span>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden p-1 hover:bg-slate-100 rounded-md transition-colors"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleMenuClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* User Profile */}
          <div className="p-4 border-t border-slate-200 space-y-2">
            {/* My Profile Button */}
            <button
              onClick={() => handleMenuClick('profile')}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
            >
              <User className="w-4 h-4" strokeWidth={1.5} />
              <span>My Profile</span>
            </button>

            {/* User Info Card */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50">
              <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center">
                <User className="w-5 h-5 text-slate-600" strokeWidth={1.5} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
                  </p>
                  {isAdmin && (
                    <span className="px-1.5 py-0.5 bg-slate-900 text-white text-xs rounded">
                      Master
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate">
                  {user?.email}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 hover:bg-slate-200 rounded-md transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-20 lg:hidden"
          onClick={onClose}
        ></div>
      )}
    </>
  );
};

export default Sidebar;

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { 
  User, 
  Mail, 
  Lock, 
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
  Shield
} from 'lucide-react';

const MyProfilePage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({
    show: false,
    type: '',
    message: '',
  });

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        fullName: user.user_metadata?.full_name || '',
        email: user.email || '',
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotification({ show: false, type: '', message: '' });

    try {
      // Update user metadata (full name)
      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: formData.fullName,
        }
      });

      if (error) throw error;

      setNotification({
        show: true,
        type: 'success',
        message: 'Profile updated successfully!',
      });

      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 3000);

    } catch (error) {
      console.error('Update profile error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Failed to update profile',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.newPassword || !formData.confirmPassword) {
      setNotification({
        show: true,
        type: 'error',
        message: 'Please fill in all password fields',
      });
      return;
    }

    if (formData.newPassword.length < 6) {
      setNotification({
        show: true,
        type: 'error',
        message: 'Password must be at least 6 characters',
      });
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setNotification({
        show: true,
        type: 'error',
        message: 'New passwords do not match',
      });
      return;
    }

    setLoading(true);
    setNotification({ show: false, type: '', message: '' });

    try {
      // Update password
      const { data, error } = await supabase.auth.updateUser({
        password: formData.newPassword
      });

      if (error) throw error;

      setNotification({
        show: true,
        type: 'success',
        message: 'Password updated successfully!',
      });

      // Clear password fields
      setFormData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));

      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 3000);

    } catch (error) {
      console.error('Update password error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'Failed to update password',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 space-y-6 max-w-3xl">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-medium text-slate-900">My Profile</h2>
          <p className="text-sm text-slate-500 mt-1">
            Manage your account settings and preferences
          </p>
        </div>

        {/* Notification */}
        {notification.show && (
          <div
            className={`flex items-start gap-3 p-4 rounded-lg border ${
              notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
            )}
            <p
              className={`text-sm font-medium ${
                notification.type === 'success' ? 'text-emerald-900' : 'text-rose-900'
              }`}
            >
              {notification.message}
            </p>
          </div>
        )}

        {/* Profile Information */}
        <div className="bg-white rounded-lg border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h3 className="text-lg font-medium text-slate-900">Profile Information</h3>
            <p className="text-sm text-slate-500 mt-1">
              Update your account profile information
            </p>
          </div>

          <form onSubmit={handleUpdateProfile} className="p-6 space-y-5">
            {/* Full Name */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 mb-2">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="w-5 h-5 text-slate-400" strokeWidth={1.5} />
                </div>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  disabled={loading}
                  className="block w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Your full name"
                  required
                />
              </div>
            </div>

            {/* Email (read-only) */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="w-5 h-5 text-slate-400" strokeWidth={1.5} />
                </div>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  disabled
                  className="block w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
                />
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Email cannot be changed
              </p>
            </div>

            {/* Role Badge */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Role
              </label>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-slate-500" strokeWidth={1.5} />
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                  {user?.user_metadata?.role === 'master_admin' || user?.email === 'arya@gmail.com' 
                    ? 'Master Admin' 
                    : user?.user_metadata?.role === 'admin' 
                    ? 'Admin' 
                    : 'User'}
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" strokeWidth={1.5} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-lg border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h3 className="text-lg font-medium text-slate-900">Change Password</h3>
            <p className="text-sm text-slate-500 mt-1">
              Update your password to keep your account secure
            </p>
          </div>

          <form onSubmit={handleUpdatePassword} className="p-6 space-y-5">
            {/* New Password */}
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700 mb-2">
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="w-5 h-5 text-slate-400" strokeWidth={1.5} />
                </div>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  value={formData.newPassword}
                  onChange={handleChange}
                  disabled={loading}
                  className="block w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Enter new password"
                  minLength="6"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700 mb-2">
                Confirm New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="w-5 h-5 text-slate-400" strokeWidth={1.5} />
                </div>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  disabled={loading}
                  className="block w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Confirm new password"
                  minLength="6"
                />
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Password must be at least 6 characters
              </p>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                    Updating...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" strokeWidth={1.5} />
                    Update Password
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MyProfilePage;

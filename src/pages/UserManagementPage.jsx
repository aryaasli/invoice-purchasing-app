import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import DashboardLayout from '../components/layout/DashboardLayout';
import { UserPlus, Mail, Lock, User, X, CheckCircle, AlertCircle, Loader2, Shield, Trash2, Search, RefreshCw } from 'lucide-react';

const UserManagementPage = () => {
  const { createUser, user } = useAuth();
  
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    role: 'user',
  });
  const [notification, setNotification] = useState({
    show: false,
    type: '', // 'success' or 'error'
    message: '',
  });

  // Fetch users on mount
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      // Fetch from profiles table instead of auth.users
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Fetch profiles error:', error);
        throw error;
      }

      console.log('Fetched profiles:', data);
      setUsers(data || []);
      
    } catch (error) {
      console.error('Fetch users error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: 'Failed to load users. Make sure the profiles table exists in Supabase.',
      });
      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 5000);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Clear previous notifications
    setNotification({ show: false, type: '', message: '' });

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setNotification({
        show: true,
        type: 'error',
        message: 'Please enter a valid email address.',
      });
      setLoading(false);
      return;
    }

    try {
      const result = await createUser(
        formData.email,
        formData.password,
        {
          full_name: formData.fullName,
          role: formData.role,
        }
      );

      if (result.error) {
        setNotification({
          show: true,
          type: 'error',
          message: result.error,
        });
        setLoading(false);
        return;
      }

      // Success
      const successMessage = result.message || `User ${formData.email} created successfully!`;
      
      setNotification({
        show: true,
        type: 'success',
        message: successMessage,
      });

      // Reset form
      setFormData({
        email: '',
        password: '',
        fullName: '',
        role: 'user',
      });
      
      // Refresh user list
      await fetchUsers();
      
      setTimeout(() => {
        setShowModal(false);
        setNotification({ show: false, type: '', message: '' });
      }, 3000);

    } catch (error) {
      setNotification({
        show: true,
        type: 'error',
        message: error.message || 'An unexpected error occurred.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userToDelete) => {
    // Prevent deleting self
    if (userToDelete.email === user?.email) {
      setNotification({
        show: true,
        type: 'error',
        message: 'You cannot delete your own account!',
      });
      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 3000);
      return;
    }

    const confirmDelete = window.confirm(
      `Are you sure you want to delete user "${userToDelete.email}"?\n\nThis action cannot be undone.`
    );

    if (!confirmDelete) return;

    try {
      // Delete from profiles table
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userToDelete.id);

      if (error) {
        throw error;
      }

      setNotification({
        show: true,
        type: 'success',
        message: `User ${userToDelete.email} deleted successfully!`,
      });

      // Refresh user list
      await fetchUsers();

      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 3000);

    } catch (error) {
      console.error('Delete user error:', error);
      setNotification({
        show: true,
        type: 'error',
        message: 'Failed to delete user. ' + (error.message || 'Please try again.'),
      });
      setTimeout(() => {
        setNotification({ show: false, type: '', message: '' });
      }, 5000);
    }
  };

  // Filter users based on search
  const filteredUsers = users.filter(u => 
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadge = (userItem) => {
    const isMaster = userItem?.role === 'master_admin' || userItem?.email === 'arya@gmail.com';
    const isAdmin = userItem?.role === 'admin';
    
    if (isMaster) {
      return <span className="px-2 py-1 bg-slate-900 text-white text-xs rounded font-medium">Master Admin</span>;
    } else if (isAdmin) {
      return <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded font-medium">Admin</span>;
    } else {
      return <span className="px-2 py-1 bg-slate-200 text-slate-700 text-xs rounded font-medium">User</span>;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-medium text-slate-900">User Management</h2>
            <p className="text-sm text-slate-500 mt-1">
              Create and manage user accounts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchUsers}
              disabled={loadingUsers}
              className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 text-sm font-medium border border-slate-200 rounded-md hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              {loadingUsers ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
              ) : (
                <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-800 transition-colors"
            >
              <UserPlus className="w-4 h-4" strokeWidth={1.5} />
              Add New User
            </button>
          </div>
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

        {/* Info Card */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-medium text-blue-900">Master Admin Access</p>
              <p className="text-sm text-blue-700 mt-1">
                You are logged in as <strong>{user?.email}</strong>. You can create new user accounts here.
              </p>
              <div className="mt-3 p-3 bg-blue-100 rounded-md">
                <p className="text-xs font-medium text-blue-900 mb-1">📧 Email Confirmation Required</p>
                <p className="text-xs text-blue-700">
                  New users will receive a confirmation email from Supabase. They must click the confirmation link before they can log in.
                </p>
                <p className="text-xs text-blue-600 mt-2">
                  💡 <strong>Tip:</strong> To skip email confirmation, disable "Enable email confirmations" in your Supabase project settings (Authentication → Providers → Email).
                </p>
              </div>
              <p className="text-xs text-blue-600 mt-2">
                Note: User deletion requires Supabase Admin API or Edge Function setup.
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-slate-400" strokeWidth={1.5} />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by email or name..."
              className="block w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>
        </div>

        {/* Users List */}
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-medium text-slate-900">
              All Users ({filteredUsers.length})
            </h3>
          </div>

          {loadingUsers ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-slate-400 animate-spin" strokeWidth={1.5} />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <User className="w-12 h-12 text-slate-300 mx-auto mb-4" strokeWidth={1.5} />
              <p className="text-sm text-slate-500">
                {searchQuery ? 'No users found matching your search.' : 'No users yet. Create your first user!'}
              </p>
            </div>
          ) : (
            /* Desktop Table */
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">
                      Created
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredUsers.map((userItem) => (
                    <tr key={userItem.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                            <User className="w-5 h-5 text-slate-600" strokeWidth={1.5} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {userItem.full_name || 'No Name'}
                            </p>
                            <p className="text-sm text-slate-500">{userItem.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getRoleBadge(userItem)}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {formatDate(userItem.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {userItem.email !== user?.email && (
                            <button
                              onClick={() => handleDeleteUser(userItem)}
                              className="p-2 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                              title="Delete User"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                            </button>
                          )}
                          {userItem.email === user?.email && (
                            <span className="text-xs text-slate-400 italic">You</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Mobile Cards */}
          {!loadingUsers && filteredUsers.length > 0 && (
            <div className="block md:hidden divide-y divide-slate-200">
              {filteredUsers.map((userItem) => (
                <div key={userItem.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5 text-slate-600" strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {userItem.full_name || 'No Name'}
                        </p>
                        <p className="text-sm text-slate-500">{userItem.email}</p>
                      </div>
                    </div>
                    {userItem.email !== user?.email && (
                      <button
                        onClick={() => handleDeleteUser(userItem)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <div>{getRoleBadge(userItem)}</div>
                    <div>Created {formatDate(userItem.created_at)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create User Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg border border-slate-200 w-full max-w-md">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-slate-200">
                <h3 className="text-lg font-medium text-slate-900">Create New User</h3>
                <button
                  onClick={() => setShowModal(false)}
                  disabled={loading}
                  className="p-1 hover:bg-slate-100 rounded-md transition-colors disabled:opacity-50"
                >
                  <X className="w-5 h-5 text-slate-500" strokeWidth={1.5} />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleSubmit} className="p-6 space-y-5">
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
                      className="block w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500 transition-all"
                      placeholder="John Doe"
                      required
                    />
                  </div>
                </div>

                {/* Email */}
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
                      onChange={handleChange}
                      disabled={loading}
                      className="block w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500 transition-all"
                      placeholder="user@company.com"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="w-5 h-5 text-slate-400" strokeWidth={1.5} />
                    </div>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      disabled={loading}
                      className="block w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500 transition-all"
                      placeholder="Minimum 6 characters"
                      minLength="6"
                      required
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Password must be at least 6 characters long
                  </p>
                </div>

                {/* Role */}
                <div>
                  <label htmlFor="role" className="block text-sm font-medium text-slate-700 mb-2">
                    Role
                  </label>
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    disabled={loading}
                    className="block w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent disabled:bg-slate-50 disabled:text-slate-500 transition-all"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                {/* Submit Button */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    disabled={loading}
                    className="flex-1 px-4 py-2.5 bg-white text-slate-700 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                        Creating...
                      </>
                    ) : (
                      'Create User'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default UserManagementPage;

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import MasterAdminRoute from './components/MasterAdminRoute';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './components/AdminDashboard';
import UserManagementPage from './pages/UserManagementPage';
import AllInvoicesPage from './pages/AllInvoicesPage';
import UploadInvoicePage from './pages/UploadInvoicePage';
import ReportsPage from './pages/ReportsPage';
import MyProfilePage from './pages/MyProfilePage';
import TestSupabasePage from './pages/TestSupabasePage';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/test-supabase" element={<TestSupabasePage />} />
          
          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/invoices"
            element={
              <ProtectedRoute>
                <AllInvoicesPage />
              </ProtectedRoute>
            }
          />
          
          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <UploadInvoicePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <MyProfilePage />
              </ProtectedRoute>
            }
          />
          
          {/* Master Admin Only Routes */}
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <MasterAdminRoute>
                  <UserManagementPage />
                </MasterAdminRoute>
              </ProtectedRoute>
            }
          />
          
          {/* Redirect root to dashboard */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          {/* 404 - Redirect to dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
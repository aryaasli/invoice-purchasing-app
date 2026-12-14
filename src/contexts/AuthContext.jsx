import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active session
    checkSession();

    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const checkSession = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
    } catch (error) {
      console.error('Error checking session:', error);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error('Sign in error:', error);
      return { data: null, error: error.message };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setUser(null);
      setSession(null);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  };

  // Admin function: Create new user (Master Admin only)
  const createUser = async (email, password, userData = {}) => {
    try {
      // Note: This creates a user WITHOUT sending confirmation email
      // Set email_confirm to true to bypass email verification
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData, // Additional user metadata
          emailRedirectTo: undefined, // No email confirmation redirect
        },
      });

      if (error) throw error;

      // Note: In production, you should use Supabase Admin API
      // to create users without email confirmation requirement
      
      return { data, error: null };
    } catch (error) {
      console.error('Create user error:', error);
      return { data: null, error: error.message };
    }
  };

  const value = {
    user,
    session,
    loading,
    signIn,
    signOut,
    createUser,
    // Helper function to check if current user is master admin
    isMasterAdmin: () => {
      return user?.user_metadata?.role === 'master_admin' || user?.email === 'arya@gmail.com';
    },
    // Get user role
    getUserRole: () => {
      return user?.user_metadata?.role || 'user';
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

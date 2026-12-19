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

const isValidSupabasePublishableOrAnonKey = (key) => {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (!trimmed) return false;

  // Support new Supabase publishable keys (sb_publishable_...) and legacy JWT anon keys (eyJ...)
  if (trimmed.startsWith('sb_publishable_')) return trimmed.length >= 25;
  if (trimmed.startsWith('eyJ')) return trimmed.length >= 100;

  return trimmed.length >= 20;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        setLoading(false);
      }
    );

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const checkSession = async () => {
    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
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
  // Note: Client-side signUp() is for public/self sign-up. For creating users
  // without risking session changes, use a backend route or Supabase Edge Function.
  const createUser = async (email, password, userData = {}) => {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey =
        import.meta.env.VITE_SUPABASE_ANON_KEY ||
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      if (!supabaseUrl || !supabaseKey) {
        console.error('Supabase credentials missing!');
        return {
          data: null,
          error: 'Supabase configuration is missing. Please check your .env file.',
        };
      }

      if (!isValidSupabasePublishableOrAnonKey(supabaseKey)) {
        console.error('Supabase public/anon key looks invalid:', supabaseKey.substring(0, 20) + '...');
        return {
          data: null,
          error: 'Supabase public/anon key is invalid. Please copy the full key from Supabase Dashboard.',
        };
      }

      console.log('Creating user via Supabase...');

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            ...userData,
            created_by: user?.email || 'admin',
          },
        },
      });

      if (error) {
        console.error('Supabase signUp error:', error);
        throw error;
      }

      console.log('Supabase response:', data);

      if (data.user && !data.session) {
        return {
          data,
          error: null,
          message: 'User created! They need to confirm their email before logging in.',
        };
      }

      return {
        data,
        error: null,
        message: 'User created successfully! They can now log in.',
      };
    } catch (error) {
      console.error('Create user error:', error);

      const message = error?.message || '';

      if (message.includes('already registered')) {
        return { data: null, error: 'This email is already registered.' };
      }

      if (message.toLowerCase().includes('password')) {
        return { data: null, error: 'Password must be at least 6 characters.' };
      }

      if (message.toLowerCase().includes('fetch') || message.toLowerCase().includes('network')) {
        return {
          data: null,
          error: 'Network error. Please check your internet connection and Supabase configuration.',
        };
      }

      return { data: null, error: message || 'Failed to create user.' };
    }
  };

  const value = {
    user,
    session,
    loading,
    signIn,
    signOut,
    createUser,
    isMasterAdmin: () => {
      return user?.user_metadata?.role === 'master_admin' || user?.email === 'arya@gmail.com';
    },
    getUserRole: () => {
      return user?.user_metadata?.role || 'user';
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
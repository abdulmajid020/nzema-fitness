'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isConfigured } from '@/lib/supabase/client';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updatePassword: (password: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const mapUser = (u: {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string; role?: string; [key: string]: unknown };
  app_metadata?: { role?: string; [key: string]: unknown };
}): AuthUser => ({
  id: u.id,
  email: u.email || '',
  name: typeof u.user_metadata?.full_name === 'string'
    ? u.user_metadata.full_name
    : u.email?.split('@')[0] || 'User',
  role: (typeof u.app_metadata?.role === 'string' && u.app_metadata.role)
    || (typeof u.user_metadata?.role === 'string' && u.user_metadata.role)
    || 'Staff',
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(isConfigured);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isMounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (isMounted) {
        if (data?.user) {
          setUser(mapUser(data.user));
        }
        setLoading(false);
      }
    }).catch(() => {
      if (isMounted) {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setUser(session?.user ? mapUser(session.user) : null);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      return { success: false, error: 'Email and password are required' };
    }
    if (!supabase) {
      return { success: false, error: 'Supabase credentials missing. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
    if (error) {
      return { success: false, error: error.message };
    }
    if (data.user) {
      setUser(mapUser(data.user));
    }
    return { success: true };
  };

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  };

  const updatePassword = async (password: string) => {
    if (!password || password.length < 8) {
      return { success: false, error: 'Password must be at least 8 characters' };
    }
    if (!supabase) {
      return { success: false, error: 'Database connection is not configured' };
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, updatePassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};

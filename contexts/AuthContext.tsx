import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { User } from '@/types/database';
import { Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (userData: Omit<User, 'id' | 'created_at' | 'fingerprint_enrolled'> & { password: string }) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Admin emails - you can add more admin emails here
  const adminEmails = [
    'admin@kadunapolytechnic.edu.ng',
    'hostel.admin@kadpoly.edu.ng',
    // Add more admin emails as needed
  ];

  const isAdmin = user?.email ? adminEmails.includes(user.email.toLowerCase()) : false;

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      if (session?.user) {
        await fetchUserProfile(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string, retryCount = 0) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        // If user not found and we haven't retried much, wait and retry
        if (error.code === 'PGRST116' && retryCount < 3) {
          console.log(`User profile not found, retrying... (${retryCount + 1}/3)`);
          setTimeout(() => {
            fetchUserProfile(userId, retryCount + 1);
          }, 1000 * (retryCount + 1)); // Exponential backoff
          return;
        }
        throw error;
      }
      
      setUser(data);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      
      // If it's a new user and profile doesn't exist yet, that's okay
      if (error.code === 'PGRST116') {
        console.log('User profile not found - might be a new user');
      }
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) return { error: error.message };
      return {};
    } catch (error) {
      return { error: 'An unexpected error occurred' };
    }
  };

  const signUp = async (userData: Omit<User, 'id' | 'created_at' | 'fingerprint_enrolled'> & { password: string }) => {
    try {
      // First, sign up the user
      const { data, error } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
      });

      if (error) return { error: error.message };

      if (data.user) {
        // Insert user profile with retry logic
        const insertUserProfile = async (retryCount = 0) => {
          try {
            const { error: profileError } = await supabase
              .from('users')
              .insert({
                id: data.user!.id,
                full_name: userData.full_name,
                email: userData.email,
                level: userData.level,
                department: userData.department,
                fingerprint_enrolled: true, // Set to true since registration requires fingerprint
              });

            if (profileError) {
              if (retryCount < 3) {
                console.log(`Profile insert failed, retrying... (${retryCount + 1}/3)`);
                setTimeout(() => insertUserProfile(retryCount + 1), 1000);
                return;
              }
              throw profileError;
            }

            // Profile inserted successfully, now fetch it
            setTimeout(() => {
              fetchUserProfile(data.user!.id);
            }, 500);

          } catch (error) {
            console.error('Error creating user profile:', error);
            return { error: error.message };
          }
        };

        await insertUserProfile();
      }

      return {};
    } catch (error) {
      return { error: 'An unexpected error occurred' };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      signIn,
      signUp,
      signOut,
      isAdmin,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
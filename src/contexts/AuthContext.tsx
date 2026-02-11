import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const autoLogin = async () => {
    const email = import.meta.env.VITE_AUTO_LOGIN_EMAIL;
    const password = import.meta.env.VITE_AUTO_LOGIN_PASSWORD;

    if (!email || !password) {
      console.log('Auto-login: credentials non configurees dans .env');
      setLoading(false);
      return;
    }

    console.log('Auto-login en cours...');

    try {
      const { data: { session: existingSession } } = await supabase.auth.getSession();

      if (existingSession) {
        console.log('Session existante:', existingSession.user.email);
        setSession(existingSession);
        setUser(existingSession.user);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        console.log('Auto-login echoue:', error.message);
      } else if (data.session) {
        console.log('Auto-login OK:', data.user?.email);
        setSession(data.session);
        setUser(data.user);
      }
    } catch (err) {
      console.log('Auto-login erreur reseau, redirection login');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    autoLogin();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (newSession) {
        setSession(newSession);
        setUser(newSession.user);
      } else {
        setSession(null);
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error, data } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data.session) {
      setSession(data.session);
      setUser(data.user);
    }
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

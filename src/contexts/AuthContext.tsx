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

  useEffect(() => {
    // Récupérer session actuelle
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      console.log('🔐 Session récupérée:', session?.user?.email || 'Non connecté');
    });

    // Écouter changements auth
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      console.log('🔐 Auth state changed:', session?.user?.email || 'Déconnecté');
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    console.log('🔐 Tentative connexion:', email);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('❌ Erreur connexion:', error.message);
      throw error;
    }

    console.log('✅ Connexion réussie');
  };

  const signUp = async (email: string, password: string) => {
    console.log('🔐 Tentative inscription:', email);
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      console.error('❌ Erreur inscription:', error.message);
      throw error;
    }

    console.log('✅ Inscription réussie - Vérifiez votre email');
  };

  const signOut = async () => {
    console.log('🔐 Déconnexion...');
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('❌ Erreur déconnexion:', error.message);
      throw error;
    }

    console.log('✅ Déconnexion réussie');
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

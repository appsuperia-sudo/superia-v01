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

// Credentials Jo - Connexion automatique invisible
const JO_EMAIL = 'appsuperia@gmail.com';
const JO_PASSWORD = 'superia2025';

// Utilisateur local temporaire pendant connexion
const LOCAL_USER: User = {
  id: 'jo-local',
  email: JO_EMAIL,
  app_metadata: {},
  user_metadata: { name: 'Jo' },
  aud: 'authenticated',
  created_at: new Date().toISOString(),
} as User;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Démarrer avec utilisateur local pour accès immédiat
  const [user, setUser] = useState<User | null>(LOCAL_USER);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false); // PAS de loading bloquant

  // Connexion automatique silencieuse EN ARRIÈRE-PLAN
  const autoLogin = async () => {
    console.log('🔐 Connexion auto en arrière-plan...');

    try {
      // Vérifier session existante
      const { data: { session: existingSession } } = await supabase.auth.getSession();

      if (existingSession) {
        console.log('✅ Session existante:', existingSession.user.email);
        setSession(existingSession);
        setUser(existingSession.user);
        return;
      }

      // Tenter connexion
      const { data, error } = await supabase.auth.signInWithPassword({
        email: JO_EMAIL,
        password: JO_PASSWORD,
      });

      if (error) {
        if (error.message.includes('Invalid') || error.message.includes('credentials')) {
          console.log('📝 Création compte...');
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: JO_EMAIL,
            password: JO_PASSWORD,
          });

          if (!signUpError && signUpData.session) {
            console.log('✅ Compte créé !');
            setSession(signUpData.session);
            setUser(signUpData.user);
          }
        } else {
          console.log('⚠️ Connexion échouée, mode local:', error.message);
        }
      } else if (data.session) {
        console.log('✅ Connexion auto OK:', data.user?.email);
        setSession(data.session);
        setUser(data.user);
      }
    } catch (err) {
      console.log('⚠️ Erreur connexion auto, mode local');
    }
  };

  useEffect(() => {
    // Connexion auto en arrière-plan (ne bloque pas l'UI)
    autoLogin();

    // Écouter changements auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setSession(session);
        setUser(session.user);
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
    setUser(LOCAL_USER);
    setSession(null);
    setTimeout(autoLogin, 500);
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

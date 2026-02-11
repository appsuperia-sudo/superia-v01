import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  // ⚡ BYPASS JO: On ne bloque plus jamais l'accès
  // Le chargement est géré de manière fluide, mais on laisse passer
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-slate-400 font-medium">Initialisation...</p>
        </div>
      </div>
    );
  }

  // Si pas d'utilisateur, le AuthContext fournira quand même l'utilisateur local "Jo"
  // On ne redirige plus vers /login sauf si on veut vraiment se déconnecter
  return <>{children}</>;
}

import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-slate-400">Vérification authentification...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    console.log('🔒 Utilisateur non authentifié - Redirection vers /login');
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

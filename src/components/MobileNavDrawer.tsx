/**
 * 📱 MOBILE NAV DRAWER - Menu hamburger pour mobile
 *
 * Drawer latéral avec toutes les fonctions SUPERIA
 * Optimisé pour navigation tactile mobile
 */

import { Link, useLocation } from "react-router-dom";
import { Home, Users, FileText, MessageSquare, Package, Calendar, Settings, BarChart3, Globe, LogOut, Mic, Brain, X, FlaskConical, Bug } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface MobileNavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const navItems = [
  { icon: Home, label: "Accueil", path: "/", color: "text-blue-400", emoji: "🏠", description: "Tableau de bord" },
  { icon: Users, label: "Clients", path: "/clients", color: "text-green-400", emoji: "👥", description: "Gestion clients" },
  { icon: FileText, label: "Factures", path: "/factures", color: "text-yellow-400", emoji: "💰", description: "Facturation" },
  { icon: Package, label: "Stock", path: "/stock", color: "text-purple-400", emoji: "📦", description: "Pièces détachées" },
  { icon: Calendar, label: "Planning", path: "/planning", color: "text-pink-400", emoji: "📅", description: "Rendez-vous" },
  { icon: MessageSquare, label: "SMS", path: "/sms", color: "text-cyan-400", emoji: "💬", description: "Messagerie" },
  { icon: Mic, label: "Assistant Vocal", path: "/voice-assistant", color: "text-purple-400", emoji: "🎤", description: "Mains libres" },
  { icon: Brain, label: "ML Anti-Churn", path: "/churn-prevention", color: "text-pink-400", emoji: "🤖", description: "Prédictions IA" },
  { icon: Globe, label: "Annonces", path: "/annonces", color: "text-orange-400", emoji: "🌐", description: "Marketplace" },
  { icon: BarChart3, label: "Statistiques", path: "/statistiques", color: "text-indigo-400", emoji: "📊", description: "Analytics" },
  { icon: FlaskConical, label: "Test Services", path: "/test-services", color: "text-red-400", emoji: "🧪", description: "Test Services Externes" },
  { icon: Bug, label: "Test & Debug", path: "/test-debug", color: "text-orange-400", emoji: "🐛", description: "Zone de test développeur" },
  { icon: Settings, label: "Paramètres", path: "/settings", color: "text-gray-400", emoji: "⚙️", description: "Configuration" },
];

export function MobileNavDrawer({ open, onOpenChange }: MobileNavDrawerProps) {
  const location = useLocation();
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      onOpenChange(false);
    } catch (error) {
      console.error('Erreur déconnexion:', error);
    }
  };

  const handleNavClick = () => {
    // Fermer le drawer après navigation
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[85vw] sm:w-[350px] bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 border-slate-700 p-0 overflow-y-auto">
        <SheetHeader className="px-6 py-6 bg-gradient-to-r from-slate-800 to-slate-700 border-b border-slate-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                <span className="text-white font-bold text-xl">⚡</span>
              </div>
              <div>
                <SheetTitle className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  SUPERIA V1.1.21
                </SheetTitle>
                <SheetDescription className="text-xs text-slate-400">
                  🤖 AI-Powered • COM2000 Stellantis
                </SheetDescription>
              </div>
            </div>
            <Button
              onClick={() => onOpenChange(false)}
              variant="ghost"
              size="sm"
              className="text-slate-400 hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </SheetHeader>

        {/* User info */}
        <div className="px-6 py-4 bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">
                {user?.email?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1">
              <p className="text-xs text-slate-400">Connecté en tant que</p>
              <p className="text-sm text-slate-200 font-medium truncate">{user?.email}</p>
            </div>
          </div>
        </div>

        <Separator className="bg-slate-700" />

        {/* Navigation items */}
        <nav className="px-4 py-4">
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={handleNavClick}
                  className={cn(
                    "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
                    isActive
                      ? `${item.color} bg-slate-700/80 shadow-lg border border-slate-600`
                      : "text-slate-300 hover:text-slate-100 hover:bg-slate-700/40"
                  )}
                >
                  <div className={cn(
                    "flex items-center justify-center h-10 w-10 rounded-lg transition-all",
                    isActive
                      ? "bg-slate-800/80"
                      : "bg-slate-800/40"
                  )}>
                    <Icon className={cn("h-5 w-5", isActive ? item.color : "text-slate-400")} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "font-medium text-sm",
                        isActive ? item.color : ""
                      )}>
                        {item.description}
                      </span>
                      <span className="text-lg">{item.emoji}</span>
                    </div>
                  </div>
                  {isActive && (
                    <div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></div>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        <Separator className="bg-slate-700 my-4" />

        {/* Déconnexion */}
        <div className="px-4 pb-6">
          <Button
            onClick={handleSignOut}
            variant="outline"
            className="w-full border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-400"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Se déconnecter
          </Button>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-800/50 border-t border-slate-700">
          <p className="text-xs text-slate-500 text-center">
            SUPERIA V1.1.21 • COM2000 Stellantis
          </p>
          <p className="text-xs text-slate-600 text-center mt-1">
            🤖 AI-Powered • React + Supabase
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

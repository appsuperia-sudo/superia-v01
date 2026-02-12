import { Outlet, useLocation, Link } from "react-router-dom";
import { Home, Users, FileText, MessageSquare, Package, Calendar, Settings, BarChart3, Globe, LogOut, Search, Mic, Brain, Menu, Wrench, Ban, Zap, Database } from "lucide-react";
import { cn } from "@/lib/utils";
import { memo, useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { GlobalSearch } from "@/components/GlobalSearch";
import { MobileNavDrawer } from "@/components/MobileNavDrawer";

const navItems = [
  { icon: Home, label: "🏠 Accueil", path: "/", color: "text-blue-400" },
  { icon: BarChart3, label: "📊 Tableau de Bord", path: "/analytics-dashboard", color: "text-indigo-400" }, // New item
  { icon: BarChart3, label: "📊 Appels/SMS", path: "/call-sms-dashboard", color: "text-teal-400" },
  { icon: Users, label: "👥 Clients", path: "/clients", color: "text-green-400" },
  { icon: Ban, label: "🚫 Numéros bloqués", path: "/blocked-numbers", color: "text-red-400" },
  { icon: Wrench, label: "🔧 Réparations", path: "/reparations", color: "text-orange-400" },
  { icon: FileText, label: "💰 Factures", path: "/factures", color: "text-yellow-400" },
  { icon: Package, label: "📦 Stock", path: "/stock", color: "text-purple-400" },
  { icon: Wrench, label: "📂 Catalogue COM", path: "/catalog", color: "text-indigo-300" },
  { icon: Calendar, label: "📅 Planning", path: "/planning", color: "text-pink-400" },
  { icon: MessageSquare, label: "💬 SMS", path: "/sms", color: "text-cyan-400" },
  { icon: Mic, label: "🎤 Vocal", path: "/voice-assistant", color: "text-purple-400" },
  { icon: Brain, label: "🤖 ML Churn", path: "/churn-prevention", color: "text-pink-400" },
  { icon: Globe, label: "🌐 Annonces", path: "/annonces", color: "text-orange-400" },
  { icon: BarChart3, label: "📊 Stats", path: "/statistiques", color: "text-indigo-400" },
  { icon: Zap, label: "⚡ Tests Auto", path: "/auto-test", color: "text-yellow-300" },
  { icon: Database, label: "💾 Backups", path: "/backups", color: "text-blue-300" },
  { icon: Settings, label: "⚙️ Config", path: "/settings", color: "text-gray-400" },
];

const Layout = memo(() => {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        console.log('⌨️ Raccourci recherche activé');
        setSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Erreur déconnexion:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col pt-safe">
      {/* Header SUPERIA */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-700 border-b border-slate-600 shadow-xl sticky top-0 z-40 pt-safe">
        <div className="px-3 md:px-4 py-3 md:py-4">
          <div className="flex items-center justify-between gap-2">
            {/* Left: Hamburger menu (mobile) + Logo */}
            <div className="flex items-center gap-2 md:gap-3">
              {/* Hamburger button - visible uniquement sur mobile */}
              <Button
                onClick={() => setMobileMenuOpen(true)}
                variant="ghost"
                size="sm"
                className="md:hidden text-slate-300 hover:text-white hover:bg-slate-600 p-2"
                aria-label="Menu"
              >
                <Menu className="h-6 w-6" />
              </Button>

              <div className="h-9 w-9 md:h-10 md:w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-base md:text-lg">⚡</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg md:text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  SUPERIA V1.1.212
                </h1>
                <p className="text-xs text-slate-400">
                  🤖 AI-Powered
                </p>
              </div>
            </div>

            {/* Right: Search & User actions */}
            <div className="flex items-center gap-1 md:gap-2">
              <Button
                onClick={() => setSearchOpen(true)}
                variant="outline"
                size="sm"
                className="border-slate-600 text-slate-300 hover:bg-slate-600 gap-1 md:gap-2 px-2 md:px-3"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline text-xs">Recherche</span>
                <kbd className="hidden lg:inline-flex h-5 select-none items-center gap-1 rounded border border-slate-500 bg-slate-700 px-1.5 font-mono text-[10px] font-medium text-slate-400">
                  <span className="text-xs">⌘</span>K
                </kbd>
              </Button>
              <div className="hidden md:block text-right mr-2">
                <p className="text-xs text-slate-400">Connecté</p>
                <p className="text-sm text-slate-300 truncate max-w-[150px]">{user?.email}</p>
              </div>
              <Button
                onClick={handleSignOut}
                variant="ghost"
                size="sm"
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2"
                title="Déconnexion"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-4 md:pb-24 bg-slate-800/30">
        <Outlet />
      </main>

      {/* Bottom navigation - hidden sur mobile, visible sur desktop */}
      <nav className="hidden md:flex fixed bottom-0 left-0 right-0 bg-gradient-to-r from-slate-800 to-slate-700 border-t border-slate-600 backdrop-blur-lg shadow-2xl z-30">
        <div className="flex justify-around items-center py-2 px-2 w-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center py-2 px-2 rounded-xl transition-all duration-300 min-w-0 flex-1",
                  isActive
                    ? `${item.color} bg-slate-700/60 shadow-lg scale-105 border border-slate-500`
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/40"
                )}
              >
                <Icon size={18} className={isActive ? item.color : ""} />
                <span className={cn(
                  "text-xs mt-1 font-medium truncate max-w-full",
                  isActive ? item.color : ""
                )}>
                  {item.label}
                </span>
                {isActive && (
                  <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-blue-400 rounded-full"></div>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <MobileNavDrawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />

      {/* Global search modal */}
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
});

Layout.displayName = "Layout";

export { Layout };
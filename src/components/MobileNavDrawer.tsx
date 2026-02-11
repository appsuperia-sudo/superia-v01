/**
 * 📱 MOBILE NAV DRAWER - Menu hamburger pour mobile
 *
 * Drawer latéral avec toutes les fonctions SUPERIA
 * Optimisé pour navigation tactile mobile
 */

import { Link, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface MobileNavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const navItems = [
  { label: "Accueil", path: "/", emoji: "🏠", description: "Tableau de bord" },
  { label: "Clients", path: "/clients", emoji: "👥", description: "Gestion clients" },
  { label: "Factures", path: "/factures", emoji: "💰", description: "Facturation" },
  { label: "Stock", path: "/stock", emoji: "📦", description: "Gestion stock" },
  { label: "Catalogue COM", path: "/catalog", emoji: "📂", description: "Catalogue Technique COM" },
  { label: "Planning", path: "/planning", emoji: "📅", description: "Rendez-vous" },
  { label: "SMS", path: "/sms", emoji: "💬", description: "Messagerie" },
  { label: "Assistant Vocal", path: "/voice-assistant", emoji: "🎤", description: "Mains libres" },
  { label: "ML Anti-Churn", path: "/churn-prevention", emoji: "🤖", description: "Prédictions IA" },
  { label: "Annonces", path: "/annonces", emoji: "🌐", description: "Marketplace" },
  { label: "Statistiques", path: "/statistiques", emoji: "📊", description: "Analytics" },
  { label: "Tests & Debug", path: "/unified-test-page", emoji: "🧪", description: "Tests Services & Debug" },
  { label: "Paramètres", path: "/settings", emoji: "⚙️", description: "Configuration" },
];

export function MobileNavDrawer({ open, onOpenChange }: MobileNavDrawerProps) {
  const location = useLocation();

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
              <SheetTitle className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                SUPERIA
              </SheetTitle>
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

        <Separator className="bg-slate-700" />

        {/* Navigation items */}
        <nav className="px-4 py-4">
          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={handleNavClick}
                  className={cn(
                    "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200",
                    isActive
                      ? "bg-slate-700/80 shadow-lg border border-slate-600"
                      : "hover:bg-slate-700/40"
                  )}
                >
                  <div className="flex items-center justify-center h-12 w-12">
                    <span className="text-3xl">{item.emoji}</span>
                  </div>
                  <div className="flex-1">
                    <span className={cn(
                      "font-medium text-sm",
                      isActive ? "text-white" : "text-slate-300"
                    )}>
                      {item.description}
                    </span>
                  </div>
                  {isActive && (
                    <div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></div>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

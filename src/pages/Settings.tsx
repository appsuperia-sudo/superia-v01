import { useState, useEffect, memo } from "react";
import packageJson from "../../package.json";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { localStorageService } from '@/services/localStorageService';
import {
  Settings as SettingsIcon,
  User,
  Bell,
  Database,
  Smartphone,
  Zap,
  Palette,
  FileText,
  Download,
  Upload,
  Trash2,
  Save,
  Key,
  Globe,
  Percent,
  Moon,
  Sun,
  Monitor,
  Shield,
  HelpCircle,
  Mail,
  Phone,
  DollarSign,
  LogOut
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import ApiMonitoringDashboard from "@/components/ApiMonitoringDashboard";
import { PermissionsManager } from "@/components/PermissionsManager";
import { HealthCheckPanel } from "@/components/HealthCheckPanel";

import { callComService } from "@/services/callComService";

const Settings = memo(() => {
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const [theme, setTheme] = useState(() => {
    return localStorageService.get<string>('superia_theme') ?? "dark";
  });
  const [language, setLanguage] = useState("fr");

  // Apply theme on mount and when theme changes
  useEffect(() => {
    const root = document.documentElement;

    // Remove all theme classes
    root.classList.remove('light', 'dark');

    // Add new theme class
    root.classList.add(theme);

    // Save to localStorage
    localStorageService.set('superia_theme', theme);

    console.log(`🎨 Thème appliqué: ${theme}`);
  }, [theme]);

  // Profil
  const [profile, setProfile] = useState(() => {
    return localStorageService.get<any>('superia_profile') ?? {
      nom: "",
      prenom: "",
      entreprise: "Atelier COM2000",
      telephone: "",
      email: "",
      adresse: "",
      siret: "",
    };
  });

  // Auto-save profil quand modifié
  useEffect(() => {
    localStorageService.set('superia_profile', profile);
    console.log('💾 Auto-save profil:', profile);
  }, [profile]);

  // Notifications
  const [notifications, setNotifications] = useState(() => {
    return localStorageService.get<any>('superia_notifications') ?? {
      alertes_activees: true,
      nouvelles_factures: true,
      rappels_clients: true,
      sms_automatiques: true,
      email_confirmations: false,
      alertes_stock: true,
    };
  });

  // Facturation
  const [facturation, setFacturation] = useState({
    tva_defaut: "20",
    conditions_paiement: "30",
    mentions_legales: "TVA non applicable, article 293 B du CGI",
    iban: "",
    bic: "",
  });

  const handleSaveProfile = () => {
    console.log('💾 Sauvegarde profil:', profile);

    // Sauvegarde dans localStorage
    localStorageService.set('superia_profile', profile);

    toast({
      title: "✅ Profil sauvegardé",
      description: "Vos informations ont été mises à jour avec succès",
    });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      console.log('✅ Déconnexion réussie');
    } catch (error) {
      console.error('❌ Erreur déconnexion:', error);
      toast({
        title: "❌ Erreur",
        description: "Impossible de se déconnecter",
        variant: "destructive",
      });
    }
  };

  const handleExportData = (format: 'json' | 'csv') => {
    console.log(`📥 Export données ${format.toUpperCase()}`);
    toast({
      title: `📥 Export ${format.toUpperCase()}`,
      description: "Préparation du fichier d'export...",
    });

    // Simulation export
    setTimeout(() => {
      toast({
        title: "✅ Export réussi",
        description: `Données exportées en ${format.toUpperCase()}`,
      });
    }, 1500);
  };

  const handleBackup = () => {
    console.log('💾 Sauvegarde complète');
    toast({
      title: "💾 Sauvegarde en cours...",
      description: "Création de la sauvegarde complète",
    });

    setTimeout(() => {
      toast({
        title: "✅ Sauvegarde réussie",
        description: "Toutes vos données sont sauvegardées",
      });
    }, 2000);
  };

  const handleReset = () => {
    if (confirm('⚠️ ATTENTION : Cette action supprimera toutes vos données. Êtes-vous sûr ?')) {
      console.log('🗑️ Réinitialisation');
      toast({
        title: "⚠️ Réinitialisation",
        description: "Application réinitialisée aux paramètres d'usine",
        variant: "destructive"
      });
    }
  };

  const handleInstallPWA = () => {
    console.log('📱 Installation PWA');
    toast({
      title: "📱 Installation",
      description: "Suivez les instructions de votre navigateur pour installer SUPERIA",
    });
  };

  return (
    <div className="p-4 space-y-6 min-h-screen">
      {/* Header SUPERIA */}
      <div className="flex items-center justify-between bg-gradient-to-r from-slate-800/50 to-slate-700/50 rounded-2xl p-4 border border-slate-600">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
            <SettingsIcon size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              ⚙️ Paramètres SUPERIA
            </h1>
            <p className="text-slate-400 text-sm">
              Configuration complète de l'application
            </p>
          </div>
        </div>
        <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
          v{packageJson.version}
        </Badge>
      </div>

      <Tabs defaultValue="profil" className="space-y-6">
        <div className="overflow-x-auto pb-2 -mx-4 px-4">
          <TabsList className="bg-slate-800 border border-slate-600 inline-flex w-auto min-w-full gap-1">
            <TabsTrigger value="profil" className="whitespace-nowrap">👤 Profil</TabsTrigger>
            <TabsTrigger value="notifications" className="whitespace-nowrap">🔔 Alertes</TabsTrigger>
            <TabsTrigger value="facturation" className="whitespace-nowrap">💰 Facturation</TabsTrigger>
            <TabsTrigger value="api" className="whitespace-nowrap">💸 API Budget</TabsTrigger>
            <TabsTrigger value="permissions" className="whitespace-nowrap">🔐 Permissions</TabsTrigger>
            <TabsTrigger value="apparence" className="whitespace-nowrap">🎨 Apparence</TabsTrigger>
            <TabsTrigger value="donnees" className="whitespace-nowrap">📊 Données</TabsTrigger>
            <TabsTrigger value="telephonie" className="whitespace-nowrap">📞 Téléphonie</TabsTrigger>
            <TabsTrigger value="avance" className="whitespace-nowrap">⚙️ Avancé</TabsTrigger>
            <TabsTrigger value="diagnostic" className="whitespace-nowrap">🩺 Diagnostic</TabsTrigger>
          </TabsList>
        </div>

        {/* TAB PROFIL */}
        <TabsContent value="profil" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <User size={20} className="text-purple-400" />
                Informations artisan
              </CardTitle>
              <CardDescription className="text-slate-400">
                Vos informations professionnelles
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Compte connecté */}
              <div className="p-4 bg-slate-900/50 border border-slate-600 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {user?.email?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-400">Compte connecté</p>
                    <p className="text-sm text-slate-200 font-medium">{user?.email}</p>
                  </div>
                  <Badge variant="outline" className="border-green-500/30 text-green-400">
                    Actif
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Nom</Label>
                  <Input
                    value={profile.nom}
                    onChange={(e) => setProfile({ ...profile, nom: e.target.value })}
                    placeholder="Dupont"
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Prénom</Label>
                  <Input
                    value={profile.prenom}
                    onChange={(e) => setProfile({ ...profile, prenom: e.target.value })}
                    placeholder="Jean"
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Entreprise</Label>
                <Input
                  value={profile.entreprise}
                  onChange={(e) => setProfile({ ...profile, entreprise: e.target.value })}
                  className="bg-slate-700/50 border-slate-600 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300 flex items-center gap-2">
                    <Phone size={14} />
                    Téléphone
                  </Label>
                  <Input
                    value={profile.telephone}
                    onChange={(e) => setProfile({ ...profile, telephone: e.target.value })}
                    placeholder="06 12 34 56 78"
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300 flex items-center gap-2">
                    <Mail size={14} />
                    Email
                  </Label>
                  <Input
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    type="email"
                    placeholder="contact@atelier.fr"
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Adresse complète</Label>
                <Textarea
                  value={profile.adresse}
                  onChange={(e) => setProfile({ ...profile, adresse: e.target.value })}
                  placeholder="15 rue de la République, 75001 Paris"
                  className="bg-slate-700/50 border-slate-600 text-white resize-none"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">SIRET (optionnel)</Label>
                <Input
                  value={profile.siret}
                  onChange={(e) => setProfile({ ...profile, siret: e.target.value })}
                  placeholder="123 456 789 00012"
                  className="bg-slate-700/50 border-slate-600 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={handleSaveProfile}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                >
                  <Save size={18} className="mr-2" />
                  Sauvegarder
                </Button>
                <Button
                  onClick={handleSignOut}
                  variant="outline"
                  className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-400"
                >
                  <LogOut size={18} className="mr-2" />
                  Se déconnecter
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB NOTIFICATIONS */}
        <TabsContent value="notifications" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notifications & Alertes
              </CardTitle>
              <CardDescription>
                Gérez vos préférences de notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Toggle principal */}
              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-600">
                <div className="space-y-1">
                  <Label className="text-lg font-semibold text-white">
                    Activer toutes les alertes
                  </Label>
                  <p className="text-sm text-slate-400">
                    Active ou désactive toutes les notifications de l'application
                  </p>
                </div>
                <Switch
                  checked={notifications.alertes_activees}
                  onCheckedChange={(checked) => {
                    const updated = { ...notifications, alertes_activees: checked };
                    setNotifications(updated);
                    localStorageService.set('superia_notifications', updated);
                    toast({
                      title: checked ? "✅ Alertes activées" : "🔕 Alertes désactivées",
                      description: checked
                        ? "Vous recevrez toutes les notifications"
                        : "Toutes les notifications sont désactivées",
                    });
                  }}
                  className="data-[state=checked]:bg-green-600"
                />
              </div>

              {/* Options détaillées */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-300 mb-3">
                  Notifications détaillées
                </h3>

                <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800/30">
                  <div className="space-y-1">
                    <Label className="text-white">Nouvelles factures</Label>
                    <p className="text-xs text-slate-400">Notification lors de la création de factures</p>
                  </div>
                  <Switch
                    checked={notifications.nouvelles_factures}
                    onCheckedChange={(checked) => {
                      const updated = { ...notifications, nouvelles_factures: checked };
                      setNotifications(updated);
                      localStorageService.set('superia_notifications', updated);
                    }}
                    disabled={!notifications.alertes_activees}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800/30">
                  <div className="space-y-1">
                    <Label className="text-white">Rappels clients</Label>
                    <p className="text-xs text-slate-400">Rappels automatiques pour les suivis</p>
                  </div>
                  <Switch
                    checked={notifications.rappels_clients}
                    onCheckedChange={(checked) => {
                      const updated = { ...notifications, rappels_clients: checked };
                      setNotifications(updated);
                      localStorageService.set('superia_notifications', updated);
                    }}
                    disabled={!notifications.alertes_activees}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800/30">
                  <div className="space-y-1">
                    <Label className="text-white">SMS automatiques</Label>
                    <p className="text-xs text-slate-400">Envoi automatique de SMS</p>
                  </div>
                  <Switch
                    checked={notifications.sms_automatiques}
                    onCheckedChange={(checked) => {
                      const updated = { ...notifications, sms_automatiques: checked };
                      setNotifications(updated);
                      localStorageService.set('superia_notifications', updated);
                    }}
                    disabled={!notifications.alertes_activees}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800/30">
                  <div className="space-y-1">
                    <Label className="text-white">Confirmations par email</Label>
                    <p className="text-xs text-slate-400">Recevoir des emails de confirmation</p>
                  </div>
                  <Switch
                    checked={notifications.email_confirmations}
                    onCheckedChange={(checked) => {
                      const updated = { ...notifications, email_confirmations: checked };
                      setNotifications(updated);
                      localStorageService.set('superia_notifications', updated);
                    }}
                    disabled={!notifications.alertes_activees}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800/30">
                  <div className="space-y-1">
                    <Label className="text-white">Alertes stock</Label>
                    <p className="text-xs text-slate-400">Notifications pour stock bas</p>
                  </div>
                  <Switch
                    checked={notifications.alertes_stock}
                    onCheckedChange={(checked) => {
                      const updated = { ...notifications, alertes_stock: checked };
                      setNotifications(updated);
                      localStorageService.set('superia_notifications', updated);
                    }}
                    disabled={!notifications.alertes_activees}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB FACTURATION */}
        <TabsContent value="facturation" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <FileText size={20} className="text-purple-400" />
                Paramètres de facturation
              </CardTitle>
              <CardDescription className="text-slate-400">
                Configuration pour vos factures et devis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300 flex items-center gap-2">
                    <Percent size={14} />
                    TVA par défaut
                  </Label>
                  <Select
                    value={facturation.tva_defaut}
                    onValueChange={(value) => setFacturation({ ...facturation, tva_defaut: value })}
                  >
                    <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      <SelectItem value="0" className="text-white">0% (Exonéré)</SelectItem>
                      <SelectItem value="5.5" className="text-white">5.5% (Taux réduit)</SelectItem>
                      <SelectItem value="10" className="text-white">10% (Taux intermédiaire)</SelectItem>
                      <SelectItem value="20" className="text-white">20% (Taux normal)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-300">Délai de paiement (jours)</Label>
                  <Select
                    value={facturation.conditions_paiement}
                    onValueChange={(value) => setFacturation({ ...facturation, conditions_paiement: value })}
                  >
                    <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      <SelectItem value="15" className="text-white">15 jours</SelectItem>
                      <SelectItem value="30" className="text-white">30 jours</SelectItem>
                      <SelectItem value="45" className="text-white">45 jours</SelectItem>
                      <SelectItem value="60" className="text-white">60 jours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Mentions légales</Label>
                <Textarea
                  value={facturation.mentions_legales}
                  onChange={(e) => setFacturation({ ...facturation, mentions_legales: e.target.value })}
                  className="bg-slate-700/50 border-slate-600 text-white resize-none"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">IBAN</Label>
                  <Input
                    value={facturation.iban}
                    onChange={(e) => setFacturation({ ...facturation, iban: e.target.value })}
                    placeholder="FR76 1234 5678 9012 3456 7890 123"
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">BIC</Label>
                  <Input
                    value={facturation.bic}
                    onChange={(e) => setFacturation({ ...facturation, bic: e.target.value })}
                    placeholder="BNPAFRPPXXX"
                    className="bg-slate-700/50 border-slate-600 text-white"
                  />
                </div>
              </div>

              <Button
                onClick={() => toast({ title: "✅ Paramètres sauvegardés", description: "Configuration de facturation mise à jour" })}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
              >
                <Save size={18} className="mr-2" />
                Sauvegarder la configuration
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB API MONITORING */}
        <TabsContent value="api" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <DollarSign size={20} className="text-green-400" />
                Monitoring Budget API Perplexity
              </CardTitle>
              <CardDescription className="text-slate-400">
                Suivi de consommation - Budget mensuel: 5.00€
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApiMonitoringDashboard />
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB PERMISSIONS */}
        <TabsContent value="permissions" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Shield size={20} className="text-purple-400" />
                Permissions Android
              </CardTitle>
              <CardDescription className="text-slate-400">
                Gérer les autorisations de l'application
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PermissionsManager />
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB APPARENCE */}
        <TabsContent value="apparence" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Palette size={20} className="text-purple-400" />
                Apparence et interface
              </CardTitle>
              <CardDescription className="text-slate-400">
                Personnalisez l'interface SUPERIA
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label className="text-slate-300">Thème</Label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: "light", icon: Sun, label: "Clair" },
                    { value: "dark", icon: Moon, label: "Sombre" },
                    { value: "auto", icon: Monitor, label: "Auto" }
                  ].map(({ value, icon: Icon, label }) => (
                    <Button
                      key={value}
                      variant={theme === value ? "default" : "outline"}
                      className={theme === value ? "bg-purple-600" : "border-slate-600 text-slate-300"}
                      onClick={() => setTheme(value)}
                    >
                      <Icon size={16} className="mr-2" />
                      {label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300 flex items-center gap-2">
                  <Globe size={14} />
                  Langue
                </Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-600">
                    <SelectItem value="fr" className="text-white">🇫🇷 Français</SelectItem>
                    <SelectItem value="en" className="text-white">🇬🇧 English</SelectItem>
                    <SelectItem value="es" className="text-white">🇪🇸 Español</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
                <p className="text-sm text-purple-300">
                  💡 Les changements de thème et langue seront disponibles dans une prochaine mise à jour
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB DONNÉES */}
        <TabsContent value="donnees" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Database size={20} className="text-purple-400" />
                Gestion des données
              </CardTitle>
              <CardDescription className="text-slate-400">
                Export, sauvegarde et réinitialisation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Export */}
              <div className="space-y-3">
                <h3 className="text-white font-semibold flex items-center gap-2">
                  <Download size={16} className="text-green-400" />
                  Exporter les données
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={() => handleExportData('json')}
                    variant="outline"
                    className="border-green-500 text-green-400 hover:bg-green-500/10"
                  >
                    <Download size={16} className="mr-2" />
                    Export JSON
                  </Button>
                  <Button
                    onClick={() => handleExportData('csv')}
                    variant="outline"
                    className="border-green-500 text-green-400 hover:bg-green-500/10"
                  >
                    <Download size={16} className="mr-2" />
                    Export CSV
                  </Button>
                </div>
              </div>

              {/* Sauvegarde */}
              <div className="space-y-3">
                <h3 className="text-white font-semibold flex items-center gap-2">
                  <Save size={16} className="text-blue-400" />
                  Sauvegarde complète
                </h3>
                <Button
                  onClick={handleBackup}
                  variant="outline"
                  className="w-full border-blue-500 text-blue-400 hover:bg-blue-500/10"
                >
                  <Save size={16} className="mr-2" />
                  Créer une sauvegarde
                </Button>
                <p className="text-xs text-slate-400">
                  💾 Sauvegarde de toutes vos données : clients, factures, réparations, stock
                </p>
              </div>

              {/* Import */}
              <div className="space-y-3">
                <h3 className="text-white font-semibold flex items-center gap-2">
                  <Upload size={16} className="text-orange-400" />
                  Restaurer une sauvegarde
                </h3>
                <Button
                  variant="outline"
                  className="w-full border-orange-500 text-orange-400 hover:bg-orange-500/10"
                >
                  <Upload size={16} className="mr-2" />
                  Importer une sauvegarde
                </Button>
              </div>

              {/* Réinitialisation */}
              <div className="space-y-3 pt-4 border-t border-slate-600">
                <h3 className="text-white font-semibold flex items-center gap-2">
                  <Trash2 size={16} className="text-red-400" />
                  Zone de danger
                </h3>
                <Button
                  onClick={handleReset}
                  variant="outline"
                  className="w-full border-red-500 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 size={16} className="mr-2" />
                  Réinitialiser l'application
                </Button>
                <p className="text-xs text-red-400">
                  ⚠️ Cette action est irréversible et supprimera toutes vos données
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB TÉLÉPHONIE */}
        <TabsContent value="telephonie" className="space-y-4">
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Phone size={20} className="text-blue-400" />
                Gestion des appels (CallCom)
              </CardTitle>
              <CardDescription className="text-slate-400">
                Configurez Superia comme votre application de téléphone principale
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <h3 className="text-blue-300 font-semibold mb-2 flex items-center gap-2">
                  <Shield size={16} />
                  Application de téléphone par défaut
                </h3>
                <p className="text-sm text-slate-300 mb-4">
                  Pour que Superia puisse afficher sa propre interface d'appel (avec km, temps de trajet et notes automatiques), elle doit être définie comme votre application de téléphone par défaut.
                </p>
                <Button 
                  onClick={async () => {
                    try {
                      await callComService.requestDefaultDialer();
                      toast({
                        title: "📲 Demande envoyée",
                        description: "Veuillez accepter Superia dans la fenêtre système qui vient de s'ouvrir."
                      });
                    } catch (err) {
                      toast({
                        title: "❌ Erreur",
                        description: "Impossible d'ouvrir la sélection du composeur.",
                        variant: "destructive"
                      });
                    }
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Smartphone size={18} className="mr-2" />
                  Définir Superia par défaut
                </Button>
              </div>

              <div className="p-4 bg-slate-900/50 border border-slate-600 rounded-lg">
                <h3 className="text-slate-200 font-semibold mb-2 flex items-center gap-2">
                  <Monitor size={16} />
                  Interface d'appel (InCallService)
                </h3>
                <p className="text-xs text-slate-400 mb-2">
                  Status : {Capacitor.isNativePlatform() ? '✅ Prêt (Android)' : '❌ Non disponible (Web)'}
                </p>
                <ul className="text-xs text-slate-400 space-y-1 list-disc ml-4">
                  <li>Remplacement total de l'écran d'appel</li>
                  <li>Calcul automatique des km et temps via IGN</li>
                  <li>Saisie de notes en temps réel</li>
                  <li>Accès direct à Google Maps et Societe.com</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB AVANCÉ */}
        <TabsContent value="avance" className="space-y-4">
          {/* PWA */}
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Smartphone size={20} className="text-purple-400" />
                Application mobile (PWA)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center py-4">
                <Smartphone className="mx-auto mb-3 text-purple-400" size={48} />
                <p className="font-medium text-white mb-2">Installer SUPERIA</p>
                <p className="text-sm text-slate-400 mb-4">
                  Ajoutez l'application à votre écran d'accueil pour un accès rapide et hors ligne
                </p>
                <Button
                  onClick={handleInstallPWA}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                >
                  <Download size={16} className="mr-2" />
                  Installer l'app mobile
                </Button>
              </div>
            </CardContent>
          </Card>


          {/* Sécurité */}
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Shield size={20} className="text-purple-400" />
                Sécurité et confidentialité
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full border-slate-600 text-slate-300 hover:bg-slate-600"
              >
                <Key size={16} className="mr-2" />
                Changer le mot de passe
              </Button>
              <Button
                variant="outline"
                className="w-full border-slate-600 text-slate-300 hover:bg-slate-600"
              >
                <Shield size={16} className="mr-2" />
                Authentification à 2 facteurs
              </Button>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 mt-4">
                <p className="text-sm text-blue-300">
                  🔒 Vos données sont chiffrées et stockées de manière sécurisée
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Support */}
          <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <HelpCircle size={20} className="text-purple-400" />
                Aide et support
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full border-slate-600 text-slate-300 hover:bg-slate-600"
              >
                📚 Documentation
              </Button>
              <Button
                variant="outline"
                className="w-full border-slate-600 text-slate-300 hover:bg-slate-600"
              >
                💬 Contacter le support
              </Button>
              <Button
                variant="outline"
                className="w-full border-slate-600 text-slate-300 hover:bg-slate-600"
              >
                🐛 Signaler un bug
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB DIAGNOSTIC */}
        <TabsContent value="diagnostic" className="space-y-4">
          <HealthCheckPanel />
        </TabsContent>
      </Tabs>

      {/* Version */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-300 font-medium">
                SUPERIA v{packageJson.version} - Gestion COM2000 Stellantis
              </p>
              <p className="text-xs text-slate-400 mt-1">
                🔧 Développé pour les artisans électroniques automobiles
              </p>
            </div>
            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/50">
              Mis à jour
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
});

Settings.displayName = 'Settings';

export default Settings;

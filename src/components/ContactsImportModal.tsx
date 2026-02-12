/**
 * 📱 CONTACTS IMPORT MODAL V2 - GOOGLE OAUTH
 *
 * Nouvelle version avec API Google Contacts officielle
 * - Authentification OAuth2 Google native
 * - Sélection de compte Google UI native
 * - Accès API Google People REST
 * - Pas de dépendance contacts Android locaux
 *
 * @see .ai-collab/docs/GOOGLE_CONTACTS_API_SPEC.md
 */

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Smartphone,
  Search,
  CheckCircle,
  Circle,
  AlertTriangle,
  Loader2,
  User,
  Phone,
  Mail,
  X,
  LogIn,
  LogOut,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useGoogleContacts, ContactInfo as GoogleContactInfo } from "@/services/googleContactsService";
import { clientService } from "@/services/clientService";

interface ContactsImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

interface ContactWithStatus extends GoogleContactInfo {
  selected: boolean;
  isDuplicate: boolean;
  existingClientId?: string;
}

export function ContactsImportModal({ open, onOpenChange, onImportComplete }: ContactsImportModalProps) {
  const { toast } = useToast();
  const { auth, isLoading: authLoading, authenticate, signOut, getContacts, isAvailable } = useGoogleContacts();

  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [contacts, setContacts] = useState<ContactWithStatus[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [importProgress, setImportProgress] = useState(0);
  const [selectAll, setSelectAll] = useState(false);

  // Check if plugin available (native only)
  useEffect(() => {
    if (open && !isAvailable) {
      toast({
        title: "❌ Fonctionnalité non disponible",
        description: "L'authentification Google est disponible uniquement sur mobile Android.",
        variant: "destructive",
        duration: 5000
      });
      onOpenChange(false);
    }
  }, [open, isAvailable]);

  // Load contacts when authenticated
  useEffect(() => {
    if (open && auth && !loading && contacts.length === 0) {
      loadContacts();
    }

    // Reset state when modal closes
    if (!open) {
      setContacts([]);
      setSearchTerm("");
      setImportProgress(0);
      setSelectAll(false);
    }
  }, [open, auth]);

  /**
   * Authentifier avec Google
   */
  const handleAuthenticate = async () => {
    try {
      console.log('🔐 Début authentification Google...');

      await authenticate();

      console.log('✅ Authentification réussie');

      toast({
        title: "✅ Connecté !",
        description: `Connecté en tant que ${auth?.email || 'utilisateur'}`,
        duration: 3000
      });

      // Automatically load contacts after auth
      loadContacts();
    } catch (error: unknown) {
      console.error('❌ Erreur authentification:', error);

      toast({
        title: "❌ Erreur authentification",
        description: error instanceof Error ? error.message : "Impossible de se connecter à Google",
        variant: "destructive",
        duration: 5000
      });
    }
  };

  /**
   * Déconnexion Google
   */
  const handleSignOut = async () => {
    try {
      console.log('🚪 Déconnexion Google...');

      await signOut();

      setContacts([]);
      setSelectAll(false);

      toast({
        title: "✅ Déconnecté",
        description: "Vous êtes déconnecté de Google",
        duration: 2000
      });
    } catch (error: unknown) {
      console.error('❌ Erreur déconnexion:', error);

      toast({
        title: "❌ Erreur",
        description: error instanceof Error ? error.message : "Erreur lors de la déconnexion",
        variant: "destructive"
      });
    }
  };

  /**
   * Load contacts from Google API
   */
  const loadContacts = async () => {
    if (!auth) {
      console.warn('[ContactsImport] Pas d\'authentification, skip load contacts');
      return;
    }

    setLoading(true);
    try {
      console.log('📱 Chargement contacts Google...');

      // Get Google contacts via API
      const googleContacts = await getContacts(1000);
      console.log(`📱 ${googleContacts.length} contacts récupérés de Google`);

      // Get existing clients from Supabase
      const existingClients = await clientService.getAll(1, 5000);
      console.log(`💾 ${existingClients.length} clients existants en BDD`);

      // Map contacts and detect duplicates
      const contactsWithStatus: ContactWithStatus[] = googleContacts.map(contact => {
        const phone = contact.phoneNumbers[0].replace(/\s/g, '');

        // Check if phone exists in Supabase
        const existingClient = existingClients.find(client =>
          client.telephone.replace(/\s/g, '') === phone
        );

        return {
          ...contact,
          selected: !existingClient, // Auto-select only new contacts
          isDuplicate: !!existingClient,
          existingClientId: existingClient?.id
        };
      });

      console.log(`✅ ${contactsWithStatus.filter(c => !c.isDuplicate).length} nouveaux contacts`);
      console.log(`⚠️ ${contactsWithStatus.filter(c => c.isDuplicate).length} doublons détectés`);

      setContacts(contactsWithStatus);

      toast({
        title: "✅ Contacts chargés",
        description: `${contactsWithStatus.length} contacts trouvés • ${contactsWithStatus.filter(c => !c.isDuplicate).length} nouveaux`,
      });
    } catch (error: unknown) {
      console.error('❌ Erreur chargement contacts:', error);

      const errorMessage = error instanceof Error ? error.message : "Impossible de charger les contacts";

      toast({
        title: "❌ Erreur",
        description: errorMessage,
        variant: "destructive"
      });

      // If token expired, reset auth
      if (errorMessage.includes('Token expiré') || errorMessage.includes('401')) {
        await signOut();
      }
    } finally {
      setLoading(false);
    }
  };

  // Filter contacts by search term
  const filteredContacts = useMemo(() => {
    if (!searchTerm) return contacts;

    const term = searchTerm.toLowerCase();
    return contacts.filter(contact =>
      contact.name.toLowerCase().includes(term) ||
      contact.phoneNumbers.some(phone => phone.includes(term)) ||
      contact.emails.some(email => email.toLowerCase().includes(term))
    );
  }, [contacts, searchTerm]);

  // Stats
  const stats = useMemo(() => {
    const selected = filteredContacts.filter(c => c.selected);
    const newContacts = selected.filter(c => !c.isDuplicate);
    const duplicates = selected.filter(c => c.isDuplicate);

    return {
      total: filteredContacts.length,
      selected: selected.length,
      new: newContacts.length,
      duplicates: duplicates.length
    };
  }, [filteredContacts]);

  // Toggle single contact
  const toggleContact = (contactId: string) => {
    setContacts(prev => prev.map(c =>
      c.id === contactId ? { ...c, selected: !c.selected } : c
    ));
  };

  // Toggle all filtered contacts
  const toggleAll = () => {
    const newSelectAll = !selectAll;
    setSelectAll(newSelectAll);

    const filteredIds = new Set(filteredContacts.map(c => c.id));
    setContacts(prev => prev.map(c =>
      filteredIds.has(c.id) ? { ...c, selected: newSelectAll } : c
    ));
  };

  // Import selected contacts
  const handleImport = async () => {
    const selectedContacts = contacts.filter(c => c.selected);

    if (selectedContacts.length === 0) {
      toast({
        title: "⚠️ Aucun contact sélectionné",
        description: "Veuillez sélectionner au moins un contact à importer",
        variant: "destructive"
      });
      return;
    }

    setImporting(true);
    setImportProgress(0);

    try {
      console.log(`📥 Import de ${selectedContacts.length} contacts...`);

      let imported = 0;
      let errors = 0;

      // Import contacts one by one (with progress)
      for (let i = 0; i < selectedContacts.length; i++) {
        const contact = selectedContacts[i];

        try {
          // Parse name (handle "com XXXX" format)
          let nom: string;
          let prenom: string | undefined;

          if (contact.name.toLowerCase().startsWith('com ')) {
            // Format COM2000: "com 2739 206/2004..."
            const parts = contact.name.split(' ');
            const reference = parts[1] || 'unknown';
            const vehicule = parts[2] || '';

            nom = `COM ${reference}`;
            prenom = vehicule ? `(${vehicule})` : undefined;
          } else {
            // Format standard: "Prénom Nom"
            const nameParts = contact.name.split(' ');
            nom = nameParts[nameParts.length - 1] || contact.name;
            prenom = nameParts.slice(0, -1).join(' ') || undefined;
          }

          // Create client in Supabase
          await clientService.create({
            nom,
            prenom,
            telephone: contact.phoneNumbers[0],
            email: contact.emails[0] || undefined,
            statut: 'commun',
            source: 'google_contacts_import'
          });

          imported++;
          console.log(`✅ Importé: ${contact.name}`);
        } catch (error) {
          console.error(`❌ Erreur import ${contact.name}:`, error);
          errors++;
        }

        // Update progress
        setImportProgress(Math.round(((i + 1) / selectedContacts.length) * 100));
      }

      console.log(`✅ Import terminé: ${imported} succès, ${errors} erreurs`);

      toast({
        title: "✅ Import terminé !",
        description: `${imported} contacts importés${errors > 0 ? ` • ${errors} erreurs` : ''}`,
      });

      // Close modal and refresh clients list
      onImportComplete();
      onOpenChange(false);
    } catch (error: unknown) {
      console.error('❌ Erreur import batch:', error);
      toast({
        title: "❌ Erreur import",
        description: error instanceof Error ? error.message : "Une erreur est survenue lors de l'import",
        variant: "destructive"
      });
    } finally {
      setImporting(false);
      setImportProgress(0);
    }
  };

  console.log('Auth state in modal:', JSON.stringify(auth));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Import Contacts Google
          </DialogTitle>
          <DialogDescription>
            Connectez-vous avec votre compte Google pour importer vos contacts dans Superia.
          </DialogDescription>
        </DialogHeader>

        {/* Authentication Section */}
        {!auth || !auth.accessToken ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center">
              <LogIn className="w-8 h-8 text-blue-400" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold text-white">Connexion requise</h3>
              <p className="text-sm text-slate-400 max-w-md">
                Vous devez vous connecter avec votre compte Google pour accéder à vos contacts.
                Vous pourrez choisir le compte à utiliser lors de la connexion.
              </p>
            </div>

            <Button
              size="lg"
              onClick={handleAuthenticate}
              disabled={authLoading}
              className="mt-4"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Connexion...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5 mr-2" />
                  Se connecter avec Google
                </>
              )}
            </Button>
          </div>
        ) : (
          <>
            {/* Account Info Bar */}
            <div className="flex items-center justify-between p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <div className="flex items-center gap-3">
                <Avatar className="w-10 h-10">
                  {auth.imageUrl && <AvatarImage src={auth.imageUrl} alt={auth.name} />}
                  <AvatarFallback className="bg-blue-500 text-white">
                    {auth.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <p className="text-sm font-semibold text-white">{auth.name}</p>
                  <p className="text-xs text-slate-400">{auth.email}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadContacts}
                  disabled={loading || importing}
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Recharger
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  disabled={loading || importing}
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  Changer de compte
                </Button>
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Rechercher un contact..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                disabled={loading || importing}
              />
            </div>

            {/* Stats Bar */}
            {!loading && contacts.length > 0 && (
              <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="flex gap-4 text-sm">
                  <span className="text-slate-400">
                    Total: <span className="font-semibold text-white">{stats.total}</span>
                  </span>
                  <span className="text-slate-400">
                    Sélectionnés: <span className="font-semibold text-blue-400">{stats.selected}</span>
                  </span>
                  <span className="text-slate-400">
                    Nouveaux: <span className="font-semibold text-green-400">{stats.new}</span>
                  </span>
                  {stats.duplicates > 0 && (
                    <span className="text-slate-400">
                      Doublons: <span className="font-semibold text-orange-400">{stats.duplicates}</span>
                    </span>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleAll}
                  disabled={loading || importing}
                >
                  {selectAll ? "Tout désélectionner" : "Tout sélectionner"}
                </Button>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Chargement contacts Google...</p>
              </div>
            )}

            {/* Importing State */}
            {importing && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
                <p className="text-white font-semibold mb-2">Import en cours...</p>
                <div className="w-full max-w-md bg-slate-700 rounded-full h-2 mb-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${importProgress}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground">{importProgress}%</p>
              </div>
            )}

            {/* Contacts List */}
            {!loading && !importing && (
              <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                {filteredContacts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <User className="w-12 h-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                      {searchTerm ? `Aucun contact trouvé pour "${searchTerm}"` : contacts.length === 0 ? "Aucun contact disponible" : "Aucun contact trouvé"}
                    </p>
                  </div>
                ) : (
                  filteredContacts.map((contact) => (
                    <div
                      key={contact.id}
                      onClick={() => !contact.isDuplicate && toggleContact(contact.id)}
                      className={`
                        flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all
                        ${contact.selected
                          ? 'bg-blue-500/10 border-blue-500/50'
                          : 'bg-slate-800/30 border-slate-700 hover:bg-slate-800/50'
                        }
                        ${contact.isDuplicate ? 'opacity-60 cursor-not-allowed' : ''}
                      `}
                    >
                      {/* Checkbox */}
                      <div className="flex-shrink-0 mt-1">
                        {contact.selected ? (
                          <CheckCircle className="w-5 h-5 text-blue-500" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-500" />
                        )}
                      </div>

                      {/* Contact Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-white truncate">
                            {contact.name}
                          </span>
                          {contact.isDuplicate && (
                            <Badge variant="secondary" className="text-xs">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Doublon
                            </Badge>
                          )}
                        </div>

                        <div className="space-y-1">
                          {contact.phoneNumbers.map((phone, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm text-slate-400">
                              <Phone className="w-3 h-3" />
                              {phone}
                            </div>
                          ))}
                          {contact.emails.map((email, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm text-slate-400">
                              <Mail className="w-3 h-3" />
                              {email}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <DialogFooter className="border-t border-slate-700 pt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={importing}
          >
            <X className="w-4 h-4 mr-2" />
            Annuler
          </Button>

          {auth && auth.accessToken && (
            <Button
              onClick={handleImport}
              disabled={loading || importing || stats.selected === 0}
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Import...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Importer {stats.selected > 0 && `(${stats.selected})`}
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

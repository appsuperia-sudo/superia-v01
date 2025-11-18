/**
 * 📱 CONTACTS IMPORT MODAL
 *
 * Modal pour importer contacts téléphone dans Superia
 * - Preview contacts avant import
 * - Sélection multiple avec checkboxes
 * - Détection doublons
 * - Progress bar batch import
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
  LogIn
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ContactInfo, useNativeIntegration } from "@/services/nativeIntegrationService";
import { clientService } from "@/services/clientService";
import { googleDriveService } from "@/services/googleDriveService"; // New import

interface ContactsImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

interface ContactWithStatus extends ContactInfo {
  selected: boolean;
  isDuplicate: boolean;
  existingClientId?: string;
}

export function ContactsImportModal({ open, onOpenChange, onImportComplete }: ContactsImportModalProps) {
  const { toast } = useToast();
  const { getContacts } = useNativeIntegration();

  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [contacts, setContacts] = useState<ContactWithStatus[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [importProgress, setImportProgress] = useState(0);
  const [selectAll, setSelectAll] = useState(false);
  const [isGoogleAuthInitiated, setIsGoogleAuthInitiated] = useState(false); // New state

  // Mode filtrage supprimé - on importe tous les contacts sans filtre
  const filterMode = 'all';

  // Load contacts when modal opens or filter changes
  useEffect(() => {
    if (open) {
      console.log('[ContactsImportModal] Valeur de googleDriveService:', googleDriveService);
      if (isGoogleAuthInitiated || googleDriveService.isAuthenticated()) {
        loadContacts(); // Only load if Google auth has been attempted or is already authenticated
      } else {
        // If Google auth not initiated, clear contacts and wait for user action
        setContacts([]);
      }
    } else {
      // Reset state when modal closes
      setContacts([]);
      setSearchTerm("");
      setImportProgress(0);
      setSelectAll(false);
      setIsGoogleAuthInitiated(false); // Reset Google auth state
    }
  }, [open, filterMode, isGoogleAuthInitiated]); // Recharger si filtre change ou auth Google

  const handleGoogleConnect = async () => {
    setLoading(true);
    try {
      console.log('[ContactsImportModal] Déclenchement authentification Google...');
      console.log('[ContactsImportModal] Valeur de googleDriveService dans handleGoogleConnect:', googleDriveService);
      const success = await googleDriveService.authenticate();
      if (success) {
        toast({
          title: "✅ Connecté à Google",
          description: "Vous pouvez maintenant importer vos contacts Google.",
        });
        setIsGoogleAuthInitiated(true); // Set true after successful auth
        loadContacts(); // Reload contacts after successful Google auth
      } else {
        toast({
          title: "❌ Erreur de connexion Google",
          description: "Impossible de se connecter à votre compte Google.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error('[ContactsImportModal] Erreur connexion Google:', error);
      toast({
        title: "❌ Erreur de connexion Google",
        description: error.message || "Une erreur est survenue lors de la connexion Google.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadContacts = async () => {
    // Original loadContacts logic
    setLoading(true);
    try {
      console.log('📱 Chargement contacts téléphone...');

      // Get phone contacts
      let phoneContacts = await getContacts(1000); // Max 1000 contacts
      console.log(`📱 ${phoneContacts.length} contacts récupérés du téléphone`);

      // Filtrer selon le mode sélectionné
      if (filterMode === 'pro') {
        const beforeFilter = phoneContacts.length;
        phoneContacts = phoneContacts.filter(contact => {
          // ✅ STRICT: Email contenant electroservices35@gmail.com OBLIGATOIRE
          const hasProEmail = contact.emails.some(email =>
            email.toLowerCase().includes('electroservices35@gmail.com')
          );

          console.log(`📧 Contact "${contact.name}": emails=${contact.emails.join(', ')} → ${hasProEmail ? 'GARDE' : 'FILTRE'}`);

          return hasProEmail;
        });

        console.log(`🔍 ${phoneContacts.length} contacts compte pro (electroservices35@gmail.com) après filtrage`);

        // Si aucun contact trouvé avec ce filtre, afficher toast explicatif
        if (phoneContacts.length === 0 && beforeFilter > 0) {
          toast({
            title: "⚠️ Aucun contact avec cet email",
            description: `${beforeFilter} contacts trouvés, mais aucun n'a l'email "electroservices35@gmail.com" dans sa fiche. Essayez le mode "Tous les comptes" pour voir tous les contacts.`,
            duration: 8000,
          });
        }
      } else if (filterMode === 'custom') { // Removed `&& customEmail` as customEmail is not defined
        // customEmail is not defined based on the snippet provided, this branch needs adjustment if it's meant to be active.
        // For now, assuming filterMode === 'all' or 'pro' are the active ones.
        console.log(`🔍 Tous les contacts gardés (pas de filtrage custom si customEmail non défini)`);
      } else {
        // filterMode === 'all'
        console.log(`🔍 Tous les contacts gardés (pas de filtrage)`);
      }

      // Get existing clients from Supabase
      const existingClients = await clientService.getAll();
      console.log(`💾 ${existingClients.length} clients existants en BDD`);

      // Map contacts and detect duplicates
      const contactsWithStatus: ContactWithStatus[] = phoneContacts
        .filter(c => c.phoneNumbers.length > 0) // Only contacts with phone number
        .map(contact => {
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
    } catch (error: any) {
      console.error('❌ Erreur chargement contacts:', error);
      toast({
        title: "❌ Erreur",
        description: error.message || "Impossible de charger les contacts",
        variant: "destructive"
      });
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
            source: 'contact_import'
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
    } catch (error: any) {
      console.error('❌ Erreur import batch:', error);
      toast({
        title: "❌ Erreur import",
        description: error.message || "Une erreur est survenue lors de l'import",
        variant: "destructive"
      });
    } finally {
      setImporting(false);
      setImportProgress(0);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Import Contacts Téléphone
          </DialogTitle>
          <DialogDescription>
            Sélectionnez les contacts à importer dans Superia. Le filtrage s'effectue par adresse email associée aux contacts.
          </DialogDescription>
        </DialogHeader>

        {/* Filtre compte */}
        <div className="space-y-3 p-4 bg-slate-800/30 border border-slate-700 rounded-lg">
          <div className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            Filtrer les contacts par email :
            <span
              className="text-slate-400 cursor-help"
              title="Les contacts sont récupérés de l'appareil et filtrés par email. Les API natives ne permettent pas de sélectionner un compte Google spécifique directement."
            >
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>

          {/* Bouton Connecter à Google */}
          {!googleDriveService.isAuthenticated() ? (
            <Button
              onClick={handleGoogleConnect}
              disabled={loading || importing}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Connecter à Google
            </Button>
          ) : (
            <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
              <p className="text-sm text-green-300">
                ✅ Connecté à Google. Les contacts seront importés depuis votre compte Google.
              </p>
            </div>
          )}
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
            <p className="text-muted-foreground">Chargement contacts...</p>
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
                  {searchTerm ? `Aucun contact trouvé pour "${searchTerm}"` : "Aucun contact trouvé"}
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

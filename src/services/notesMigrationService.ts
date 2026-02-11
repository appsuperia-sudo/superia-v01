/**
 * Migration des notes locales (localStorage) vers Supabase
 *
 * Migre les PhoneNotes stockées dans superia_phone_notes
 * vers le champ `notes` de la table `clients` si le numéro correspond.
 *
 * Exécuté une seule fois au démarrage de l'app.
 */

import { supabase } from '@/integrations/supabase/client';
import { callHistoryService } from './callHistoryService';
import { localStorageService } from './localStorageService';

const MIGRATION_DONE_KEY = 'phone_notes_migration_done';

/**
 * Normalise un numéro pour comparaison : supprime espaces, tirets, parenthèses, points.
 * Convertit +33 → 0 pour matcher les deux formats.
 */
function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-\(\)\.]/g, '');
  if (cleaned.startsWith('+33')) {
    return '0' + cleaned.substring(3);
  }
  return cleaned;
}

/**
 * Migre les notes localStorage vers la table clients Supabase.
 * Idempotent : ne s'exécute qu'une fois grâce au flag migration_done.
 */
export async function migratePhoneNotesToSupabase(): Promise<void> {
  // Vérifier si migration déjà faite
  if (localStorageService.get<boolean>(MIGRATION_DONE_KEY)) {
    return;
  }

  const allNotes = callHistoryService.getAllNotes();
  if (allNotes.length === 0) {
    console.log('[NotesMigration] Aucune note locale à migrer');
    localStorageService.set(MIGRATION_DONE_KEY, true);
    return;
  }

  console.log(`[NotesMigration] ${allNotes.length} notes locales à migrer...`);

  let migrated = 0;
  let skipped = 0;

  for (const phoneNote of allNotes) {
    try {
      const normalized = normalizePhone(phoneNote.phoneNumber);
      const international = normalized.startsWith('0')
        ? '+33' + normalized.substring(1)
        : normalized;

      // Chercher le client par téléphone (format local ou international)
      const { data: client, error } = await supabase
        .from('clients')
        .select('id, notes')
        .or(`telephone.eq.${normalized},telephone.eq.${international},telephone.eq.${phoneNote.phoneNumber}`)
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error(`[NotesMigration] Erreur lookup ${phoneNote.phoneNumber}:`, error);
        continue;
      }

      if (!client) {
        console.log(`[NotesMigration] Pas de client pour ${phoneNote.phoneNumber}, skip`);
        skipped++;
        continue;
      }

      // Préparer la note migrée avec timestamp
      const dateStr = new Date(phoneNote.updatedAt).toLocaleDateString('fr-FR');
      const migratedNote = `[Note locale ${dateStr}] ${phoneNote.note}`;

      // Ajouter la note sans écraser les existantes
      const existingNotes = client.notes || '';
      const updatedNotes = existingNotes
        ? `${existingNotes}\n${migratedNote}`
        : migratedNote;

      const { error: updateError } = await supabase
        .from('clients')
        .update({ notes: updatedNotes })
        .eq('id', client.id);

      if (updateError) {
        console.error(`[NotesMigration] Erreur update client ${client.id}:`, updateError);
        continue;
      }

      migrated++;
      console.log(`[NotesMigration] Note migrée pour client ${client.id}`);
    } catch (err) {
      console.error(`[NotesMigration] Erreur migration note ${phoneNote.phoneNumber}:`, err);
    }
  }

  console.log(`[NotesMigration] Terminé: ${migrated} migrées, ${skipped} sans client`);

  // Marquer migration comme faite
  localStorageService.set(MIGRATION_DONE_KEY, true);
}

/**
 * 📞 Service d'historique d'appels et notes rapides
 *
 * Stocke localement:
 * - Historique de TOUS les appels (clients et non-clients)
 * - Notes rapides pour n'importe quel numéro
 *
 * Utilise localStorage pour persistance locale
 */

export interface CallHistoryEntry {
  id: string;
  phoneNumber: string;
  timestamp: number;
  duration?: number; // en secondes
  isClient: boolean;
  clientId?: string;
  clientName?: string;
  callType: 'incoming' | 'outgoing' | 'missed';
}

export interface PhoneNote {
  phoneNumber: string;
  note: string;
  createdAt: number;
  updatedAt: number;
}

const CALL_HISTORY_KEY = 'superia_call_history';
const PHONE_NOTES_KEY = 'superia_phone_notes';
const MAX_HISTORY_ENTRIES = 500; // Limite pour éviter trop de données

class CallHistoryService {

  // === HISTORIQUE D'APPELS ===

  /**
   * Récupère tout l'historique d'appels
   */
  getCallHistory(): CallHistoryEntry[] {
    try {
      const data = localStorage.getItem(CALL_HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('❌ Erreur lecture historique appels:', error);
      return [];
    }
  }

  /**
   * Récupère l'historique d'un numéro spécifique
   */
  getCallHistoryForNumber(phoneNumber: string): CallHistoryEntry[] {
    const normalized = this.normalizePhone(phoneNumber);
    return this.getCallHistory().filter(
      entry => this.normalizePhone(entry.phoneNumber) === normalized
    );
  }

  /**
   * Ajoute un appel à l'historique
   */
  addCallEntry(entry: Omit<CallHistoryEntry, 'id'>): CallHistoryEntry {
    const history = this.getCallHistory();

    const newEntry: CallHistoryEntry = {
      ...entry,
      id: `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    // Ajouter au début (plus récent en premier)
    history.unshift(newEntry);

    // Limiter la taille
    if (history.length > MAX_HISTORY_ENTRIES) {
      history.pop();
    }

    this.saveCallHistory(history);
    console.log('📞 Appel ajouté à l\'historique:', newEntry);

    return newEntry;
  }

  /**
   * Met à jour la durée d'un appel
   */
  updateCallDuration(callId: string, duration: number): void {
    const history = this.getCallHistory();
    const index = history.findIndex(e => e.id === callId);

    if (index !== -1) {
      history[index].duration = duration;
      this.saveCallHistory(history);
    }
  }

  /**
   * Compte le nombre d'appels d'un numéro
   */
  getCallCount(phoneNumber: string): number {
    return this.getCallHistoryForNumber(phoneNumber).length;
  }

  /**
   * Vérifie si un numéro a déjà appelé
   */
  hasCalledBefore(phoneNumber: string): boolean {
    return this.getCallCount(phoneNumber) > 0;
  }

  /**
   * Récupère le dernier appel d'un numéro
   */
  getLastCall(phoneNumber: string): CallHistoryEntry | null {
    const history = this.getCallHistoryForNumber(phoneNumber);
    return history.length > 0 ? history[0] : null;
  }

  private saveCallHistory(history: CallHistoryEntry[]): void {
    try {
      localStorage.setItem(CALL_HISTORY_KEY, JSON.stringify(history));
    } catch (error) {
      console.error('❌ Erreur sauvegarde historique:', error);
    }
  }

  // === NOTES RAPIDES ===

  /**
   * Récupère toutes les notes
   */
  getAllNotes(): PhoneNote[] {
    try {
      const data = localStorage.getItem(PHONE_NOTES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('❌ Erreur lecture notes:', error);
      return [];
    }
  }

  /**
   * Récupère la note d'un numéro
   */
  getNoteForNumber(phoneNumber: string): PhoneNote | null {
    const normalized = this.normalizePhone(phoneNumber);
    const notes = this.getAllNotes();
    return notes.find(n => this.normalizePhone(n.phoneNumber) === normalized) || null;
  }

  /**
   * Ajoute ou met à jour une note
   */
  saveNote(phoneNumber: string, note: string): PhoneNote {
    const notes = this.getAllNotes();
    const normalized = this.normalizePhone(phoneNumber);
    const existingIndex = notes.findIndex(n => this.normalizePhone(n.phoneNumber) === normalized);

    const now = Date.now();

    if (existingIndex !== -1) {
      // Mise à jour
      notes[existingIndex].note = note;
      notes[existingIndex].updatedAt = now;
    } else {
      // Nouvelle note
      notes.push({
        phoneNumber: normalized,
        note,
        createdAt: now,
        updatedAt: now
      });
    }

    this.saveNotes(notes);
    console.log('📝 Note sauvegardée pour', normalized);

    return notes.find(n => this.normalizePhone(n.phoneNumber) === normalized)!;
  }

  /**
   * Supprime une note
   */
  deleteNote(phoneNumber: string): boolean {
    const notes = this.getAllNotes();
    const normalized = this.normalizePhone(phoneNumber);
    const filtered = notes.filter(n => this.normalizePhone(n.phoneNumber) !== normalized);

    if (filtered.length !== notes.length) {
      this.saveNotes(filtered);
      return true;
    }
    return false;
  }

  private saveNotes(notes: PhoneNote[]): void {
    try {
      localStorage.setItem(PHONE_NOTES_KEY, JSON.stringify(notes));
    } catch (error) {
      console.error('❌ Erreur sauvegarde notes:', error);
    }
  }

  // === UTILITAIRES ===

  /**
   * Normalise un numéro de téléphone
   */
  private normalizePhone(phone: string): string {
    return phone.replace(/[\s\-\(\)\.]/g, '');
  }

  /**
   * Efface tout l'historique (pour debug/reset)
   */
  clearHistory(): void {
    localStorage.removeItem(CALL_HISTORY_KEY);
    console.log('🗑️ Historique d\'appels effacé');
  }

  /**
   * Efface toutes les notes (pour debug/reset)
   */
  clearNotes(): void {
    localStorage.removeItem(PHONE_NOTES_KEY);
    console.log('🗑️ Notes effacées');
  }
}

export const callHistoryService = new CallHistoryService();

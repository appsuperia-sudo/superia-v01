/**
 * CallerIdService - Identification d'appelant enrichie
 *
 * Cherche un client par numéro de téléphone dans Supabase + cache local.
 * Formate les données pour l'overlay natif Android (CallService.java).
 *
 * Flow:
 * 1. CallReceiver.java détecte un appel entrant (ringing)
 * 2. CallManagerPlugin émet callStateChanged vers JS
 * 3. Ce service lookup le numéro dans la base clients
 * 4. Les données enrichies sont poussées vers le natif via pushClientDataToOverlay()
 *
 * SUPERIA V1.2
 */

import { supabase } from '@/integrations/supabase/client';
import type { Client } from '@/services/clientService';
import CallManager from '@/plugins/CallManager';
import { Capacitor } from '@capacitor/core';

/** Données formatées pour l'overlay natif */
export interface CallerIdOverlayData {
  found: boolean;
  phoneNumber: string;
  /** Infos client si trouvé */
  clientId?: string;
  nom?: string;
  prenom?: string;
  statut?: Client['statut'];
  /** Véhicule */
  vehiculeMarque?: string;
  vehiculeModele?: string;
  vehiculeAnnee?: number;
  /** Business */
  caTotal?: number;
  nombreInterventions?: number;
  derniereIntervention?: string;
  /** Risque */
  risqueArnaque?: string;
  actionRecommandee?: string;
  /** Notes */
  notes?: string;
  noteSecurite?: string;
}

/** Cache en mémoire pour éviter les requêtes réseau pendant les sonneries */
interface CacheEntry {
  data: CallerIdOverlayData;
  timestamp: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const PHONE_NORMALIZE_REGEX = /[\s\-\(\)\+]/g;

class CallerIdService {
  private cache: Map<string, CacheEntry> = new Map();
  private pendingLookups: Map<string, Promise<CallerIdOverlayData>> = new Map();

  /**
   * Normalise un numéro de téléphone pour comparaison.
   * Retire espaces, tirets, parenthèses, +
   * Gère le format français : +33 → 0
   */
  private normalizePhone(phone: string): string {
    let normalized = phone.replace(PHONE_NORMALIZE_REGEX, '');
    // +33612345678 → 0612345678
    if (normalized.startsWith('33') && normalized.length === 11) {
      normalized = '0' + normalized.substring(2);
    }
    // 0033612345678 → 0612345678
    if (normalized.startsWith('0033') && normalized.length === 13) {
      normalized = '0' + normalized.substring(4);
    }
    return normalized;
  }

  /**
   * Lookup principal : cherche un client par numéro de téléphone.
   * Utilise le cache en priorité, puis Supabase.
   * Déduplique les requêtes concurrentes pour le même numéro.
   */
  async lookupByPhone(phoneNumber: string): Promise<CallerIdOverlayData> {
    if (!phoneNumber) {
      return { found: false, phoneNumber: '' };
    }

    const normalized = this.normalizePhone(phoneNumber);
    console.log(`[CallerIdService] Lookup: ${phoneNumber} → normalized: ${normalized}`);

    // 1. Vérifier le cache
    const cached = this.cache.get(normalized);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      console.log(`[CallerIdService] Cache hit pour ${normalized}`);
      return cached.data;
    }

    // 2. Déduplication : si un lookup est déjà en cours pour ce numéro, attendre
    const pending = this.pendingLookups.get(normalized);
    if (pending) {
      console.log(`[CallerIdService] Lookup déjà en cours pour ${normalized}`);
      return pending;
    }

    // 3. Lancer le lookup Supabase
    const lookupPromise = this.fetchClientFromSupabase(phoneNumber, normalized);
    this.pendingLookups.set(normalized, lookupPromise);

    try {
      const result = await lookupPromise;
      // Mettre en cache
      this.cache.set(normalized, { data: result, timestamp: Date.now() });
      return result;
    } finally {
      this.pendingLookups.delete(normalized);
    }
  }

  /**
   * Requête Supabase pour trouver un client par téléphone.
   * Essaie plusieurs variantes du numéro pour maximiser les chances.
   */
  private async fetchClientFromSupabase(
    rawPhone: string,
    normalized: string
  ): Promise<CallerIdOverlayData> {
    try {
      // Construire les variantes de recherche
      const variants = new Set<string>();
      variants.add(normalized);
      variants.add(rawPhone);
      // Format +33
      if (normalized.startsWith('0') && normalized.length === 10) {
        variants.add('+33' + normalized.substring(1));
        variants.add('0033' + normalized.substring(1));
        variants.add('33' + normalized.substring(1));
      }

      // Construire la clause OR pour Supabase
      const orClauses = Array.from(variants)
        .map(v => `telephone.eq.${v}`)
        .join(',');

      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .or(orClauses)
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('[CallerIdService] Erreur Supabase:', error);
        return { found: false, phoneNumber: rawPhone };
      }

      if (!data) {
        console.log(`[CallerIdService] Aucun client trouvé pour ${normalized}`);
        return { found: false, phoneNumber: rawPhone };
      }

      const client = data as Client;
      console.log(`[CallerIdService] Client trouvé: ${client.nom} (${client.statut})`);

      return {
        found: true,
        phoneNumber: rawPhone,
        clientId: client.id,
        nom: client.nom,
        prenom: client.prenom,
        statut: client.statut,
        vehiculeMarque: client.vehicule_marque,
        vehiculeModele: client.vehicule_modele,
        vehiculeAnnee: client.vehicule_annee,
        caTotal: client.ca_total,
        nombreInterventions: client.nombre_interventions,
        derniereIntervention: client.derniere_intervention,
        risqueArnaque: client.telephone_risque_arnaque,
        actionRecommandee: client.telephone_action_recommandee,
        notes: client.notes,
        noteSecurite: client.notes_securite,
      };
    } catch (err) {
      console.error('[CallerIdService] Erreur lookup:', err);
      return { found: false, phoneNumber: rawPhone };
    }
  }

  /**
   * Pousse les données client vers l'overlay natif Android.
   * Appelé après un lookup réussi, pour enrichir l'overlay CallService.java.
   */
  async pushToNativeOverlay(data: CallerIdOverlayData): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      console.log('[CallerIdService] Pas en mode natif, skip push overlay');
      return;
    }

    try {
      await CallManager.updateOverlayClientData({
        found: data.found,
        phoneNumber: data.phoneNumber,
        clientId: data.clientId ?? '',
        nom: data.nom ?? '',
        prenom: data.prenom ?? '',
        statut: data.statut ?? '',
        vehiculeMarque: data.vehiculeMarque ?? '',
        vehiculeModele: data.vehiculeModele ?? '',
        vehiculeAnnee: data.vehiculeAnnee ?? 0,
        caTotal: data.caTotal ?? 0,
        nombreInterventions: data.nombreInterventions ?? 0,
        derniereIntervention: data.derniereIntervention ?? '',
        risqueArnaque: data.risqueArnaque ?? '',
        actionRecommandee: data.actionRecommandee ?? '',
        noteSecurite: data.noteSecurite ?? '',
      });
      console.log('[CallerIdService] Données poussées vers overlay natif');
    } catch (err) {
      console.error('[CallerIdService] Erreur push overlay natif:', err);
    }
  }

  /**
   * Lookup + push combiné : cherche le client ET met à jour l'overlay natif.
   * C'est la méthode principale à appeler depuis le call workflow.
   */
  async identifyAndPush(phoneNumber: string): Promise<CallerIdOverlayData> {
    const data = await this.lookupByPhone(phoneNumber);
    await this.pushToNativeOverlay(data);
    return data;
  }

  /**
   * Formate un résumé court pour affichage compact (1 ligne).
   * Ex: "Dupont Jean - Peugeot 308 - VIP - 3 interventions"
   */
  formatShortSummary(data: CallerIdOverlayData): string {
    if (!data.found) return 'Client inconnu';

    const parts: string[] = [];

    // Nom
    const fullName = [data.nom, data.prenom].filter(Boolean).join(' ');
    if (fullName) parts.push(fullName);

    // Véhicule
    const vehicule = [data.vehiculeMarque, data.vehiculeModele].filter(Boolean).join(' ');
    if (vehicule) parts.push(vehicule);

    // Statut
    if (data.statut && data.statut !== 'commun') {
      parts.push(data.statut.toUpperCase());
    }

    // Interventions
    if (data.nombreInterventions && data.nombreInterventions > 0) {
      parts.push(`${data.nombreInterventions} interv.`);
    }

    return parts.join(' - ');
  }

  /**
   * Formate le CA pour affichage.
   */
  formatCA(amount: number | undefined): string {
    if (!amount || amount === 0) return '-';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Formate la date de dernière intervention.
   */
  formatLastIntervention(dateStr: string | undefined): string {
    if (!dateStr) return 'Aucune';
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);

      if (diffDays === 0) return "Aujourd'hui";
      if (diffDays === 1) return 'Hier';
      if (diffDays < 7) return `Il y a ${diffDays}j`;
      if (diffDays < 30) return `Il y a ${Math.floor(diffDays / 7)} sem.`;
      if (diffDays < 365) return `Il y a ${Math.floor(diffDays / 30)} mois`;
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  }

  /** Vide le cache manuellement (utile après mise à jour d'un client) */
  clearCache(): void {
    this.cache.clear();
    console.log('[CallerIdService] Cache vidé');
  }

  /** Invalide un numéro spécifique du cache */
  invalidatePhone(phoneNumber: string): void {
    const normalized = this.normalizePhone(phoneNumber);
    this.cache.delete(normalized);
  }
}

export const callerIdService = new CallerIdService();
export default callerIdService;

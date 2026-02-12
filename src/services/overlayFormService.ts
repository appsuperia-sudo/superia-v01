/**
 * OverlayFormService - V1.3 DATA BRIDGE
 *
 * Pont de données entre le formulaire post-appel natif (CallService.java)
 * et Supabase (tables clients + interventions).
 *
 * Triple canal de réception :
 * 1. Événement Capacitor 'overlayFormSubmitted' (via CallManagerPlugin)
 * 2. Événement DOM 'overlayFormNativeSubmit' (injection JS directe)
 * 3. Polling 'getPendingFormData' (SharedPreferences au resume)
 *
 * SUPERIA V1.3
 */

import { supabase } from '@/integrations/supabase/client';
import CallManager from '@/plugins/CallManager';
import type { OverlayFormEvent } from '@/plugins/CallManager';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { interventionService } from './interventionService';

export interface OverlayFormPayload {
  comId: string;
  phoneNumber: string;
  marque: string;
  modele: string;
  annee: string;
  phase: string;
  referenceSerie?: string; // Nouveau: N° étiquette 96...
  defauts: string[];
  cp: string;
  ratingComm: number;
  ratingInterest: number;
  notes: string;
  action: string;
  timestamp: number;
}

export interface DataBridgeResult {
  clientId: string;
  interventionId: string | null;
  isNewClient: boolean;
  comId: string;
}

class OverlayFormService {
  private listenerRemove: (() => void) | null = null;
  private domListenerRemove: (() => void) | null = null;
  private resumeListenerRemove: (() => Promise<void>) | null = null;
  private initialized = false;
  private processingComIds = new Set<string>();

  /**
   * Initialise les 3 canaux de réception.
   * Appeler une seule fois au démarrage de l'app.
   */
  async init(): Promise<void> {
    if (this.initialized) {
      console.log('[DataBridge] Déjà initialisé');
      return;
    }

    if (!Capacitor.isNativePlatform()) {
      console.log('[DataBridge] Pas en mode natif, skip init');
      return;
    }

    try {
      // Canal 1 : Événement Capacitor (overlayFormSubmitted)
      const handle = await CallManager.addListener(
        'overlayFormSubmitted',
        (event: OverlayFormEvent) => {
          console.log('[DataBridge] Canal 1 - Événement Capacitor reçu:', event.comId);
          this.handleFormSubmission(event);
        }
      );
      this.listenerRemove = handle.remove;

      // Canal 2 : Événement DOM (injection JS directe depuis CallService)
      const domHandler = (e: Event) => {
        const detail = (e as CustomEvent).detail;
        if (detail) {
          console.log('[DataBridge] Canal 2 - Injection JS reçue:', detail.comId);
          this.handleFormSubmission({
            comId: detail.comId || '',
            phoneNumber: detail.phoneNumber || '',
            marque: detail.marque || '',
            modele: detail.modele || '',
            annee: detail.annee || '',
            phase: detail.phase || '',
            referenceSerie: detail.referenceSerie || '',
            cp: detail.cp || '',
            defauts: detail.defauts || '[]',
            ratingComm: detail.ratingComm || 0,
            ratingInterest: detail.ratingInterest || 0,
            notes: '',
            action: '',
            timestamp: detail.timestamp || Date.now(),
          });
        }
      };
      window.addEventListener('overlayFormNativeSubmit', domHandler);
      this.domListenerRemove = () => window.removeEventListener('overlayFormNativeSubmit', domHandler);

      // Canal 3 : Polling au resume de l'app (filet de sécurité)
      const resumeHandle = await CapApp.addListener('resume', async () => {
        console.log('[DataBridge] App resume - vérification données en attente...');
        await this.checkPendingFormData();
      });
      this.resumeListenerRemove = resumeHandle.remove;

      // Vérifier immédiatement au démarrage s'il y a des données en attente
      await this.checkPendingFormData();

      this.initialized = true;
      console.log('[DataBridge] Initialisé - 3 canaux actifs');
    } catch (err) {
      console.error('[DataBridge] Erreur init:', err);
    }
  }

  /**
   * Canal 3 : Vérifie si des données formulaire sont en attente dans SharedPreferences.
   */
  private async checkPendingFormData(): Promise<void> {
    try {
      const result = await CallManager.getPendingFormData();
      if (result.hasPendingData) {
        console.log('[DataBridge] Canal 3 - Données en attente trouvées:', result.comId);
        this.handleFormSubmission({
          comId: result.comId || '',
          phoneNumber: result.phoneNumber || '',
          marque: result.marque || '',
          modele: result.modele || '',
          annee: result.annee || '',
          phase: result.phase || '',
          referenceSerie: result.referenceSerie || '',
          cp: result.cp || '',
          defauts: result.defauts || '[]',
          ratingComm: result.ratingComm || 0,
          ratingInterest: result.ratingInterest || 0,
          notes: '',
          action: '',
          timestamp: result.timestamp || Date.now(),
        });
      }
    } catch (err) {
      console.error('[DataBridge] Erreur vérification données en attente:', err);
    }
  }

  /**
   * Parse les défauts depuis le JSON string reçu du natif.
   */
  private parseDefauts(defautsJson: string): string[] {
    try {
      const parsed = JSON.parse(defautsJson);
      if (Array.isArray(parsed)) return parsed;
      return [];
    } catch {
      return [];
    }
  }

  /**
   * Traite la soumission du formulaire natif (tous canaux).
   * Déduplique par comId pour éviter les double-traitements.
   */
  private async handleFormSubmission(event: OverlayFormEvent): Promise<void> {
    const comId = event.comId || `AUTO-${event.timestamp}`;

    // Déduplication : éviter de traiter 2 fois le même formulaire
    if (this.processingComIds.has(comId)) {
      console.log('[DataBridge] Doublon ignoré:', comId);
      return;
    }
    this.processingComIds.add(comId);
    // Nettoyer après 30 secondes
    setTimeout(() => this.processingComIds.delete(comId), 30000);

    const payload: OverlayFormPayload = {
      comId,
      phoneNumber: event.phoneNumber,
      marque: event.marque,
      modele: event.modele,
      annee: event.annee,
      phase: event.phase || '',
      defauts: this.parseDefauts(event.defauts),
      cp: event.cp,
      ratingComm: event.ratingComm,
      ratingInterest: event.ratingInterest,
      notes: event.notes || '',
      action: event.action || '',
      timestamp: event.timestamp,
    };

    console.log('[DataBridge] Traitement:', JSON.stringify({
      comId: payload.comId,
      phone: payload.phoneNumber,
      marque: payload.marque,
      modele: payload.modele,
      defauts: payload.defauts.length,
    }));

    try {
      const result = await this.saveToSupabase(payload);
      console.log('[DataBridge] Sauvegarde OK:', JSON.stringify(result));
    } catch (err) {
      console.error('[DataBridge] Erreur sauvegarde Supabase:', err);
    }
  }

  /**
   * Sauvegarde les données dans Supabase :
   * 1. Upsert client (par téléphone)
   * 2. Créer intervention liée au client
   */
  async saveToSupabase(payload: OverlayFormPayload): Promise<DataBridgeResult> {
    const { comId, phoneNumber, marque, modele, annee, phase, defauts, cp, ratingComm, ratingInterest, notes } = payload;

    // ==================
    // ÉTAPE 1 : UPSERT CLIENT
    // ==================
    const normalizedPhone = phoneNumber.startsWith('+33')
      ? '0' + phoneNumber.substring(3)
      : phoneNumber;
    const internationalPhone = phoneNumber.startsWith('0')
      ? '+33' + phoneNumber.substring(1)
      : phoneNumber;

    const { data: existing, error: lookupError } = await supabase
      .from('clients')
      .select('id, nom, notes, pannes_frequentes, nombre_interventions')
      .or(`telephone.eq.${phoneNumber},telephone.eq.${internationalPhone},telephone.eq.${normalizedPhone}`)
      .limit(1)
      .maybeSingle();

    if (lookupError) {
      console.error('[DataBridge] Erreur lookup client:', lookupError);
      throw lookupError;
    }

    const overlayNote = `[${comId} - ${new Date().toLocaleDateString('fr-FR')}] `
      + `Comm=${ratingComm}/3 Intérêt=${ratingInterest}/3`
      + (payload.referenceSerie ? ` | N° Série: ${payload.referenceSerie}` : '')
      + (defauts.length > 0 ? ` | Défauts: ${defauts.join(', ')}` : '')
      + (notes ? ` | ${notes}` : '');

    // Déterminer le statut selon l'intérêt
    const statutFromRating = ratingInterest >= 3 ? 'interessant' : 'commun';

    let clientId: string;
    let isNewClient: boolean;

    if (existing) {
      // Client existant : mise à jour
      const existingDefauts: string[] = existing.pannes_frequentes ?? [];
      const mergedDefauts = Array.from(new Set([...existingDefauts, ...defauts]));
      const updatedNotes = existing.notes
        ? existing.notes + '\n' + overlayNote
        : overlayNote;

      const updateData: Record<string, unknown> = {
        notes: updatedNotes,
        nombre_interventions: (existing.nombre_interventions || 0) + 1,
        rating_communication: ratingComm,
        rating_interet: ratingInterest,
      };

      // Ne mettre à jour les champs véhicule que s'ils sont renseignés
      if (marque) updateData.vehicule_marque = marque;
      if (modele) updateData.vehicule_modele = modele;
      if (annee) updateData.vehicule_annee = parseInt(annee, 10) || undefined;
      if (phase) updateData.vehicule_phase = phase;
      if (cp) updateData.adresse_code_postal = cp;
      if (mergedDefauts.length > 0) updateData.pannes_frequentes = mergedDefauts;

      const { error: updateError } = await supabase
        .from('clients')
        .update(updateData)
        .eq('id', existing.id);

      if (updateError) {
        console.error('[DataBridge] Erreur update client:', updateError);
        throw updateError;
      }

      clientId = existing.id;
      isNewClient = false;
      console.log('[DataBridge] Client mis à jour:', clientId);
    } else {
      // Nouveau client
      const { data: newClient, error: insertError } = await supabase
        .from('clients')
        .insert({
          nom: `Client ${phoneNumber}`,
          telephone: phoneNumber,
          statut: statutFromRating,
          vehicule_marque: marque || null,
          vehicule_modele: modele || null,
          vehicule_annee: annee ? (parseInt(annee, 10) || null) : null,
          vehicule_phase: phase || null,
          adresse_code_postal: cp || null,
          pannes_frequentes: defauts.length > 0 ? defauts : null,
          rating_communication: ratingComm,
          rating_interet: ratingInterest,
          notes: overlayNote,
          ca_total: 0,
          nombre_interventions: 1,
        })
        .select('id')
        .single();

      if (insertError) {
        console.error('[DataBridge] Erreur insert client:', insertError);
        throw insertError;
      }

      clientId = newClient.id;
      isNewClient = true;
      console.log('[DataBridge] Nouveau client créé:', clientId);
    }

    // ==================
    // ÉTAPE 2 : CRÉER INTERVENTION
    // ==================
    let interventionId: string | null = null;

    try {
      // Déterminer le type de commodo depuis le comId
      const typeCommodo = comId.includes('DAV') ? 'DAV'
        : comId.includes('2005') ? '2005'
        : comId.includes('2000') ? '2000'
        : 'Delphi';

      const problemeReporte = defauts.length > 0
        ? `Défauts reportés: ${defauts.join(', ')}`
        : 'Appel enregistré via formulaire overlay';

      const notesIntervention = `Ref: ${comId} | Comm: ${ratingComm}/3 | Intérêt: ${ratingInterest}/3`
        + (notes ? ` | ${notes}` : '');

      const intervention = await interventionService.create({
        client_id: clientId,
        reference_commodo: comId,
        type_intervention: typeCommodo,
        probleme_reporte: problemeReporte,
        priorite: ratingInterest >= 3 ? 'urgente' : 'normale',
        notes: notesIntervention,
        rating_communication: ratingComm,
        rating_interet: ratingInterest,
        defauts_identifies: defauts,
        vehicule_phase: phase || undefined,
      });

      interventionId = intervention.id;
      console.log('[DataBridge] Intervention créée:', intervention.numero_intervention);
    } catch (err) {
      // L'intervention est secondaire, ne pas bloquer si elle échoue
      console.error('[DataBridge] Erreur création intervention (non bloquante):', err);
    }

    return {
      clientId,
      interventionId,
      isNewClient,
      comId,
    };
  }

  /**
   * Arrête tous les listeners.
   */
  destroy(): void {
    if (this.listenerRemove) {
      this.listenerRemove();
      this.listenerRemove = null;
    }
    if (this.domListenerRemove) {
      this.domListenerRemove();
      this.domListenerRemove = null;
    }
    if (this.resumeListenerRemove) {
      this.resumeListenerRemove();
      this.resumeListenerRemove = null;
    }
    this.initialized = false;
    this.processingComIds.clear();
    console.log('[DataBridge] Détruit');
  }
}

export const overlayFormService = new OverlayFormService();
export default overlayFormService;

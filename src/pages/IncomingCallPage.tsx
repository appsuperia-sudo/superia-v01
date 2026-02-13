/**
 * 📞 PAGE APPEL ENTRANT - WORKFLOW COMPLET
 *
 * Workflow:
 * 1. RINGING (sonnerie) → Boutons Décrocher/Refuser
 * 2. OFFHOOK (décroché) → Sélection Client/Pas client/Spam + Contrôles appel
 * 3. Client existant → Affiche infos + édition possible
 * 4. Nouveau client → Formulaire complet avec suggestions
 * 5. Fin appel → Ratings communication + intérêt
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  UserPlus, Ban, AlertTriangle, Check, Phone, MapPin, X, Loader2,
  Edit2, Save, Calendar, Wrench, Car, PhoneCall, PhoneOff, Volume2, VolumeX, Mic, MicOff,
  Search, Navigation, Building2, Globe, ExternalLink, MessageSquare, History, Clock,
  Package, User, PhoneIncoming
} from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { clientService, Client } from '@/services/clientService';
import { spamService, PhoneAnalysis } from '@/services/spamService';
import { blockedNumbersService } from '@/services/blockedNumbersService';
import { callHistoryService, CallHistoryEntry, PhoneNote } from '@/services/callHistoryService';
import { callComService, CallState, CallEvent } from '@/services/callComService';
import { aiCallAnalysisService, CallerIdentification } from '@/services/ai/aiCallAnalysisService';
import {
  MARQUES, TYPES_COMMODO, DEFAUTS_COURANTS,
  getModelesPourMarque, getVariantesPourModele, trouverVarianteParAnnee,
  getAnneesPourModele, getPeriodePourModele, Variante
} from '@/constants/vehicleData';
import { DEFAUTS_COMMODO } from '@/constants/callComDefaults';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

// Interface pour le plugin CallManager
interface CallStateEvent {
  state: 'idle' | 'ringing' | 'offhook';
  phoneNumber: string;
  timestamp: number;
}

interface CallManagerPlugin {
  answerCall(): Promise<{ success: boolean; error?: string }>;
  endCall(): Promise<{ success: boolean; error?: string }>;
  setSpeakerphoneOn(options: { enabled: boolean }): Promise<{ speakerphoneOn: boolean }>;
  setMicrophoneMute(options: { muted: boolean }): Promise<{ muted: boolean }>;
  isSpeakerphoneOn(): Promise<{ speakerphoneOn: boolean }>;
  isMicrophoneMuted(): Promise<{ muted: boolean }>;
  addListener(eventName: 'callStateChanged', callback: (event: CallStateEvent) => void): Promise<{ remove: () => void }>;
  removeAllListeners(): Promise<void>;
}

const CallManager = registerPlugin<CallManagerPlugin>('CallManager');

type Step = 'loading' | 'ringing' | 'identify' | 'form' | 'rating' | 'existing';

export default function IncomingCallPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const phoneNumber = searchParams.get('phone') || '';
  const mode = searchParams.get('mode') || 'offhook'; // ringing ou offhook

  // États principaux
  const [step, setStep] = useState<Step>('loading');
  const [existingClient, setExistingClient] = useState<Client | null>(null);
  const [phoneAnalysis, setPhoneAnalysis] = useState<PhoneAnalysis | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [openSubMenu, setOpenSubMenu] = useState<string | null>(null);

  // Contrôles d'appel
  const [speakerOn, setSpeakerOn] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callStartTime, setCallStartTime] = useState<number | null>(null);

  // 🛡️ Protection contre événements idle prématurés (bug MIUI)
  // Timestamp d'ouverture de la page pour ignorer les idle qui arrivent trop tôt
  const [pageOpenTime] = useState(() => Date.now());
  const IDLE_PROTECTION_MS = 3000; // Ignorer idle pendant 3 secondes

  // Formulaire nouveau client
  const [formData, setFormData] = useState({
    reference: '',
    nom: '',
    prenom: '',
    entreprise: '',
    code_postal: '',
    vehicule_marque: '',
    vehicule_marque_autre: '',
    vehicule_modele: '',
    vehicule_modele_autre: '',
    vehicule_variante: '',
    vehicule_annee: '',
    reference_commodo: '',
    reference_serie: '',
    defauts_coches: [] as string[],
    defauts_texte: '',
    // Mode de prestation
    mode_prestation: '' as '' | 'envoi' | 'sur_place',
    mode_livraison: '' as '' | 'la_poste' | 'mondial_relay' | 'autre',
    envoi_urgent: false,
    sur_place_type: '' as '' | 'sur_rdv' | 'sans_rdv',
    rdv_date: '',
    rdv_heure: '',
    rdv_creneau: '' as '' | 'matin' | 'midi' | 'apres_midi' | 'soir',
  });

  // Mode édition pour client existant
  const [isEditing, setIsEditing] = useState(false);

  // Ratings fin d'appel
  const [ratings, setRatings] = useState({ communication: 0, interet: 0 });
  const [savedClientId, setSavedClientId] = useState<string | null>(null);
  const [doitRappeler, setDoitRappeler] = useState(false);
  const [raisonRappel, setRaisonRappel] = useState<'' | 'manque_infos' | 'rdv' | 'reflechir' | 'autre'>('');

  // Distance vers atelier
  const [distanceInfo, setDistanceInfo] = useState<{ distance: number; temps: string } | null>(null);
  const [loadingDistance, setLoadingDistance] = useState(false);

  // Variante détectée
  const [varianteDetectee, setVarianteDetectee] = useState<Variante | null>(null);

  // Historique et notes pour caller ID
  const [callHistory, setCallHistory] = useState<CallHistoryEntry[]>([]);
  const [phoneNote, setPhoneNote] = useState<PhoneNote | null>(null);
  const [quickNoteInput, setQuickNoteInput] = useState('');
  const [currentCallId, setCurrentCallId] = useState<string | null>(null);
  const [showSmsMenu, setShowSmsMenu] = useState(false);
  const [isDefaultDialer, setIsDefaultDialer] = useState(true);

  // Vérifier si Superia est le dialer par défaut
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      callComService.isDefaultDialer().then(setIsDefaultDialer);
    }
  }, []);

  const handleRequestDefaultDialer = async () => {
    try {
      await callComService.requestDefaultDialer();
      // Re-vérifier après un court délai
      setTimeout(async () => {
        const isDefault = await callComService.isDefaultDialer();
        setIsDefaultDialer(isDefault);
        if (isDefault) {
          toast({ title: "Audio activé", description: "Superia peut maintenant gérer le son." });
        }
      }, 2000);
    } catch (error) {
      console.error('Erreur requestDefaultDialer:', error);
    }
  };

  // Initialisation selon le mode
  useEffect(() => {
    if (phoneNumber) {
      // 💡 FIX VERROUILLAGE: Garder l'écran allumé pendant l'appel
      if (Capacitor.isNativePlatform()) {
        console.log('💡 FIX: Activation KeepScreenOn');
        CallManager.setKeepScreenOn({ enabled: true }).catch(e => console.error(e));
      }

      // Charger historique et notes pour ce numéro
      loadCallerIdData(phoneNumber);

      // Google Téléphone gère la sonnerie/décrochage
      // Superia se concentre sur l'identification client
      setCallStartTime(Date.now());
      trackCall(phoneNumber, 'incoming');
      analyzeCall();
    }

    // Cleanup: Libérer l'écran quand on quitte la page
    return () => {
      if (Capacitor.isNativePlatform()) {
        console.log('💤 FIX: Désactivation KeepScreenOn');
        CallManager.setKeepScreenOn({ enabled: false }).catch(e => console.error(e));
      }
    };
  }, [phoneNumber, mode]);

  // Écouter événements CALLCOM pour mise à jour automatique
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // Écouter tous les événements CALLCOM
    const unsubscribe = callComService.on('all', (event: CallEvent) => {
      console.log('📞 CALLCOM Event:', event);

      if (event.event === 'callStateChanged') {
        // Appel décroché automatiquement (STATE_ACTIVE = 4)
        if (event.state === CallState.ACTIVE && step === 'ringing') {
          console.log('📞 Appel décroché - passage en mode analyse');
          setCallStartTime(Date.now());
          trackCall(phoneNumber, 'incoming');
          analyzeCall();
        }
        // Appel terminé (STATE_DISCONNECTED = 7)
        if (event.state === CallState.DISCONNECTED) {
          console.log('📞 Appel terminé');
          // Aller au rating si pas déjà fait
          if (step !== 'rating' && existingClient) {
            setStep('rating');
          }
        }
      }

      if (event.event === 'audioStateChanged') {
        // Synchroniser l'état audio
        if (event.isMuted !== undefined) setMicMuted(event.isMuted);
        if (event.isSpeaker !== undefined) setSpeakerOn(event.isSpeaker);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [step, phoneNumber, existingClient]);

  // Charger données Caller ID
  const loadCallerIdData = (phone: string) => {
    const history = callHistoryService.getCallHistoryForNumber(phone);
    setCallHistory(history);
    console.log('📞 Historique chargé:', history.length, 'appels');

    const note = callHistoryService.getNoteForNumber(phone);
    setPhoneNote(note);
    if (note) {
      setQuickNoteInput(note.note);
      console.log('📝 Note existante:', note.note);
    }
  };

  // Enregistrer appel dans l'historique
  const trackCall = (phone: string, callType: 'incoming' | 'outgoing' | 'missed') => {
    const entry = callHistoryService.addCallEntry({
      phoneNumber: phone,
      timestamp: Date.now(),
      isClient: false, // Sera mis à jour si c'est un client
      callType
    });
    setCurrentCallId(entry.id);
  };

  // Sauvegarder une note rapide
  const saveQuickNote = () => {
    if (quickNoteInput.trim()) {
      const note = callHistoryService.saveNote(phoneNumber, quickNoteInput.trim());
      setPhoneNote(note);
      console.log('📝 Note sauvegardée');
      toast({
        title: "Note enregistrée",
        description: "La note rapide a été sauvegardée avec succès.",
      });
    }
  };

  // Timer durée d'appel
  useEffect(() => {
    if (callStartTime && step !== 'ringing') {
      const interval = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartTime) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [callStartTime, step]);

  // 🔥 Écouter les changements d'état d'appel (IDLE = appel terminé)
  useEffect(() => {
    let listenerHandle: { remove: () => void } | null = null;

    const setupListener = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          listenerHandle = await CallManager.addListener('callStateChanged', (event) => {
            console.log('📞 CallState Event:', event);

            if (event.state === 'idle') {
              // 🛡️ PROTECTION: Ignorer les événements idle qui arrivent trop tôt
              // Cela évite que des événements résiduels ne fassent disparaître la page
              const timeSincePageOpen = Date.now() - pageOpenTime;
              if (timeSincePageOpen < IDLE_PROTECTION_MS) {
                console.log(`⚠️ IDLE ignoré - page ouverte depuis ${timeSincePageOpen}ms (protection: ${IDLE_PROTECTION_MS}ms)`);
                return;
              }

              // Appel terminé (client a raccroché ou nous avons raccroché)
              console.log('📞 Appel terminé - Arrêt compteur');

              // 🔥 Arrêter le compteur de durée
              setCallStartTime(null);

              // Si on était en train de remplir le formulaire, proposer de continuer
              if (step === 'form' || step === 'existing') {
                // Garder la page ouverte pour finir la saisie
                console.log('📝 Formulaire en cours - Page maintenue');
              } else if (step === 'ringing') {
                // Appel refusé ou manqué pendant la sonnerie
                console.log('📞 Appel manqué/refusé - Affichage écran fin (pas de redirect)');
                setStep('rating');
              } else if (step === 'identify') {
                // Appel terminé avant qualification
                console.log('📞 Appel terminé (identify) - Affichage écran fin (pas de redirect)');
                setStep('rating');
              }
            } else if (event.state === 'offhook' && step === 'ringing') {
              // L'utilisateur a décroché depuis l'app native
              console.log('📞 Décroché (externe) - Passage au workflow');
              setCallStartTime(Date.now());
              analyzeCall();
            }
          });
          console.log('✅ Listener callStateChanged actif');
        } catch (error) {
          console.error('❌ Erreur setup listener:', error);
        }
      }
    };

    setupListener();

    return () => {
      if (listenerHandle) {
        listenerHandle.remove();
        console.log('🔇 Listener callStateChanged supprimé');
      }
    };
  }, [step, navigate]);

  // Initialiser formData quand client existant trouvé
  useEffect(() => {
    if (existingClient) {
      // Parser les défauts depuis les notes si présents
      const defautsFromNotes: string[] = [];
      let defautsTexte = '';
      let refCommodo = '';
      if (existingClient.notes) {
        const defautsMatch = existingClient.notes.match(/Défauts:\s*([^|]+)/);
        if (defautsMatch) {
          defautsFromNotes.push(...defautsMatch[1].split(',').map(d => d.trim()).filter(d => DEFAUTS_COURANTS.includes(d)));
          const autresDefauts = defautsMatch[1].split(',').map(d => d.trim()).filter(d => !DEFAUTS_COURANTS.includes(d));
          if (autresDefauts.length > 0) defautsTexte = autresDefauts.join(', ');
        }
        const commodoMatch = existingClient.notes.match(/Commodo:\s*([^|]+)/);
        if (commodoMatch) refCommodo = commodoMatch[1].trim();
      }

      // Parser le modèle pour extraire variante si présent
      const modeleParts = existingClient.vehicule_modele?.split(' ') || [];
      const modeleBase = modeleParts[0] || '';
      const varianteFromModele = modeleParts.slice(1).join(' ') || '';

      // Utiliser formData pour client existant aussi
      setFormData({
        reference: existingClient.nom || '',
        nom: existingClient.prenom || '',
        prenom: '',
        entreprise: '',
        code_postal: existingClient.adresse_code_postal || '',
        vehicule_marque: existingClient.vehicule_marque || '',
        vehicule_marque_autre: '',
        vehicule_modele: modeleBase,
        vehicule_modele_autre: '',
        vehicule_variante: varianteFromModele,
        vehicule_annee: existingClient.vehicule_annee?.toString() || '',
        reference_commodo: refCommodo,
        defauts_coches: defautsFromNotes,
        defauts_texte: defautsTexte,
      });
    }
  }, [existingClient]);

  // Prochaine référence disponible
  const [nextAvailableRef, setNextAvailableRef] = useState<string>('');

  // Charger la prochaine référence quand on commence à éditer
  useEffect(() => {
    if (isEditing) {
      getNextClientReference().then(ref => setNextAvailableRef(ref));
    }
  }, [isEditing]);

  // === FONCTIONS CALLER ID ===

  // Ouvrir Google Maps avec itinéraire
  const openGoogleMaps = (codePostal: string) => {
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(ATELIER_ADDRESS)}&destination=${encodeURIComponent(codePostal + ", France")}&travelmode=driving`;
    window.open(mapsUrl, '_blank');
    console.log('🗺️ Ouverture Google Maps:', mapsUrl);
  };

  // Recherche Google du numéro
  const searchGooglePhone = (phone: string) => {
    const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(phone)}`;
    window.open(googleUrl, '_blank');
  };

  // Recherche Pages Jaunes
  const searchPagesJaunes = (phone: string) => {
    const pjUrl = `https://www.pagesjaunes.fr/recherche/inverse?quoiqui=${encodeURIComponent(phone)}`;
    window.open(pjUrl, '_blank');
  };

  // Recherche Société.com (pour entreprises)
  const searchSociete = (phone: string) => {
    const societeUrl = `https://www.societe.com/cgi-bin/search?champs=${encodeURIComponent(phone)}`;
    window.open(societeUrl, '_blank');
  };

  // Analyse rapide du numéro (mode ringing)
  const analyzePhoneOnly = async () => {
    try {
      const normalized = phoneNumber.replace(/[\s\-\(\)\.]/g, '');
      const analysis = await spamService.analyzePhone(normalized, false);
      setPhoneAnalysis(analysis);
    } catch (error) {
      console.error('Erreur analyse:', error);
    }
  };

  // Analyse complète (mode offhook)
  const analyzeCall = async () => {
    setStep('loading');
    try {
      const normalized = phoneNumber.replace(/[\s\-\(\)\.]/g, '');

      // Vérifier si numéro bloqué → afficher avertissement spam direct
      try {
        const isBlocked = await blockedNumbersService.isBlocked(normalized);
        if (isBlocked) {
          console.log('🚫 Numéro bloqué détecté:', normalized);
          const analysis = await spamService.analyzePhone(normalized, false);
          setPhoneAnalysis({ ...analysis, isSpam: true, spamScore: 1.0, callerType: 'spam' as const });
          setStep('identify');
          return;
        }
      } catch (blockErr) {
        console.warn('⚠️ Erreur vérification blocage:', blockErr);
      }

      // Identification automatique via IA (Supabase + Google Contacts)
      console.log('🤖 Identification automatique IA en cours...');
      const identification = await aiCallAnalysisService.identifyCaller(normalized);
      
      console.log('🤖 Résultat identification:', identification);

      // Si client identifié
      if (identification.type === 'client' && identification.clientId) {
        const client = await clientService.getById(identification.clientId);
        if (client) {
          setExistingClient(client);
          
          // 💡 AUTOMATISATION CODE POSTAL: Calculer distance direct si CP présent
          if (client.adresse_code_postal && client.adresse_code_postal.length === 5) {
            console.log('📍 Client identifié avec CP:', client.adresse_code_postal, '- Calcul trajet auto...');
            calculateDistance(client.adresse_code_postal);
          }
          
          setStep('existing');
          return;
        }
      }

      // Analyse SPAM classique en parallèle
      const analysis = await spamService.analyzePhone(normalized, false);
      setPhoneAnalysis(analysis);

      // Préparer référence
      const nextRef = await getNextClientReference();
      
      // Pré-remplir avec les infos trouvées (ex: Google Contacts)
      setFormData(prev => ({ 
        ...prev, 
        reference: nextRef,
        // Si nom trouvé dans Google Contacts, le mettre dans prenom (champ libre)
        prenom: identification.clientNom || prev.prenom 
      }));

      setStep('identify');
    } catch (error) {
      console.error('Erreur analyse:', error);
      setStep('identify');
    }
  };

  // Générer prochaine référence
  const getNextClientReference = async (): Promise<string> => {
    try {
      // Récupérer TOUS les clients pour trouver le max COM
      const clients = await clientService.getAll(1, 10000);
      let maxNum = 0;
      
      if (clients && clients.length > 0) {
        clients.forEach(c => {
          // Chercher UNIQUEMENT dans le nom pour la référence COM XXXX
          // Regex stricte : "Com " suivi de 1 à 4 chiffres
          const match = c.nom?.match(/^Com\s+(\d{1,4})$/i);
          if (match) {
            const num = parseInt(match[1]);
            // On limite à 5000 pour ignorer les données aberrantes comme les numéros de téléphone
            if (num > maxNum && num < 5000) {
              maxNum = num;
            }
          }
        });
      }
      
      // Fallback si rien n'est trouvé ou si on est en dessous de la dernière référence connue
      // Jo a mentionné vouloir COM 4165
      if (maxNum < 4164) maxNum = 4164;
      
      const nextRef = `Com ${maxNum + 1}`;
      console.log(`📋 Prochaine référence client: ${nextRef} (max trouvé: ${maxNum})`);
      return nextRef;
    } catch (error) {
      console.error('❌ Erreur calcul référence:', error);
      return `Com 4165`;
    }
  };

  // Modèles disponibles
  const modelesDisponibles = useMemo(() => {
    if (!formData.vehicule_marque || formData.vehicule_marque === 'Autre') return [];
    const modeles = getModelesPourMarque(formData.vehicule_marque);
    console.log('📋 Modèles pour', formData.vehicule_marque, ':', modeles);
    return modeles;
  }, [formData.vehicule_marque]);

  // Variantes disponibles
  const variantesDisponibles = useMemo(() => {
    if (!formData.vehicule_marque || !formData.vehicule_modele) return [];
    return getVariantesPourModele(formData.vehicule_marque, formData.vehicule_modele);
  }, [formData.vehicule_marque, formData.vehicule_modele]);

  // Années disponibles - filtré par variante si sélectionnée
  const anneesDisponibles = useMemo(() => {
    if (!formData.vehicule_marque || !formData.vehicule_modele) {
      const currentYear = new Date().getFullYear();
      return Array.from({ length: 40 }, (_, i) => currentYear + 1 - i);
    }

    // Si une variante est sélectionnée, filtrer les années selon cette variante
    if (formData.vehicule_variante && variantesDisponibles.length > 0) {
      const variante = variantesDisponibles.find(v => v.nom === formData.vehicule_variante);
      if (variante && variante.annees) {
        // Parser "2001-2008" ou "2008-2015" etc.
        const match = variante.annees.match(/(\d{4})-(\d{4})/);
        if (match) {
          const startYear = parseInt(match[1]);
          const endYear = parseInt(match[2]);
          const years: number[] = [];
          for (let y = endYear; y >= startYear; y--) {
            years.push(y);
          }
          return years;
        }
      }
    }

    return getAnneesPourModele(formData.vehicule_marque, formData.vehicule_modele);
  }, [formData.vehicule_marque, formData.vehicule_modele, formData.vehicule_variante, variantesDisponibles]);

  // Période du modèle
  const periodeModele = useMemo(() => {
    if (!formData.vehicule_marque || !formData.vehicule_modele) return '';
    return getPeriodePourModele(formData.vehicule_marque, formData.vehicule_modele);
  }, [formData.vehicule_marque, formData.vehicule_modele]);

  // Détecter variante par année
  useEffect(() => {
    if (formData.vehicule_marque && formData.vehicule_modele && formData.vehicule_annee) {
      const annee = parseInt(formData.vehicule_annee);
      const variante = trouverVarianteParAnnee(formData.vehicule_marque, formData.vehicule_modele, annee);
      if (variante) {
        setVarianteDetectee(variante);
        setFormData(prev => ({
          ...prev,
          vehicule_variante: variante.nom,
          reference_commodo: variante.commodo
        }));
      } else {
        setVarianteDetectee(null);
      }
    } else {
      setVarianteDetectee(null);
    }
  }, [formData.vehicule_annee, formData.vehicule_marque, formData.vehicule_modele]);

  // Sélection manuelle variante
  useEffect(() => {
    if (formData.vehicule_variante && variantesDisponibles.length > 0) {
      const variante = variantesDisponibles.find(v => v.nom === formData.vehicule_variante);
      if (variante) {
        setFormData(prev => ({ ...prev, reference_commodo: variante.commodo }));
      }
    }
  }, [formData.vehicule_variante, variantesDisponibles]);

  // Calcul distance
  useEffect(() => {
    if (formData.code_postal.length === 5) {
      calculateDistance(formData.code_postal);
    } else {
      setDistanceInfo(null);
    }
  }, [formData.code_postal]);

  // Coordonnées de l'atelier (Bourg-des-Comptes)
  const ATELIER_LAT = 47.9333;
  const ATELIER_LON = -1.7500;
  const ATELIER_ADDRESS = "9Ter les Noës, 35890 Bourg-des-Comptes";

  // Coordonnées du client (pour ouvrir Maps)
  const [clientCoords, setClientCoords] = useState<{ lat: number; lon: number } | null>(null);

  const calculateDistance = async (codePostal: string) => {
    setLoadingDistance(true);
    try {
      // Étape 1: Obtenir coordonnées du code postal via API gouvernement
      const geoResponse = await fetch(`https://geo.api.gouv.fr/communes?codePostal=${codePostal}&fields=centre`);
      const geoData = await geoResponse.json();

      if (!geoData || geoData.length === 0 || !geoData[0].centre) {
        setDistanceInfo(null);
        setClientCoords(null);
        setLoadingDistance(false);
        return;
      }

      const clientLon = geoData[0].centre.coordinates[0];
      const clientLat = geoData[0].centre.coordinates[1];
      setClientCoords({ lat: clientLat, lon: clientLon });

      // Étape 2: Appeler IGN Routing API pour distance/temps réels
      try {
        const ignUrl = `https://data.geopf.fr/navigation/itineraire?resource=bdtopo-valhalla&profile=car&start=${ATELIER_LON},${ATELIER_LAT}&end=${clientLon},${clientLat}`;
        console.log('🗺️ IGN API URL:', ignUrl);

        const ignResponse = await fetch(ignUrl);
        const ignData = await ignResponse.json();

        if (ignData && ignData.features && ignData.features.length > 0) {
          const properties = ignData.features[0].properties;
          const distanceMeters = properties.distance; // en mètres
          const durationSeconds = properties.duration; // en secondes

          const distanceKm = Math.round(distanceMeters / 1000);
          const durationMinutes = Math.round(durationSeconds / 60);

          const heures = Math.floor(durationMinutes / 60);
          const minutes = durationMinutes % 60;
          const temps = heures > 0 ? `${heures}h${minutes.toString().padStart(2, '0')}` : `${minutes} min`;

          console.log('✅ IGN Routing:', distanceKm, 'km,', temps);
          setDistanceInfo({ distance: distanceKm, temps });
          setLoadingDistance(false);
          return;
        }
      } catch (ignError) {
        console.warn('⚠️ IGN API indisponible, fallback approximation:', ignError);
      }

      // Fallback: Calcul approximatif si IGN échoue
      const R = 6371;
      const dLat = (clientLat - ATELIER_LAT) * Math.PI / 180;
      const dLon = (clientLon - ATELIER_LON) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(ATELIER_LAT * Math.PI / 180) * Math.cos(clientLat * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distanceVolOiseau = R * c;
      const distanceRoute = Math.round(distanceVolOiseau * 1.3);
      const tempsMinutes = Math.round(distanceRoute / 70 * 60);
      const heures = Math.floor(tempsMinutes / 60);
      const minutes = tempsMinutes % 60;
      const temps = heures > 0 ? `${heures}h${minutes.toString().padStart(2, '0')}` : `${minutes} min`;
      console.log('📍 Fallback approximation:', distanceRoute, 'km,', temps);
      setDistanceInfo({ distance: distanceRoute, temps });
    } catch (error) {
      console.error('❌ Erreur calcul distance:', error);
      setDistanceInfo(null);
      setClientCoords(null);
    }
    setLoadingDistance(false);
  };

  // === CONTRÔLES D'APPEL (CALLCOM + fallback CallManager) ===

  const handleAnswer = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        // Utiliser CALLCOM en priorité
        const success = await callComService.answerCall();
        console.log('📞 CALLCOM Décroché:', success);
        if (success) {
          setCallStartTime(Date.now());
          analyzeCall();
        } else {
          // Fallback CallManager
          const result = await CallManager.answerCall();
          console.log('📞 CallManager Décroché:', result);
          if (result.success) {
            setCallStartTime(Date.now());
            analyzeCall();
          }
        }
      }
    } catch (error) {
      console.error('Erreur décrocher:', error);
    }
  };

  const handleReject = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        // Utiliser CALLCOM en priorité
        const success = await callComService.rejectCall();
        console.log('📞 CALLCOM Refusé:', success);
        if (!success) {
          await CallManager.endCall();
        }
      }
      setStep('rating');
    } catch (error) {
      console.error('Erreur refuser:', error);
      setStep('rating');
    }
  };

  const handleEndCall = async () => {
    try {
      console.log('📞 Tentative raccrochage via CALLCOM...');
      if (Capacitor.isNativePlatform()) {
        // Utiliser CALLCOM en priorité
        const success = await callComService.hangupCall();
        console.log('📞 CALLCOM hangup:', success);
        if (!success) {
          // Fallback CallManager
          const result = await CallManager.endCall();
          console.log('📞 CallManager endCall:', result);
        }
      }
    } catch (error) {
      console.error('❌ Erreur raccrocher:', error);
    }
  };

  const toggleSpeaker = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        // Utiliser CALLCOM qui est maintenant un InCallService réactivé
        const success = await callComService.toggleSpeaker();
        
        if (success) {
          setSpeakerOn(!speakerOn);
          toast({
            title: !speakerOn ? "Haut-parleur activé" : "Haut-parleur désactivé",
            duration: 1000,
          });
        } else {
          // Si échec, c'est probablement un problème de rôle Dialer
          toast({
            title: "Action impossible",
            description: "Superia doit être l'app d'appel par défaut pour gérer le son.",
            variant: "destructive"
          });
        }
      } else {
        setSpeakerOn(!speakerOn);
      }
    } catch (error) {
      console.error('Erreur haut-parleur:', error);
    }
  };

  const toggleMic = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const success = await callComService.toggleMute();
        
        if (success) {
          setMicMuted(!micMuted);
          toast({
            title: !micMuted ? "Micro coupé" : "Micro activé",
            duration: 1000,
          });
        } else {
          toast({
            title: "Action impossible",
            description: "Autorisez Superia comme app d'appel par défaut.",
            variant: "destructive"
          });
        }
      } else {
        setMicMuted(!micMuted);
      }
    } catch (error) {
      console.error('Erreur micro:', error);
    }
  };

  // === HANDLERS ===

  const handleNewClient = () => setStep('form');
  const handleNotClient = () => navigate(-1); // Pas client → fermer
  const handleSpam = async () => {
    try {
      // 1. Enregistrer comme spam
      await spamService.addSpam(phoneNumber, undefined, 'Marqué manuellement');
      console.log('🚫 Spam enregistré:', phoneNumber);

      // 2. Bloquer le numéro définitivement
      const alreadyBlocked = await blockedNumbersService.isBlocked(phoneNumber);
      if (!alreadyBlocked) {
        await blockedNumbersService.blockNumber({
          telephone: phoneNumber,
          raison: 'Marqué comme spam manuellement',
          type_menace: 'spam',
          source: 'manual',
        });
        console.log('🔒 Numéro bloqué définitivement:', phoneNumber);
      }
    } catch (error) {
      console.error('❌ Erreur blocage spam:', error);
    }
    navigate(-1); // Fermer dans tous les cas
  };

  const handleSaveClient = async () => {
    if (isSaving) return;
    setIsSaving(true);
    
    try {
      console.log('📝 Sauvegarde nouveau client...');
      const notesParts: string[] = [];
      if (formData.reference_commodo) {
        let comRef = `Commodo: ${formData.reference_commodo}`;
        if (formData.reference_serie) comRef += ` (${formData.reference_serie})`;
        notesParts.push(comRef);
      }
      if (formData.vehicule_variante) notesParts.push(`Version: ${formData.vehicule_variante}`);
      if (formData.defauts_coches.length > 0) notesParts.push(`Défauts: ${formData.defauts_coches.join(', ')}`);
      if (formData.defauts_texte) notesParts.push(`Autres: ${formData.defauts_texte}`);
      if (formData.entreprise) notesParts.push(`Entreprise: ${formData.entreprise}`);

      // Mode de prestation
      if (formData.mode_prestation) {
        let prestationStr = formData.mode_prestation === 'envoi' ? 'Envoi' : 'Sur place';
        if (formData.mode_prestation === 'envoi') {
          if (formData.mode_livraison) {
            const livraisonLabel = formData.mode_livraison === 'la_poste' ? 'La Poste' :
              formData.mode_livraison === 'mondial_relay' ? 'Mondial Relay' : 'Autre';
            prestationStr += ` (${livraisonLabel})`;
          }
          if (formData.envoi_urgent) prestationStr += ' URGENT';
        } else if (formData.mode_prestation === 'sur_place') {
          prestationStr += formData.sur_place_type === 'sur_rdv' ? ' sur RDV' : ' sans RDV';
          if (formData.rdv_date) prestationStr += ` ${new Date(formData.rdv_date).toLocaleDateString('fr-FR')}`;
          if (formData.rdv_heure) prestationStr += ` ${formData.rdv_heure}`;
          if (formData.rdv_creneau) {
            const creneauLabel = formData.rdv_creneau === 'matin' ? 'Matin' :
              formData.rdv_creneau === 'midi' ? 'Midi' :
                formData.rdv_creneau === 'apres_midi' ? 'Après-midi' : 'Soir';
            prestationStr += ` (${creneauLabel})`;
          }
        }
        notesParts.push(`Prestation: ${prestationStr}`);
      }

      const marqueFinal = formData.vehicule_marque === 'Autre' ? formData.vehicule_marque_autre : formData.vehicule_marque;
      let modeleFinal = '';
      if (formData.vehicule_marque === 'Autre') {
        modeleFinal = formData.vehicule_modele_autre;
      } else if (formData.vehicule_modele === 'Autre') {
        modeleFinal = formData.vehicule_modele_autre;
      } else if (formData.vehicule_modele) {
        modeleFinal = `${formData.vehicule_modele}${formData.vehicule_variante ? ' ' + formData.vehicule_variante : ''}`;
      }

      const newClient = await clientService.create({
        nom: formData.reference,
        prenom: formData.nom || formData.prenom || undefined,
        telephone: phoneNumber,
        adresse_code_postal: formData.code_postal || undefined,
        vehicule_marque: marqueFinal || undefined,
        vehicule_modele: modeleFinal || undefined,
        vehicule_annee: formData.vehicule_annee ? parseInt(formData.vehicule_annee) : undefined,
        vehicule_phase: formData.vehicule_variante || undefined,
        notes: notesParts.length > 0 ? notesParts.join(' | ') : undefined,
        pannes_frequentes: formData.defauts_coches.length > 0 ? formData.defauts_coches : undefined,
      });

      await spamService.recordCall(phoneNumber.replace(/[\s\-\(\)\.]/g, ''));

      if (newClient?.id) {
        console.log('✅ Client créé avec succès:', newClient.id);
        setSavedClientId(newClient.id);
        toast({
          title: "Client enregistré",
          description: `La fiche ${formData.reference} a été créée avec succès.`,
        });
        setStep('rating');
      } else {
        throw new Error('Échec de création en base');
      }
    } catch (error: unknown) {
      console.error('❌ Erreur création client:', error);
      // Tenter de notifier l'utilisateur via une alerte ou un toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveRatings = async () => {
    try {
      if (savedClientId && (ratings.communication > 0 || ratings.interet > 0 || doitRappeler)) {
        const client = await clientService.getById(savedClientId);

        // Construire la note de l'appel
        const noteParts: string[] = [];
        noteParts.push(`[Appel ${new Date().toLocaleDateString('fr-FR')}]`);

        if (ratings.communication > 0 || ratings.interet > 0) {
          noteParts.push(`Communication: ${ratings.communication}/3, Intérêt: ${ratings.interet}/3`);
        }

        // Ajouter "doit rappeler" avec raison
        if (doitRappeler) {
          const raisonLabel = raisonRappel === 'manque_infos' ? "Manque d'infos" :
            raisonRappel === 'rdv' ? 'RDV' :
              raisonRappel === 'reflechir' ? 'Réfléchir' :
                raisonRappel === 'autre' ? 'Autre' : '';
          noteParts.push(`DOIT RAPPELER${raisonLabel ? ` (${raisonLabel})` : ''}`);
        }

        const ratingNote = noteParts.join(' ');

        const updateData: Record<string, unknown> = {
          notes: client?.notes ? `${client.notes} | ${ratingNote}` : ratingNote,
        };

        // Mettre à jour le statut si l'intérêt est élevé
        if (ratings.interet >= 3) {
          updateData.statut = 'interessant';
        }

        await clientService.update(savedClientId, updateData);
      }
    } catch (error) {
      console.error('Erreur sauvegarde ratings:', error);
    }
    // On ne redirige pas, on laisse l'utilisateur cliquer sur "Terminer"
  };

  const handleSaveExistingClient = async () => {
    if (!existingClient?.id || isSaving) return;
    setIsSaving(true);
    
    try {
      console.log('📝 Mise à jour client existant:', existingClient.id);
      // Construire les notes (même logique que handleSaveClient)
      const notesParts: string[] = [];
      if (formData.reference_commodo) {
        let comRef = `Commodo: ${formData.reference_commodo}`;
        if (formData.reference_serie) comRef += ` (${formData.reference_serie})`;
        notesParts.push(comRef);
      }
      if (formData.vehicule_variante) notesParts.push(`Version: ${formData.vehicule_variante}`);
      if (formData.defauts_coches.length > 0) notesParts.push(`Défauts: ${formData.defauts_coches.join(', ')}`);
      if (formData.defauts_texte) notesParts.push(`Autres: ${formData.defauts_texte}`);
      if (formData.entreprise) notesParts.push(`Entreprise: ${formData.entreprise}`);

      // Mode de prestation
      if (formData.mode_prestation) {
        let prestationStr = formData.mode_prestation === 'envoi' ? 'Envoi' : 'Sur place';
        if (formData.mode_prestation === 'envoi') {
          if (formData.mode_livraison) {
            const livraisonLabel = formData.mode_livraison === 'la_poste' ? 'La Poste' :
              formData.mode_livraison === 'mondial_relay' ? 'Mondial Relay' : 'Autre';
            prestationStr += ` (${livraisonLabel})`;
          }
          if (formData.envoi_urgent) prestationStr += ' URGENT';
        } else if (formData.mode_prestation === 'sur_place') {
          prestationStr += formData.sur_place_type === 'sur_rdv' ? ' sur RDV' : ' sans RDV';
          if (formData.rdv_date) prestationStr += ` ${new Date(formData.rdv_date).toLocaleDateString('fr-FR')}`;
          if (formData.rdv_heure) prestationStr += ` ${formData.rdv_heure}`;
          if (formData.rdv_creneau) {
            const creneauLabel = formData.rdv_creneau === 'matin' ? 'Matin' :
              formData.rdv_creneau === 'midi' ? 'Midi' :
                formData.rdv_creneau === 'apres_midi' ? 'Après-midi' : 'Soir';
            prestationStr += ` (${creneauLabel})`;
          }
        }
        notesParts.push(`Prestation: ${prestationStr}`);
      }

      // Construire marque et modèle
      const marqueFinal = formData.vehicule_marque === 'Autre' ? formData.vehicule_marque_autre : formData.vehicule_marque;
      let modeleFinal = '';
      if (formData.vehicule_marque === 'Autre') {
        modeleFinal = formData.vehicule_modele_autre;
      } else if (formData.vehicule_modele === 'Autre') {
        modeleFinal = formData.vehicule_modele_autre;
      } else if (formData.vehicule_modele) {
        modeleFinal = `${formData.vehicule_modele}${formData.vehicule_variante ? ' ' + formData.vehicule_variante : ''}`;
      }

      // Fusionner défauts existants avec les nouveaux
      const existingDefauts: string[] = existingClient.pannes_frequentes ?? [];
      const mergedDefauts = Array.from(new Set([...existingDefauts, ...formData.defauts_coches]));

      const updatePayload: Record<string, unknown> = {
        nom: formData.reference || undefined,
        prenom: formData.nom || undefined,
        adresse_code_postal: formData.code_postal || undefined,
        vehicule_marque: marqueFinal || undefined,
        vehicule_modele: modeleFinal || undefined,
        vehicule_annee: formData.vehicule_annee ? parseInt(formData.vehicule_annee) : undefined,
        vehicule_phase: formData.vehicule_variante || undefined,
        notes: notesParts.length > 0 ? (existingClient.notes ? `${existingClient.notes} | ${notesParts.join(' | ')}` : notesParts.join(' | ')) : undefined,
        nombre_interventions: (existingClient.nombre_interventions || 0) + 1,
      };

      if (mergedDefauts.length > 0) {
        updatePayload.pannes_frequentes = mergedDefauts;
      }

      const { data, error } = await supabase
        .from('clients')
        .update(updatePayload)
        .eq('id', existingClient.id)
        .select()
        .single();

      if (error) throw error;

      console.log('✅ Client mis à jour avec succès');
      toast({
        title: "Fiche mise à jour",
        description: "Les modifications ont été enregistrées.",
      });
      setIsEditing(false);
      if (data) setExistingClient(data as Client);
      
    } catch (error: unknown) {
      console.error('❌ Erreur mise à jour client:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    navigate(-1);
  };

  const toggleDefaut = (defaut: string) => {
    setFormData(prev => {
      let newDefauts = [...prev.defauts_coches];
      
      if (newDefauts.includes(defaut)) {
        // Décocher
        newDefauts = newDefauts.filter(d => d !== defaut);
        // Si c'est un bouton principal (AntiB, Eg, Lg, Ajout), décocher aussi les sous-options
        if (['AntiB', 'Eg', 'Lg', 'Ajout'].includes(defaut)) {
          newDefauts = newDefauts.filter(d => !d.startsWith(defaut + ' '));
        }
      } else {
        // Cocher
        newDefauts.push(defaut);
      }
      
      return { ...prev, defauts_coches: newDefauts };
    });
  };

  // Format durée appel
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // === BARRE DE CONTRÔLES D'APPEL ===
  
  const toggleNote = () => {
    if (existingClient) {
      setIsEditing(!isEditing);
    } else {
      // Basculer entre le formulaire et l'écran d'identification
      if (step === 'form') setStep('identify');
      else setStep('form');
    }
  };

  const handleSendSMS = (templateId: string) => {
    let message = "";
    const clientName = formData.nom || (existingClient?.prenom) || "Monsieur";
    const vehicule = `${formData.vehicule_marque} ${formData.vehicule_modele}`.trim() || "votre commodo";
    
    // --- CALCUL DU PRIX ET GARANTIE ---
    const year = formData.vehicule_annee ? parseInt(formData.vehicule_annee) : 0;
    // Base selon l'année
    let basePrix = (year >= 2013) ? 220 : 170;
    
    // Suppléments options @ (Auto) ou ESP
    if (formData.defauts_coches.includes('@') || formData.defauts_coches.includes('ESP') || formData.defauts_coches.includes('@~')) {
      basePrix += 40;
    }
    
    // Prestation et Frais
    let fraisSupp = 0;
    let garantie = "6 mois";
    
    if (formData.mode_prestation === 'envoi') {
      fraisSupp = 10; // Expédition
    } else if (formData.mode_prestation === 'sur_place') {
      fraisSupp = 50; // Main d'œuvre / Intervention
      garantie = "24 mois";
      // Déplacement 1€/km mini 30€
      if (distanceInfo) {
        fraisSupp += Math.max(30, distanceInfo.distance);
      }
    }
    
    const prixFinal = (basePrix + fraisSupp).toString();
    const dateStr = formData.rdv_date ? new Date(formData.rdv_date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : "[DATE]";
    const heure = formData.rdv_heure || "[HEURE]";

    const templates: Record<string, string> = {
      'chercher_ref': `Bonjour, pour trouver votre commodo il nous faut la référence à 8 chiffres et 2 lettres, vous pouvez l'apercevoir sur votre commodo en enlevant la garniture fixé avec 2 ou 3 vises torx T20 sous le volant.
Contactez nous par téléphone si vous avez une question.
 Nous sommes à votre disposition : Du lundi au vendredi De 9h à 19h
Bien cordialement, Johann DANIAUX Électro Services 35 06 52 87 67 84`,

      'pas_stock_reparation': `Bonjour, votre référence n'est pas en stock, par contre nous pouvons réparer votre commodo.
Quel est le(s) problème(s) de votre commodo ?
 Nous sommes à votre disposition : Du lundi au vendredi De 9h à 19h
Bien cordialement, Électro Services 35 06 52 87 67 84`,

      'nouvelle_vie': `Bonjour, votre référence n'est pas en stock, par contre nous pouvons redonner une nouvelle vie à votre commodo en remplacent les pièces usées par des neuves pour réparer vos commandes de clignotants et airbag pour de bon. 
Appelez nous pour plus d'information sur les différentes possibilités de réparation, leurs taris, les délais de réparation et nos garanties.
 Nous sommes à votre disposition : Du lundi au vendredi De 9h à 19h
Bien cordialement, Électro Services 35 06 52 87 67 84`,

      'rappel_besoins': `Bonjour, merci pour votre message. Je serai heureux de pouvoir en discuter avec vous au téléphone afin de vous proposer une solution adapté à vos besoins. 
 Nous sommes à votre disposition : Du lundi au vendredi De 9h à 19h
Bien cordialement, Johann DANIAUX Électro Services 35 06 52 87 67 84`,

      'annonce_interet': `Bonjour,
 Nous sommes ravis que notre annonce vous intéresse !
Pour toute question concernant les COM2000, nos prestations, nos tarifs, nos délais d'intervention ou nos garanties, appelez-nous, nous serons heureux de vous renseigner et de répondre à vos besoins.
 Nous sommes à votre disposition : Du lundi au vendredi De 9h à 19h
Bien cordialement,
Électro Services 35 06 52 87 67 84`,

      'habitude_pannes': `Nous avons l'habitude de ces pannes, nous redonnons une nouvelle vie à votre commodo en remplacent les pièces usées par des neuves pour réparer vos commandes de clignotants et airbag pour de bon. 
Appelez nous pour plus d'information sur les différentes possibilités de réparation, leurs taris, les délais de réparation et nos garanties.
 Nous sommes à votre disposition : Du lundi au vendredi De 9h à 19h
Bien cordialement, Électro Services 35 06 52 87 67 84`,

      'adresse_maps': `Bonjour,
Pour la réparation de votre commodo, voici notre adresse :
📍 9 Ter Les Noës 35890 Bourg-des-Comptes
Pour vous donner un aperçu du sérieux et de la qualité de notre entreprise, nous vous invitons à consulter les avis de nos clients.
N’hésitez pas à revenir vers nous pour convenir d’un rendez-vous.
 Nous sommes à votre disposition : Du lundi au vendredi, de 9h à 19h.
Bonne journée !
Bien cordialement, Johann DANIAUX Électro Services 35 06 52 87 67 84
https://maps.app.goo.gl/PDtmUuBdZ5xi3MvJ9`,

      'confirmation_rdv': `Bonjour,
Pour la réparation de votre commodo, je vous confirme notre rendez-vous pour :
📅 ${dateStr} à ${heure} Adresse : 9 Ter Les Noës 35890 Bourg-des-Comptes
Bonne journée !
Bien cordialement, Johann DANIAUX Électro Services 35
https://maps.app.goo.gl/PDtmUuBdZ5xi3MvJ9`,

      'coordonnees_envoi': `📦 Bonjour, pour la réparation et l'envoi de votre commodo, voici nos coordonnées :
Électro Services 35 9 Ter Les Noës 35890 Bourg-des-Comptes electroservices35@gmail.com
Veuillez accompagner au commodo votre règlement de ${prixFinal} € (virement bancaire possible).
Merci de préciser dans le colis : _ Le(s) problème(s) rencontré(s) _ Votre nom et prénom _ Numéro de téléphone _ Adresse e-mail _ Adresse postale _ Adresse de retour si vous préférez en Point Relais
Merci de nous confirmer par SMS lorsque le colis est prêt à être expédié. Suite à la réparation, vous bénéficierez d'une garantie de ${garantie}.
Bien cordialement, Johann DANIAUX Électro Services 35`,

      'reception_notee': `😉👍 Très bien, nous avons bien noté votre envoi, merci pour votre confiance. 
Nous nous occuperons de votre commodo dès sa réception.
Cordialement Électro Services 35`,

      'repare_suivi': `Bonjour, votre commodo à été réparer avec succès ✅.
Vous pouvez suivre votre colis avec ce numéro : 
[NUMERO_SUIVI]
Nous vous remercions pour votre confiance et nous vous souhaitons une bonne réception et un bon remontage.
Bien cordialement Johann DANIAUX Électro Services 35`,

      'repare_attente_paiement': `Bonjour,
Bonne nouvelle, la réparation de votre commodo a été effectuée avec succès .  
Sauf erreur de notre part, nous n’avons pas encore reçu votre règlement.  Dès sa réception, nous procéderons immédiatement à l’expédition de votre colis.  
Cordialement, Johann Électro Services 35`,

      'suivi_satisfaction': `Bonjour, Nous espérons que la réparation de votre commodo répond parfaitement à vos attentes ! 😊
 Un petit message pour nous assurer que tout est en ordre de votre côté : Réception : Avez-vous bien reçu le colis ? Montage : Le commodo est-il installé et fonctionnel sur le véhicule ? Service : Êtes-vous satisfait de notre prestation ?
Si vous avez la moindre question ou besoin de conseils pour le montage, nous restons à votre entière disposition.
Bien cordialement, Johann Électro Services 35`,

      'avis_google': `J'ai pris plaisir à vous avoir rencontré et dépanné aujourd'hui. 
Si vous avez été satisfait du service, un avis 5 ⭐ serait grandement apprécié. Cela aiderait à rassurer de futurs clients et à faire connaître davantage Électro Services 35.
Voici le lien direct : https://maps.app.goo.gl/PDtmUuBdZ5xi3MvJ9
Merci encore pour votre confiance !
Cordialement, Johann  Électro Services 35`,

      'rib_iban': `FR7628233000011420462329413
Voici le RIB pour votre règlement de ${prixFinal}€ par virement.
Cordialement Johann DANIAUX  Électro Services 35`,

      'photos_technique': `Bonjour, Serait-il possible d'avoir les photos de vos connections et connecteurs, s'il vous plaît. Et une fois que tout est correctement connecté, quels informations exact de défaut(s) avez-vous à la valise sur le calculateur d'airbag ?
Bien cordialement Johann Électro Services 35`
    };

    message = templates[templateId] || "";

    const encodedMessage = encodeURIComponent(message);
    const smsUrl = `sms:${phoneNumber}?body=${encodedMessage}`;
    window.open(smsUrl, '_blank');
    
    toast({
      title: "SMS préparé",
      description: "L'application de messagerie va s'ouvrir.",
    });
  };

  const CallControls = () => {
    const [smsCategory, setSmsCategory] = useState<'all' | 'init' | 'rdv' | 'colis' | 'suivi'>('all');

    return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-800 border-t border-slate-700 p-3 flex items-center justify-around z-50 safe-area-bottom">
      {/* Menu SMS flottant étendu */}
      {showSmsMenu && (
        <div className="absolute bottom-20 left-4 right-4 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 flex flex-col gap-3 animate-in slide-in-from-bottom-2 max-h-[70vh] overflow-y-auto">
          <div className="flex justify-between items-center border-b border-slate-700 pb-2 mb-1">
            <span className="text-white font-bold text-sm">Choisir un modèle SMS</span>
            <button onClick={() => setShowSmsMenu(false)}><X className="w-5 h-5 text-slate-400" /></button>
          </div>

          {/* Filtres par catégorie */}
          <div className="flex gap-1 overflow-x-auto pb-2 scrollbar-hide">
            {[
              { id: 'all', label: 'Tout' },
              { id: 'init', label: '🔍 Identification' },
              { id: 'rdv', label: '📅 RDV' },
              { id: 'colis', label: '📦 Colis' },
              { id: 'suivi', label: '✅ Suivi' }
            ].map(cat => (
              <button 
                key={cat.id} 
                onClick={() => setSmsCategory(cat.id as any)}
                className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors ${smsCategory === cat.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2">
            {(smsCategory === 'all' || smsCategory === 'init') && (
              <>
                <SMSButton label="🔍 Comment trouver la réf ?" onClick={() => handleSendSMS('chercher_ref')} />
                <SMSButton label="🛠️ Pas en stock > Réparation" onClick={() => handleSendSMS('pas_stock_reparation')} />
                <SMSButton label="✨ Nouvelle vie (clignotants/airbag)" onClick={() => handleSendSMS('nouvelle_vie')} />
                <SMSButton label="📞 Discuter au téléphone" onClick={() => handleSendSMS('rappel_besoins')} />
                <SMSButton label="📣 Réponse Annonce" onClick={() => handleSendSMS('annonce_interet')} />
                <SMSButton label="⚙️ Habitude de ces pannes" onClick={() => handleSendSMS('habitude_pannes')} />
              </>
            )}

            {(smsCategory === 'all' || smsCategory === 'rdv') && (
              <>
                <SMSButton label="📍 Adresse & Maps" onClick={() => handleSendSMS('adresse_maps')} />
                <SMSButton label="📅 Confirmation RDV" onClick={() => handleSendSMS('confirmation_rdv')} />
              </>
            )}

            {(smsCategory === 'all' || smsCategory === 'colis') && (
              <>
                <SMSButton label="📦 Coordonnées Envoi & Prix" onClick={() => handleSendSMS('coordonnees_envoi')} />
                <SMSButton label="📥 Envoi bien noté" onClick={() => handleSendSMS('reception_notee')} />
                <SMSButton label="🚚 Réparé + Suivi Colis" onClick={() => handleSendSMS('repare_suivi')} />
                <SMSButton label="⌛ Réparé + Attente Paiement" onClick={() => handleSendSMS('repare_attente_paiement')} />
              </>
            )}

            {(smsCategory === 'all' || smsCategory === 'suivi') && (
              <>
                <SMSButton label="🧐 Suivi satisfaction" onClick={() => handleSendSMS('suivi_satisfaction')} />
                <SMSButton label="⭐ Demande Avis Google" onClick={() => handleSendSMS('avis_google')} />
                <SMSButton label="🏦 Envoi RIB / IBAN" onClick={() => handleSendSMS('rib_iban')} />
                <SMSButton label="📸 Demande Photos / Diag" onClick={() => handleSendSMS('photos_technique')} />
              </>
            )}
          </div>
        </div>
      )}

      {/* Timer appel */}
      {callStartTime && (
        <div className="flex flex-col items-center gap-1 p-2">
          <Clock className="w-5 h-5 text-green-400" />
          <span className="text-xs text-green-400 font-mono">{formatDuration(callDuration)}</span>
        </div>
      )}

      {/* BOUTON MICRO */}
      <button onClick={toggleMic}
        className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${micMuted ? 'bg-red-600' : 'bg-slate-700'}`}>
        {micMuted ? <MicOff className="w-6 h-6 text-white" /> : <Mic className="w-6 h-6 text-slate-300" />}
        <span className="text-xs text-slate-300">Micro</span>
      </button>

      {/* BOUTON HP (PH) */}
      <button onClick={toggleSpeaker}
        className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${speakerOn ? 'bg-blue-600' : 'bg-slate-700'}`}>
        {speakerOn ? <Volume2 className="w-6 h-6 text-white" /> : <VolumeX className="w-6 h-6 text-slate-300" />}
        <span className="text-xs text-slate-300">PH</span>
      </button>

      {/* BOUTON NOTE / FICHE CLIENT */}
      <button onClick={toggleNote}
        className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${(step === 'form' || isEditing) ? 'bg-orange-600' : 'bg-slate-700'}`}>
        <Edit2 className="w-6 h-6 text-white" />
        <span className="text-xs text-slate-300">Note</span>
      </button>

      {/* BOUTON ENVOI SMS */}
      <button onClick={() => setShowSmsMenu(!showSmsMenu)}
        className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${showSmsMenu ? 'bg-green-700' : 'bg-green-600'}`}>
        <MessageSquare className="w-6 h-6 text-white" />
        <span className="text-xs text-white">Envoi SMS</span>
      </button>
    </div>
  );
  };

  const SMSButton = ({ label, onClick }: { label: string, onClick: () => void }) => (
    <button 
      onClick={onClick}
      className="w-full px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-sm rounded-lg text-left border border-slate-700 flex items-center justify-between group active:scale-[0.98] transition-all">
      <span>{label}</span>
      <MessageSquare className="w-4 h-4 text-slate-500 group-hover:text-green-400" />
    </button>
  );

  // === RENDERS ===

  // Loading
  if (step === 'loading') {
    return (
      <div className="fixed inset-0 bg-slate-900 flex flex-col items-center justify-center">
        {/* 📞 CALLCOM Header */}
        <div className="absolute top-4 left-0 right-0 text-center">
          <h1 className="text-2xl font-bold text-white tracking-wider">CALLCOM</h1>
          <p className="text-slate-500 text-xs">Gestionnaire d'appels</p>
        </div>

        <div className="text-center">
          <Loader2 className="w-10 h-10 text-blue-500 animate-spin mx-auto mb-3" />
          <p className="text-slate-400">Analyse en cours...</p>
        </div>
      </div>
    );
  }

  // 🔔 RINGING - Écran de sonnerie avec décrocher/refuser
  if (step === 'ringing') {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-slate-900 to-slate-800 flex flex-col items-center justify-center p-6">
        {/* 📞 CALLCOM Header */}
        <div className="absolute top-4 left-0 right-0 text-center">
          <h1 className="text-2xl font-bold text-white tracking-wider">CALLCOM</h1>
          <p className="text-slate-500 text-xs">Gestionnaire d'appels</p>
        </div>

        {/* Numéro */}
        <div className="text-center mb-8">
          <Phone className="w-16 h-16 text-green-400 mx-auto mb-4 animate-pulse" />
          <p className="text-white font-mono text-2xl mb-2">{phoneNumber}</p>
          {phoneAnalysis && (
            <div className="flex flex-wrap gap-2 justify-center">
              <span className={`px-3 py-1 rounded-full text-sm ${phoneAnalysis.location.isFrench ? 'bg-blue-600/30 text-blue-300' : 'bg-orange-600/30 text-orange-300'}`}>
                {phoneAnalysis.location.flag} {phoneAnalysis.location.country}
              </span>
              {phoneAnalysis.spamScore > 0.5 && (
                <span className="px-3 py-1 rounded-full text-sm bg-red-600/30 text-red-300 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Spam probable
                </span>
              )}
            </div>
          )}
        </div>

        {/* Boutons décrocher/refuser */}
        <div className="flex gap-8">
          <button onClick={handleReject}
            className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center shadow-lg shadow-red-600/30 active:scale-95 transition-transform">
            <PhoneOff className="w-10 h-10 text-white" />
          </button>
          <button onClick={handleAnswer}
            className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center shadow-lg shadow-green-600/30 active:scale-95 transition-transform animate-pulse">
            <PhoneCall className="w-10 h-10 text-white" />
          </button>
        </div>

        <p className="text-slate-400 text-sm mt-8">Appel entrant...</p>
      </div>
    );
  }

  // Client existant
  if (step === 'existing' && existingClient) {
    return (
      <div className="fixed inset-0 bg-slate-900 p-4 pb-24 flex flex-col overflow-y-auto">
        {/* 📞 CALLCOM Header */}
        <div className="text-center mb-3">
          <h1 className="text-xl font-bold text-white tracking-wider">CALLCOM</h1>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
              <Check className="w-5 h-5 text-white" />
            </div>
            <span className="text-green-400 font-bold">Client connu</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setIsEditing(!isEditing)} className="p-2">
              <Edit2 className={`w-5 h-5 ${isEditing ? 'text-blue-400' : 'text-slate-400'}`} />
            </button>
            <button onClick={handleClose} className="p-2">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="bg-green-600/20 border border-green-500/50 rounded-lg p-3 text-center">
            <span className="text-green-400 font-bold text-lg">{existingClient.nom}</span>
          </div>

          {/* Note rapide - TOUJOURS en premier, accessible imm\u00e9diatement */}
          <div className="bg-yellow-600/10 border border-yellow-500/30 rounded-lg p-3 space-y-2">
            <p className="text-yellow-400 text-xs font-medium flex items-center gap-1">
              <MessageSquare className="w-3 h-3" /> Notes
            </p>

            {/* Notes Supabase (existantes dans la fiche client) */}
            {existingClient.notes && (
              <div className="bg-slate-800/50 rounded-lg p-2">
                <p className="text-slate-500 text-xs mb-1">Fiche client :</p>
                <p className="text-slate-300 text-sm whitespace-pre-line">{existingClient.notes}</p>
              </div>
            )}

            {/* Note locale (localStorage) */}
            {phoneNote && (
              <div className="bg-yellow-600/20 rounded-lg p-2">
                <p className="text-slate-500 text-xs mb-1">Note rapide :</p>
                <p className="text-yellow-300 text-sm whitespace-pre-line">{phoneNote.note}</p>
                <p className="text-slate-500 text-xs mt-1">
                  {new Date(phoneNote.updatedAt).toLocaleDateString('fr-FR')}
                </p>
              </div>
            )}

            {/* Champ de saisie TOUJOURS visible */}
            <div className="flex gap-2">
              <input
                value={quickNoteInput}
                onChange={(e) => setQuickNoteInput(e.target.value)}
                placeholder={phoneNote ? "Modifier la note..." : "Ajouter une note rapide..."}
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm"
              />
              <button
                onClick={saveQuickNote}
                disabled={!quickNoteInput.trim()}
                className="px-3 py-2 bg-yellow-600 rounded-lg text-white text-sm disabled:opacity-50">
                <Save className="w-4 h-4" />
              </button>
            </div>
          </div>

          {isEditing ? (
            <div className="space-y-3">
              {/* Référence - modifiable avec suggestion */}
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-xs">Réf:</span>
                <input value={formData.reference}
                  onChange={(e) => setFormData(prev => ({ ...prev, reference: e.target.value }))}
                  placeholder="Com XXXX"
                  className="flex-1 px-3 py-2 bg-green-600/20 border border-green-500/50 rounded-lg text-green-400 font-bold text-center" />
                {nextAvailableRef && formData.reference !== nextAvailableRef && (
                  <button
                    onClick={() => setFormData(prev => ({ ...prev, reference: nextAvailableRef }))}
                    className="px-2 py-1 bg-blue-600 text-white text-xs rounded-lg whitespace-nowrap">
                    → {nextAvailableRef}
                  </button>
                )}
              </div>

              {/* Nom */}
              <input value={formData.nom} onChange={(e) => setFormData(prev => ({ ...prev, nom: e.target.value }))}
                placeholder="Nom du client" className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white" />

              {/* Code postal + Distance */}
              <div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  <input value={formData.code_postal} onChange={(e) => setFormData(prev => ({ ...prev, code_postal: e.target.value.replace(/\D/g, '') }))}
                    placeholder="Code postal" maxLength={5} inputMode="numeric"
                    className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white" />
                </div>
                {distanceInfo && (
                  <div className="flex items-center gap-2 mt-1 ml-7">
                    <span className="text-blue-400 text-sm font-medium">{distanceInfo.distance} km</span>
                    <span className="text-slate-500 text-sm">•</span>
                    <span className="text-green-400 text-sm font-medium">{distanceInfo.temps}</span>
                    <button
                      onClick={() => openGoogleMaps(formData.code_postal)}
                      className="ml-2 px-2 py-1 bg-blue-600 rounded text-white text-xs flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> Maps
                    </button>
                  </div>
                )}
              </div>

              {/* Marque */}
              <div>
                <p className="text-slate-400 text-xs mb-2 flex items-center gap-1"><Car className="w-3 h-3" /> Marque</p>
                <div className="flex flex-wrap gap-2">
                  {MARQUES.map(marque => (
                    <button key={marque} onClick={() => setFormData(prev => ({
                      ...prev, vehicule_marque: marque, vehicule_marque_autre: '', vehicule_modele: '',
                      vehicule_modele_autre: '', vehicule_variante: '', vehicule_annee: '', reference_commodo: ''
                    }))}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${formData.vehicule_marque === marque ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                      {marque}
                    </button>
                  ))}
                </div>
                {formData.vehicule_marque === 'Autre' && (
                  <input value={formData.vehicule_marque_autre}
                    onChange={(e) => setFormData(prev => ({ ...prev, vehicule_marque_autre: e.target.value }))}
                    placeholder="Nom de la marque..."
                    className="w-full mt-2 px-4 py-3 bg-slate-800 border border-orange-700 rounded-lg text-white" />
                )}
              </div>

              {/* Modèle - Pour marque connue */}
              {formData.vehicule_marque && formData.vehicule_marque !== 'Autre' && (
                <div>
                  <p className="text-slate-400 text-xs mb-2">Modèle {modelesDisponibles.length > 0 && `(${modelesDisponibles.length})`}</p>
                  <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                    {modelesDisponibles.map(modele => (
                      <button key={modele} onClick={() => setFormData(prev => ({
                        ...prev, vehicule_modele: modele, vehicule_modele_autre: '', vehicule_variante: '',
                        vehicule_annee: '', reference_commodo: ''
                      }))}
                        className={`px-3 py-1.5 rounded-lg text-sm ${formData.vehicule_modele === modele ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                        {modele}
                      </button>
                    ))}
                    <button onClick={() => setFormData(prev => ({
                      ...prev, vehicule_modele: 'Autre', vehicule_modele_autre: '', vehicule_variante: '',
                      vehicule_annee: '', reference_commodo: ''
                    }))}
                      className={`px-3 py-1.5 rounded-lg text-sm ${formData.vehicule_modele === 'Autre' ? 'bg-orange-600 text-white' : 'bg-slate-800 text-orange-300 border border-orange-700'}`}>
                      Autre
                    </button>
                  </div>
                  {periodeModele && <p className="text-slate-500 text-xs mt-1">Période: {periodeModele}</p>}
                  {formData.vehicule_modele === 'Autre' && (
                    <input value={formData.vehicule_modele_autre}
                      onChange={(e) => setFormData(prev => ({ ...prev, vehicule_modele_autre: e.target.value }))}
                      placeholder="Nom du modèle..."
                      className="w-full mt-2 px-4 py-3 bg-slate-800 border border-orange-700 rounded-lg text-white" />
                  )}
                </div>
              )}

              {/* Modèle - Pour marque "Autre" */}
              {formData.vehicule_marque === 'Autre' && (
                <div>
                  <p className="text-slate-400 text-xs mb-2">Modèle</p>
                  <input value={formData.vehicule_modele_autre}
                    onChange={(e) => setFormData(prev => ({ ...prev, vehicule_modele_autre: e.target.value }))}
                    placeholder="Nom du modèle..."
                    className="w-full px-4 py-3 bg-slate-800 border border-orange-700 rounded-lg text-white" />
                </div>
              )}

              {/* Variante OU Année */}
              {formData.vehicule_modele && formData.vehicule_modele !== 'Autre' && variantesDisponibles.length > 0 && (
                <div className="bg-slate-800/50 rounded-lg p-3 space-y-3">
                  <p className="text-slate-400 text-xs">Sélectionner la version OU l'année</p>
                  {variantesDisponibles.length > 1 && (
                    <div>
                      <p className="text-slate-500 text-xs mb-1">Version / Génération:</p>
                      <div className="flex flex-wrap gap-2">
                        {variantesDisponibles.map(v => (
                          <button key={v.nom || 'unique'} onClick={() => setFormData(prev => ({
                            ...prev, vehicule_variante: v.nom, reference_commodo: v.commodo
                          }))}
                            className={`px-3 py-1.5 rounded-lg text-xs ${formData.vehicule_variante === v.nom ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                            {v.nom || 'Standard'} <span className="text-slate-400">({v.annees})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-slate-500 text-xs mb-1">Ou entrer l'année:</p>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <select value={formData.vehicule_annee} onChange={(e) => setFormData(prev => ({ ...prev, vehicule_annee: e.target.value }))}
                        className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm">
                        <option value="">Année...</option>
                        {anneesDisponibles.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Référence commodo */}
              <div className="flex gap-2">
                <div className="flex-1 flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  <select value={formData.reference_commodo} onChange={(e) => setFormData(prev => ({ ...prev, reference_commodo: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm">
                    <option value="">Réf. Commodo</option>
                    {TYPES_COMMODO.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <input
                    value={formData.reference_serie}
                    onChange={(e) => setFormData(prev => ({ ...prev, reference_serie: e.target.value }))}
                    placeholder="N° Série (ex: 96...)"
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm"
                  />
                </div>
              </div>

              {/* Défauts */}
              <div>
                <p className="text-slate-400 text-xs mb-2 font-bold tracking-wider uppercase">Défauts</p>
                <div className="grid grid-cols-4 gap-2">
                  {DEFAUTS_COMMODO.map(defaut => {
                    const subOptionsMap: Record<string, string[]> = {
                      'AntiB': ['Av', 'Ar'],
                      'Eg': ['Av', 'Ar'],
                      'Lg': ['Av', 'Ar'],
                      'Ajout': ['RV', 'ODB']
                    };
                    
                    const subOptions = subOptionsMap[defaut.label];
                    const isMainSelected = formData.defauts_coches.includes(defaut.label) || formData.defauts_coches.some(d => d.startsWith(defaut.label + ' '));
                    const isMenuOpen = openSubMenu === defaut.label;

                    return (
                      <div key={defaut.id} className="contents">
                        <button 
                          type="button"
                          onClick={() => {
                            if (subOptions) {
                              setOpenSubMenu(isMenuOpen ? null : defaut.label);
                            } else {
                              toggleDefaut(defaut.label);
                            }
                          }}
                          className={`py-2 rounded-lg text-sm font-bold transition-all ${
                            isMainSelected ? 'bg-red-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}>
                          {defaut.label}
                        </button>
                        
                        {/* Sous-options affichées en dessous de la ligne si ouvertes */}
                        {subOptions && isMenuOpen && (
                          <div className="col-span-4 flex gap-2 p-2 bg-slate-800/50 rounded-lg mt-1 mb-1 animate-in slide-in-from-top-1 duration-200">
                            {subOptions.map(opt => {
                              const tag = `${defaut.label} ${opt}`;
                              const isSubSelected = formData.defauts_coches.includes(tag);
                              return (
                                <button 
                                  key={opt}
                                  type="button"
                                  onClick={() => toggleDefaut(tag)}
                                  className={`flex-1 py-2 rounded-lg text-xs font-bold border ${
                                    isSubSelected ? 'bg-orange-600 text-white border-orange-500' : 'bg-slate-700 text-slate-400 border-slate-600'
                                  }`}>
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <textarea value={formData.defauts_texte} onChange={(e) => setFormData(prev => ({ ...prev, defauts_texte: e.target.value }))}
                placeholder="Autres défauts / remarques..." rows={2} className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white resize-none" />

              {/* Mode de prestation */}
              <div className="bg-slate-800/50 rounded-lg p-3 space-y-3">
                <p className="text-slate-400 text-xs flex items-center gap-1"><Package className="w-3 h-3" /> Mode de prestation</p>
                <div className="flex gap-2">
                  <button onClick={() => setFormData(prev => ({ ...prev, mode_prestation: 'envoi', sur_place_type: '', rdv_date: '', rdv_heure: '', rdv_creneau: '' }))}
                    className={`flex-1 py-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${formData.mode_prestation === 'envoi' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                    <Package className="w-4 h-4" /> Envoi
                  </button>
                  <button onClick={() => setFormData(prev => ({ ...prev, mode_prestation: 'sur_place', mode_livraison: '', envoi_urgent: false }))}
                    className={`flex-1 py-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${formData.mode_prestation === 'sur_place' ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                    <User className="w-4 h-4" /> Sur place
                  </button>
                </div>

                {/* Options Envoi */}
                {formData.mode_prestation === 'envoi' && (
                  <div className="space-y-2">
                    <p className="text-slate-500 text-xs">Mode de livraison :</p>
                    <div className="flex flex-wrap gap-2">
                      {(['la_poste', 'mondial_relay', 'autre'] as const).map(mode => (
                        <button key={mode} onClick={() => setFormData(prev => ({ ...prev, mode_livraison: mode }))}
                          className={`px-3 py-1.5 rounded-lg text-xs ${formData.mode_livraison === mode ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                          {mode === 'la_poste' ? 'La Poste' : mode === 'mondial_relay' ? 'Mondial Relay' : 'Autre'}
                        </button>
                      ))}
                    </div>
                    <button onClick={() => setFormData(prev => ({ ...prev, envoi_urgent: !prev.envoi_urgent }))}
                      className={`w-full py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${formData.envoi_urgent ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                      <AlertTriangle className="w-4 h-4" /> {formData.envoi_urgent ? 'URGENT ✓' : 'Urgent ?'}
                    </button>
                  </div>
                )}

                {/* Options Sur place */}
                {formData.mode_prestation === 'sur_place' && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <button onClick={() => setFormData(prev => ({ ...prev, sur_place_type: 'sur_rdv', rdv_creneau: '' }))}
                        className={`flex-1 py-2 rounded-lg text-xs ${formData.sur_place_type === 'sur_rdv' ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                        Sur RDV
                      </button>
                      <button onClick={() => setFormData(prev => ({ ...prev, sur_place_type: 'sans_rdv', rdv_heure: '' }))}
                        className={`flex-1 py-2 rounded-lg text-xs ${formData.sur_place_type === 'sans_rdv' ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                        Sans RDV
                      </button>
                    </div>

                    {/* Sur RDV : date + heure */}
                    {formData.sur_place_type === 'sur_rdv' && (
                      <div className="flex gap-2">
                        <input type="date" value={formData.rdv_date} onChange={(e) => setFormData(prev => ({ ...prev, rdv_date: e.target.value }))}
                          className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm" />
                        <input type="time" value={formData.rdv_heure} onChange={(e) => setFormData(prev => ({ ...prev, rdv_heure: e.target.value }))}
                          className="w-24 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm" />
                      </div>
                    )}

                    {/* Sans RDV : date + créneau */}
                    {formData.sur_place_type === 'sans_rdv' && (
                      <div className="space-y-2">
                        <input type="date" value={formData.rdv_date} onChange={(e) => setFormData(prev => ({ ...prev, rdv_date: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm" />
                        <div className="flex flex-wrap gap-2">
                          {(['matin', 'midi', 'apres_midi', 'soir'] as const).map(creneau => (
                            <button key={creneau} onClick={() => setFormData(prev => ({ ...prev, rdv_creneau: creneau }))}
                              className={`px-3 py-1.5 rounded-lg text-xs ${formData.rdv_creneau === creneau ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                              {creneau === 'matin' ? 'Matin' : creneau === 'midi' ? 'Midi' : creneau === 'apres_midi' ? 'Après-midi' : 'Soir'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {existingClient.prenom && <InfoBlock label="Nom" value={existingClient.prenom} />}
              <InfoBlock label="Téléphone" value={existingClient.telephone || phoneNumber} mono />
              {existingClient.adresse_code_postal && <InfoBlock label="Code postal" value={existingClient.adresse_code_postal} />}
              {(existingClient.vehicule_marque || existingClient.vehicule_modele) && (
                <InfoBlock label="Véhicule" value={`${existingClient.vehicule_marque || ''} ${existingClient.vehicule_modele || ''} ${existingClient.vehicule_annee ? `(${existingClient.vehicule_annee})` : ''}`.trim()} />
              )}
              {existingClient.notes && <InfoBlock label="Notes existantes" value={existingClient.notes} multiline />}
            </>
          )}

        </div>

        <div className="flex gap-2 mt-4">
          {isEditing ? (
            <>
              <button onClick={() => setIsEditing(false)} className="flex-1 py-3 bg-slate-700 text-white rounded-xl">Annuler</button>
              <button 
                onClick={handleSaveExistingClient} 
                disabled={isSaving}
                className="flex-1 py-3 bg-green-600 text-white rounded-xl flex items-center justify-center gap-2 disabled:opacity-50">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSaving ? 'Sauvegarde...' : 'Sauvegarder'}
              </button>
            </>
          ) : (
            <button onClick={() => {
              // Aller au rating pour tous les appels (client existant)
              setSavedClientId(existingClient?.id || null);
              setStep('rating');
            }} className="w-full py-4 bg-slate-700 text-white rounded-xl">Terminer l'appel</button>
          )}
        </div>

        <CallControls />
      </div>
    );
  }

  // Sélection Client/Pas client/Spam
  if (step === 'identify') {
    return (
      <div className="fixed inset-0 bg-slate-900 p-4 pb-24 flex flex-col">
        {/* Header */}
        <div className="text-center mb-3">
          <h1 className="text-xl font-bold text-white tracking-wider">CALLCOM</h1>
        </div>

        {/* Alerte Droits Audio */}
        {!isDefaultDialer && (
          <div className="mb-3 p-3 bg-orange-600/20 border border-orange-500 rounded-xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
            <div className="flex-1">
              <p className="text-orange-400 text-[10px] font-bold uppercase tracking-wider">Audio restreint</p>
              <p className="text-slate-300 text-[10px]">Superia doit être l'app d'appel par défaut pour PH/Micro.</p>
            </div>
            <button 
              onClick={handleRequestDefaultDialer}
              className="px-3 py-1.5 bg-orange-600 text-white text-[10px] font-bold rounded-lg active:bg-orange-700 transition-colors">
              ACTIVER
            </button>
          </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-blue-400" />
            <span className="text-white font-mono">{phoneNumber}</span>
          </div>
          <button onClick={handleClose} className="p-2"><X className="w-5 h-5 text-slate-400" /></button>
        </div>

        {phoneAnalysis && (
          <div className="flex flex-wrap gap-2 mb-4 justify-center">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${phoneAnalysis.location.isFrench ? 'bg-blue-600/30 text-blue-300' : 'bg-orange-600/30 text-orange-300'}`}>
              {phoneAnalysis.location.flag} {phoneAnalysis.location.country}
            </span>
            {phoneAnalysis.spamScore > 0.3 && (
              <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${phoneAnalysis.spamScore > 0.7 ? 'bg-red-600/30 text-red-300' : 'bg-yellow-600/30 text-yellow-300'}`}>
                <AlertTriangle className="w-3 h-3" /> {phoneAnalysis.spamScore > 0.7 ? 'Spam probable' : 'Attention'}
              </span>
            )}
          </div>
        )}

        {/* Note rapide - TOUJOURS accessible en premier */}
        <div className="bg-yellow-600/10 border border-yellow-500/30 rounded-lg p-3 mb-3 space-y-2">
          <p className="text-yellow-400 text-xs font-medium flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> Note rapide
          </p>

          {/* Afficher la note existante */}
          {phoneNote && (
            <div className="bg-yellow-600/20 rounded-lg p-2">
              <p className="text-yellow-300 text-sm whitespace-pre-line">{phoneNote.note}</p>
              <p className="text-slate-500 text-xs mt-1">
                {new Date(phoneNote.updatedAt).toLocaleDateString('fr-FR')}
              </p>
            </div>
          )}

          {/* Champ de saisie TOUJOURS visible */}
          <div className="flex gap-2">
            <input
              value={quickNoteInput}
              onChange={(e) => setQuickNoteInput(e.target.value)}
              placeholder={phoneNote ? "Modifier la note..." : "Ajouter une note sur ce num\u00e9ro..."}
              className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm"
            />
            <button
              onClick={saveQuickNote}
              disabled={!quickNoteInput.trim()}
              className="px-3 py-2 bg-yellow-600 rounded-lg text-white text-sm disabled:opacity-50">
              <Save className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Historique d'appels */}
        {callHistory.length > 0 && (
          <div className="bg-slate-800/50 rounded-lg p-3 mb-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-blue-400" />
              <span className="text-blue-300 text-sm">
                Ce numéro a appelé <span className="font-bold">{callHistory.length} fois</span>
              </span>
              {callHistory[0] && (
                <span className="text-slate-500 text-xs">
                  (dernier: {new Date(callHistory[0].timestamp).toLocaleDateString('fr-FR')})
                </span>
              )}
            </div>
          </div>
        )}

        {/* Boutons Caller ID - Recherche du numéro */}
        <div className="bg-slate-800/50 rounded-lg p-3 mb-3">
          <p className="text-slate-400 text-xs mb-2 text-center">Identifier ce numéro :</p>
          <div className="flex flex-wrap gap-2 justify-center">
            <button onClick={() => searchGooglePhone(phoneNumber)}
              className="px-3 py-2 bg-slate-700 rounded-lg text-white text-xs flex items-center gap-1 active:bg-slate-600">
              <Globe className="w-4 h-4 text-blue-400" /> Google
            </button>
            <button onClick={() => searchPagesJaunes(phoneNumber)}
              className="px-3 py-2 bg-yellow-600/20 border border-yellow-500/50 rounded-lg text-yellow-300 text-xs flex items-center gap-1 active:bg-yellow-600/30">
              <Search className="w-4 h-4" /> Pages Jaunes
            </button>
            <button onClick={() => searchSociete(phoneNumber)}
              className="px-3 py-2 bg-slate-700 rounded-lg text-white text-xs flex items-center gap-1 active:bg-slate-600">
              <Building2 className="w-4 h-4 text-purple-400" /> Société.com
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3">
          <button onClick={handleNewClient} className="flex-1 flex items-center justify-center gap-3 bg-green-600/20 border border-green-500/50 rounded-xl">
            <UserPlus className="w-8 h-8 text-green-400" />
            <span className="text-white text-lg font-medium">Client</span>
          </button>
          <button onClick={handleNotClient} className="flex-1 flex items-center justify-center gap-3 bg-slate-700/50 border border-slate-600 rounded-xl">
            <Ban className="w-8 h-8 text-slate-400" />
            <span className="text-white text-lg font-medium">Pas client</span>
          </button>
          <button onClick={handleSpam} className={`flex-1 flex items-center justify-center gap-3 rounded-xl ${phoneAnalysis?.isSpam ? 'bg-red-600/40 border-2 border-red-500' : 'bg-red-600/20 border border-red-500/50'}`}>
            <AlertTriangle className="w-8 h-8 text-red-400" />
            <span className="text-white text-lg font-medium">Spam</span>
          </button>
        </div>

        <CallControls />
      </div>
    );
  }

  // Formulaire nouveau client
  if (step === 'form') {
    return (
      <div className="fixed inset-0 bg-slate-900 p-4 pb-24 flex flex-col overflow-y-auto">
        {/* 📞 CALLCOM Header */}
        <div className="text-center mb-2">
          <h1 className="text-xl font-bold text-white tracking-wider">CALLCOM</h1>
        </div>

        <div className="flex items-center justify-between mb-3">
          <span className="text-slate-400 text-sm">Nouveau client</span>
          <button onClick={handleClose} className="p-2"><X className="w-5 h-5 text-slate-400" /></button>
        </div>

        <div className="flex-1 space-y-3">
          {/* Note rapide - TOUJOURS en premier pour prise de notes immédiate */}
          <div className="bg-yellow-600/10 border border-yellow-500/30 rounded-lg p-3 space-y-2">
            <p className="text-yellow-400 text-xs font-medium flex items-center gap-1">
              <MessageSquare className="w-3 h-3" /> Note rapide
            </p>
            {phoneNote && (
              <div className="bg-yellow-600/20 rounded-lg p-2">
                <p className="text-yellow-300 text-sm whitespace-pre-line">{phoneNote.note}</p>
              </div>
            )}
            <div className="flex gap-2">
              <input
                value={quickNoteInput}
                onChange={(e) => setQuickNoteInput(e.target.value)}
                placeholder={phoneNote ? "Modifier la note..." : "Note sur cet appel..."}
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm"
              />
              <button
                onClick={saveQuickNote}
                disabled={!quickNoteInput.trim()}
                className="px-3 py-2 bg-yellow-600 rounded-lg text-white text-sm disabled:opacity-50">
                <Save className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Référence - modifiable */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-xs">Réf:</span>
            <input value={formData.reference}
              onChange={(e) => setFormData(prev => ({ ...prev, reference: e.target.value }))}
              placeholder="Com XXXX"
              className="flex-1 px-3 py-2 bg-green-600/20 border border-green-500/50 rounded-lg text-green-400 font-bold text-center" />
          </div>

          {/* Nom */}
          <input value={formData.nom} onChange={(e) => setFormData(prev => ({ ...prev, nom: e.target.value }))}
            placeholder="Nom du client" className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white" />

          {/* Code postal + Distance */}
          <div>
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-slate-400 flex-shrink-0" />
              <input value={formData.code_postal} onChange={(e) => setFormData(prev => ({ ...prev, code_postal: e.target.value.replace(/\D/g, '') }))}
                placeholder="Code postal" maxLength={5} inputMode="numeric"
                className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white" />
            </div>
            {loadingDistance && <p className="text-slate-500 text-xs mt-1 ml-7">Calcul distance...</p>}
            {distanceInfo && !loadingDistance && (
              <div className="flex items-center gap-2 mt-1 ml-7">
                <span className="text-blue-400 text-sm font-medium">{distanceInfo.distance} km</span>
                <span className="text-slate-500 text-sm">•</span>
                <span className="text-green-400 text-sm font-medium">{distanceInfo.temps}</span>
                <button
                  onClick={() => openGoogleMaps(formData.code_postal)}
                  className="ml-2 px-2 py-1 bg-blue-600 rounded text-white text-xs flex items-center gap-1">
                  <Navigation className="w-3 h-3" /> Maps
                </button>
              </div>
            )}
          </div>

          {/* Marque */}
          <div>
            <p className="text-slate-400 text-xs mb-2 flex items-center gap-1"><Car className="w-3 h-3" /> Marque</p>
            <div className="flex flex-wrap gap-2">
              {MARQUES.map(marque => (
                <button key={marque} onClick={() => setFormData(prev => ({
                  ...prev, vehicule_marque: marque, vehicule_marque_autre: '', vehicule_modele: '',
                  vehicule_modele_autre: '', vehicule_variante: '', vehicule_annee: '', reference_commodo: ''
                }))}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${formData.vehicule_marque === marque ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                  {marque}
                </button>
              ))}
            </div>
            {formData.vehicule_marque === 'Autre' && (
              <input value={formData.vehicule_marque_autre}
                onChange={(e) => setFormData(prev => ({ ...prev, vehicule_marque_autre: e.target.value }))}
                placeholder="Nom de la marque..."
                className="w-full mt-2 px-4 py-3 bg-slate-800 border border-orange-700 rounded-lg text-white" />
            )}
          </div>

          {/* Modèle - Pour marque connue */}
          {formData.vehicule_marque && formData.vehicule_marque !== 'Autre' && (
            <div>
              <p className="text-slate-400 text-xs mb-2">Modèle {modelesDisponibles.length > 0 && `(${modelesDisponibles.length})`}</p>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                {modelesDisponibles.map(modele => (
                  <button key={modele} onClick={() => setFormData(prev => ({
                    ...prev, vehicule_modele: modele, vehicule_modele_autre: '', vehicule_variante: '',
                    vehicule_annee: '', reference_commodo: ''
                  }))}
                    className={`px-3 py-1.5 rounded-lg text-sm ${formData.vehicule_modele === modele ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                    {modele}
                  </button>
                ))}
                <button onClick={() => setFormData(prev => ({
                  ...prev, vehicule_modele: 'Autre', vehicule_modele_autre: '', vehicule_variante: '',
                  vehicule_annee: '', reference_commodo: ''
                }))}
                  className={`px-3 py-1.5 rounded-lg text-sm ${formData.vehicule_modele === 'Autre' ? 'bg-orange-600 text-white' : 'bg-slate-800 text-orange-300 border border-orange-700'}`}>
                  Autre
                </button>
              </div>
              {periodeModele && <p className="text-slate-500 text-xs mt-1">Période: {periodeModele}</p>}
              {formData.vehicule_modele === 'Autre' && (
                <input value={formData.vehicule_modele_autre}
                  onChange={(e) => setFormData(prev => ({ ...prev, vehicule_modele_autre: e.target.value }))}
                  placeholder="Nom du modèle..."
                  className="w-full mt-2 px-4 py-3 bg-slate-800 border border-orange-700 rounded-lg text-white" />
              )}
            </div>
          )}

          {/* Modèle - Pour marque "Autre" */}
          {formData.vehicule_marque === 'Autre' && (
            <div>
              <p className="text-slate-400 text-xs mb-2">Modèle</p>
              <input value={formData.vehicule_modele_autre}
                onChange={(e) => setFormData(prev => ({ ...prev, vehicule_modele_autre: e.target.value }))}
                placeholder="Nom du modèle..."
                className="w-full px-4 py-3 bg-slate-800 border border-orange-700 rounded-lg text-white" />
            </div>
          )}

          {/* Variante OU Année */}
          {formData.vehicule_modele && formData.vehicule_modele !== 'Autre' && variantesDisponibles.length > 0 && (
            <div className="bg-slate-800/50 rounded-lg p-3 space-y-3">
              <p className="text-slate-400 text-xs">Sélectionner la version OU l'année</p>
              {variantesDisponibles.length > 1 && (
                <div>
                  <p className="text-slate-500 text-xs mb-1">Version / Génération:</p>
                  <div className="flex flex-wrap gap-2">
                    {variantesDisponibles.map(v => (
                      <button key={v.nom || 'unique'} onClick={() => setFormData(prev => ({
                        ...prev, vehicule_variante: v.nom, reference_commodo: v.commodo
                      }))}
                        className={`px-3 py-1.5 rounded-lg text-xs ${formData.vehicule_variante === v.nom ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                        {v.nom || 'Standard'} <span className="text-slate-400">({v.annees})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-slate-500 text-xs mb-1">Ou entrer l'année:</p>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <select value={formData.vehicule_annee} onChange={(e) => setFormData(prev => ({ ...prev, vehicule_annee: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm">
                    <option value="">Année...</option>
                    {anneesDisponibles.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
              {varianteDetectee && (
                <div className="bg-green-900/30 border border-green-600/50 rounded-lg p-2">
                  <p className="text-green-400 text-xs font-medium">
                    ✓ {formData.vehicule_modele} {varianteDetectee.nom} ({varianteDetectee.annees})
                  </p>
                  <p className="text-green-300 text-xs">→ Commodo: <span className="font-bold">{varianteDetectee.commodo}</span></p>
                </div>
              )}
            </div>
          )}

          {/* Référence commodo */}
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2">
              <Wrench className="w-5 h-5 text-slate-400 flex-shrink-0" />
              <select value={formData.reference_commodo} onChange={(e) => setFormData(prev => ({ ...prev, reference_commodo: e.target.value }))}
                className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm">
                <option value="">Réf. Commodo</option>
                {TYPES_COMMODO.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <input
                value={formData.reference_serie}
                onChange={(e) => setFormData(prev => ({ ...prev, reference_serie: e.target.value }))}
                placeholder="N° Série (ex: 96...)"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm"
              />
            </div>
          </div>

          {/* Défauts */}
          <div>
            <p className="text-slate-400 text-xs mb-2 font-bold tracking-wider uppercase">Défauts</p>
            <div className="grid grid-cols-4 gap-2">
              {DEFAUTS_COMMODO.map(defaut => {
                const subOptionsMap: Record<string, string[]> = {
                  'AntiB': ['Av', 'Ar'],
                  'Eg': ['Av', 'Ar'],
                  'Lg': ['Av', 'Ar'],
                  'Ajout': ['RV', 'ODB']
                };
                
                const subOptions = subOptionsMap[defaut.label];
                const isMainSelected = formData.defauts_coches.includes(defaut.label) || formData.defauts_coches.some(d => d.startsWith(defaut.label + ' '));
                const isMenuOpen = openSubMenu === defaut.label;

                return (
                  <div key={defaut.id} className="contents">
                    <button 
                      type="button"
                      onClick={() => {
                        if (subOptions) {
                          setOpenSubMenu(isMenuOpen ? null : defaut.label);
                        } else {
                          toggleDefaut(defaut.label);
                        }
                      }}
                      className={`py-2 rounded-lg text-sm font-bold transition-all ${
                        isMainSelected ? 'bg-red-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                      {defaut.label}
                    </button>
                    
                    {/* Sous-options affichées en dessous de la ligne si ouvertes */}
                    {subOptions && isMenuOpen && (
                      <div className="col-span-4 flex gap-2 p-2 bg-slate-800/50 rounded-lg mt-1 mb-1 animate-in slide-in-from-top-1 duration-200">
                        {subOptions.map(opt => {
                          const tag = `${defaut.label} ${opt}`;
                          const isSubSelected = formData.defauts_coches.includes(tag);
                          return (
                            <button 
                              key={opt}
                              type="button"
                              onClick={() => toggleDefaut(tag)}
                              className={`flex-1 py-2 rounded-lg text-xs font-bold border ${
                                isSubSelected ? 'bg-orange-600 text-white border-orange-500' : 'bg-slate-700 text-slate-400 border-slate-600'
                              }`}>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <textarea value={formData.defauts_texte} onChange={(e) => setFormData(prev => ({ ...prev, defauts_texte: e.target.value }))}
            placeholder="Autres défauts / remarques..." rows={2} className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white resize-none" />

          {/* Mode de prestation */}
          <div className="bg-slate-800/50 rounded-lg p-3 space-y-3">
            <p className="text-slate-400 text-xs flex items-center gap-1"><Package className="w-3 h-3" /> Mode de prestation</p>
            <div className="flex gap-2">
              <button onClick={() => setFormData(prev => ({ ...prev, mode_prestation: 'envoi', sur_place_type: '', rdv_date: '', rdv_heure: '', rdv_creneau: '' }))}
                className={`flex-1 py-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${formData.mode_prestation === 'envoi' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                <Package className="w-4 h-4" /> Envoi
              </button>
              <button onClick={() => setFormData(prev => ({ ...prev, mode_prestation: 'sur_place', mode_livraison: '', envoi_urgent: false }))}
                className={`flex-1 py-3 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${formData.mode_prestation === 'sur_place' ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                <User className="w-4 h-4" /> Sur place
              </button>
            </div>

            {/* Options Envoi */}
            {formData.mode_prestation === 'envoi' && (
              <div className="space-y-2">
                <p className="text-slate-500 text-xs">Mode de livraison :</p>
                <div className="flex flex-wrap gap-2">
                  {(['la_poste', 'mondial_relay', 'autre'] as const).map(mode => (
                    <button key={mode} onClick={() => setFormData(prev => ({ ...prev, mode_livraison: mode }))}
                      className={`px-3 py-1.5 rounded-lg text-xs ${formData.mode_livraison === mode ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                      {mode === 'la_poste' ? 'La Poste' : mode === 'mondial_relay' ? 'Mondial Relay' : 'Autre'}
                    </button>
                  ))}
                </div>
                <button onClick={() => setFormData(prev => ({ ...prev, envoi_urgent: !prev.envoi_urgent }))}
                  className={`w-full py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${formData.envoi_urgent ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                  <AlertTriangle className="w-4 h-4" /> {formData.envoi_urgent ? 'URGENT ✓' : 'Urgent ?'}
                </button>
              </div>
            )}

            {/* Options Sur place */}
            {formData.mode_prestation === 'sur_place' && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button onClick={() => setFormData(prev => ({ ...prev, sur_place_type: 'sur_rdv', rdv_creneau: '' }))}
                    className={`flex-1 py-2 rounded-lg text-xs ${formData.sur_place_type === 'sur_rdv' ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                    Sur RDV
                  </button>
                  <button onClick={() => setFormData(prev => ({ ...prev, sur_place_type: 'sans_rdv', rdv_heure: '' }))}
                    className={`flex-1 py-2 rounded-lg text-xs ${formData.sur_place_type === 'sans_rdv' ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                    Sans RDV
                  </button>
                </div>

                {/* Sur RDV : date + heure */}
                {formData.sur_place_type === 'sur_rdv' && (
                  <div className="flex gap-2">
                    <input type="date" value={formData.rdv_date} onChange={(e) => setFormData(prev => ({ ...prev, rdv_date: e.target.value }))}
                      className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm" />
                    <input type="time" value={formData.rdv_heure} onChange={(e) => setFormData(prev => ({ ...prev, rdv_heure: e.target.value }))}
                      className="w-24 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm" />
                  </div>
                )}

                {/* Sans RDV : date + créneau */}
                {formData.sur_place_type === 'sans_rdv' && (
                  <div className="space-y-2">
                    <input type="date" value={formData.rdv_date} onChange={(e) => setFormData(prev => ({ ...prev, rdv_date: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm" />
                    <div className="flex flex-wrap gap-2">
                      {(['matin', 'midi', 'apres_midi', 'soir'] as const).map(creneau => (
                        <button key={creneau} onClick={() => setFormData(prev => ({ ...prev, rdv_creneau: creneau }))}
                          className={`px-3 py-1.5 rounded-lg text-xs ${formData.rdv_creneau === creneau ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                          {creneau === 'matin' ? 'Matin' : creneau === 'midi' ? 'Midi' : creneau === 'apres_midi' ? 'Après-midi' : 'Soir'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        <button 
          onClick={handleSaveClient} 
          disabled={isSaving}
          className="mt-4 py-4 bg-green-600 text-white rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-50">
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
          {isSaving ? 'Enregistrement...' : 'Enregistrer client'}
        </button>

        <CallControls />
      </div>
    );
  }

  // Ratings fin d'appel
  if (step === 'rating') {
    // Déterminer si c'est un client enregistré ou juste un appel
    const hasClient = savedClientId || existingClient;
    const clientRef = savedClientId ? formData.reference : existingClient?.nom;

    return (
      <div className="fixed inset-0 bg-slate-900 p-4 pb-6 flex flex-col overflow-y-auto">
        {/* 📞 CALLCOM Header */}
        <div className="text-center mb-4">
          <h1 className="text-xl font-bold text-white tracking-wider">CALLCOM</h1>
        </div>

        {/* En-tête */}
        <div className="text-center mb-6">
          {hasClient ? (
            <>
              <Check className="w-12 h-12 text-green-500 mx-auto mb-2" />
              <p className="text-white text-lg font-bold">Appel terminé</p>
              <p className="text-slate-400 text-sm">{clientRef}</p>
            </>
          ) : (
            <>
              <PhoneIncoming className="w-12 h-12 text-blue-500 mx-auto mb-2" />
              <p className="text-white text-lg font-bold">Appel terminé</p>
              <p className="text-slate-400 text-sm font-mono">{phoneNumber}</p>
            </>
          )}
        </div>

        <div className="flex-1 space-y-5 max-w-sm mx-auto w-full">
          {/* Ratings */}
          <RatingSelector label="Communication ?" value={ratings.communication}
            onChange={(v) => setRatings(prev => ({ ...prev, communication: v }))} color="blue" />
          <RatingSelector label="Intérêt client ?" value={ratings.interet}
            onChange={(v) => setRatings(prev => ({ ...prev, interet: v }))} color="green" />

          {/* Client doit rappeler */}
          <div className="bg-slate-800/50 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-slate-300 text-sm">Client doit rappeler ?</p>
              <button
                onClick={() => {
                  setDoitRappeler(!doitRappeler);
                  if (doitRappeler) setRaisonRappel('');
                }}
                className={`w-14 h-7 rounded-full transition-colors flex items-center ${doitRappeler ? 'bg-orange-600 justify-end' : 'bg-slate-700 justify-start'}`}>
                <div className="w-6 h-6 bg-white rounded-full mx-0.5 shadow-md" />
              </button>
            </div>

            {/* Raisons si doit rappeler */}
            {doitRappeler && (
              <div className="space-y-2">
                <p className="text-slate-500 text-xs">Raison :</p>
                <div className="flex flex-wrap gap-2">
                  {([
                    { key: 'manque_infos', label: "Manque d'infos" },
                    { key: 'rdv', label: 'RDV' },
                    { key: 'reflechir', label: 'Réfléchir' },
                    { key: 'autre', label: 'Autre' }
                  ] as const).map(({ key, label }) => (
                    <button
                      key={key}
                      onClick={() => setRaisonRappel(key)}
                      className={`px-3 py-1.5 rounded-lg text-xs ${raisonRappel === key ? 'bg-orange-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Résumé mode de prestation si renseigné */}
          {formData.mode_prestation && (
            <div className="bg-slate-800/50 rounded-lg p-3">
              <p className="text-slate-400 text-xs mb-1">Mode de prestation</p>
              <p className="text-white text-sm">
                {formData.mode_prestation === 'envoi' ? (
                  <>
                    <Package className="w-4 h-4 inline mr-1 text-blue-400" />
                    Envoi {formData.mode_livraison && `(${formData.mode_livraison === 'la_poste' ? 'La Poste' : formData.mode_livraison === 'mondial_relay' ? 'Mondial Relay' : 'Autre'})`}
                    {formData.envoi_urgent && <span className="ml-2 text-red-400 font-bold">URGENT</span>}
                  </>
                ) : (
                  <>
                    <User className="w-4 h-4 inline mr-1 text-green-400" />
                    Sur place {formData.sur_place_type === 'sur_rdv' ? 'sur RDV' : 'sans RDV'}
                    {formData.rdv_date && ` - ${new Date(formData.rdv_date).toLocaleDateString('fr-FR')}`}
                    {formData.rdv_heure && ` ${formData.rdv_heure}`}
                    {formData.rdv_creneau && ` (${formData.rdv_creneau === 'matin' ? 'Matin' : formData.rdv_creneau === 'midi' ? 'Midi' : formData.rdv_creneau === 'apres_midi' ? 'Après-midi' : 'Soir'})`}
                  </>
                )}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 mt-6 w-full max-w-sm mx-auto">
          <button onClick={handleSaveRatings} className="py-4 bg-green-600 text-white rounded-xl font-bold shadow-lg">
            Enregistrer les notes
          </button>
          
          <button onClick={() => navigate('/')} className="py-3 bg-slate-700 text-slate-300 rounded-xl text-sm font-medium border border-slate-600">
            Quitter CallCom → Aller à Superia
          </button>
        </div>
      </div>
    );
  }

  return null;
}

// Composants utilitaires
function InfoBlock({ label, value, mono, multiline }: { label: string; value: string; mono?: boolean; multiline?: boolean }) {
  return (
    <div className="bg-slate-800 rounded-lg p-3">
      <p className="text-slate-400 text-xs">{label}</p>
      <p className={`text-white ${mono ? 'font-mono' : ''} ${multiline ? 'text-sm whitespace-pre-wrap' : ''}`}>{value}</p>
    </div>
  );
}

function RatingSelector({ label, value, onChange, color }: { label: string; value: number; onChange: (v: number) => void; color: 'blue' | 'green' }) {
  const bgColor = color === 'blue' ? 'bg-blue-600' : 'bg-green-600';
  return (
    <div>
      <p className="text-slate-300 text-sm mb-3 text-center">{label}</p>
      <div className="flex justify-center gap-4">
        {[1, 2, 3].map(n => (
          <button key={n} onClick={() => onChange(n)}
            className={`w-16 h-16 rounded-full text-2xl font-bold transition-all ${value === n ? `${bgColor} text-white scale-110` : 'bg-slate-700 text-slate-300'}`}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

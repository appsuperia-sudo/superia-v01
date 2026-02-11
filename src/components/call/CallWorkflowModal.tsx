import React, { useState, useEffect, useMemo } from 'react';
import { X, Phone, UserPlus, Ban, AlertTriangle, Check, MapPin, Car, Calendar, Wrench, Star, Cpu, Search, Loader2 } from 'lucide-react';
import { clientService, Client, CreateClientData } from '@/services/clientService';
import { spamService, PhoneAnalysis } from '@/services/spamService';
import { distanceService } from '@/services/distanceService';
import { googlePhoneLookup } from '@/services/googlePhoneLookup';
import {
  MARQUES,
  MODELES_PAR_MARQUE,
  findVehiclesByPartialMatch,
  suggestCommodo,
  suggestYearRange,
  type Modele as VehicleModel,
} from '@/constants/vehicleData';
import { DEFAUTS_COMMODO } from '@/constants/callComDefaults';

// Types pour le workflow
type CallType = 'unknown' | 'existing_client' | 'new_client' | 'not_client' | 'spam';
type WorkflowStep = 'identify' | 'client_info' | 'new_client_form' | 'call_rating' | 'done';

interface CallWorkflowModalProps {
  isOpen: boolean;
  onClose: () => void;
  phoneNumber: string;
  callerName?: string;
  callerPhoto?: string;
  callerCompany?: string;
}

// 🆕 Marques avec "Autre" en option
const MARQUES_VEHICULES = [
  ...MARQUES.map(m => ({ value: m, label: m })),
  { value: 'Autre', label: 'Autre (manuel)' },
];

export function CallWorkflowModal({
  isOpen,
  onClose,
  phoneNumber,
  callerName,
  callerPhoto,
  callerCompany,
}: CallWorkflowModalProps) {
  // États du workflow
  const [step, setStep] = useState<WorkflowStep>('identify');
  const [callType, setCallType] = useState<CallType>('unknown');
  const [existingClient, setExistingClient] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // États formulaire nouveau client
  const [newClientRefNumber, setNewClientRefNumber] = useState<number>(0);
  const [isEditingRef, setIsEditingRef] = useState(false);
  const [formData, setFormData] = useState({
    nom: callerName || '',
    prenom: '',
    telephone: phoneNumber,
    email: '',
    entreprise: callerCompany || '',
    code_postal: '',  // 🆕 Déplacé avant véhicule
    vehicule_marque: '',
    vehicule_modele: '',
    vehicule_modele_manuel: '',
    vehicule_annee: '',
    reference_commodo: '' as string,  // 🆕 Ajouté après année
    defauts: [] as string[],
    defaut_autre: '',
  });

  // 🆕 États recherche Google
  const [isSearchingGoogle, setIsSearchingGoogle] = useState(false);
  const [googleResult, setGoogleResult] = useState<{
    name?: string;
    businessName?: string;
    address?: string;
  } | null>(null);

  // 🆕 Analyse du numéro (localisation, spam score, etc.)
  const [phoneAnalysis, setPhoneAnalysis] = useState<PhoneAnalysis | null>(null);

  // États distance
  const [distance, setDistance] = useState<{ km: number; heures: string } | null>(null);
  const [isCalculatingDistance, setIsCalculatingDistance] = useState(false);

  // États rating fin d'appel
  const [ratingCommunication, setRatingCommunication] = useState(0);
  const [ratingInteret, setRatingInteret] = useState(0);

  // 🆕 Auto-suggestion années et commodo basée sur marque/modèle sélectionnés
  const vehicleSuggestion = useMemo(() => {
    if (!formData.vehicule_marque || !formData.vehicule_modele) return null;

    const yearRange = suggestYearRange(formData.vehicule_marque, formData.vehicule_modele);
    const annee = formData.vehicule_annee ? parseInt(formData.vehicule_annee) : undefined;
    const commodo = suggestCommodo(formData.vehicule_marque, formData.vehicule_modele, annee);

    // Trouver les modèles correspondants pour plus de détails
    const matchingModels = findVehiclesByPartialMatch(formData.vehicule_marque, formData.vehicule_modele);

    return {
      yearRange,
      commodo,
      matchingModels,
    };
  }, [formData.vehicule_marque, formData.vehicule_modele, formData.vehicule_annee]);

  // 🆕 Auto-remplir le commodo quand il est suggéré
  useEffect(() => {
    if (vehicleSuggestion?.commodo && !formData.reference_commodo) {
      setFormData(prev => ({
        ...prev,
        reference_commodo: vehicleSuggestion.commodo || ''
      }));
    }
  }, [vehicleSuggestion?.commodo]);

  // 🆕 Modèles disponibles pour la marque sélectionnée
  const availableModels = useMemo(() => {
    if (!formData.vehicule_marque || formData.vehicule_marque === 'Autre') {
      return [];
    }
    return MODELES_PAR_MARQUE[formData.vehicule_marque] || [];
  }, [formData.vehicule_marque]);

  // Vérifier si client existant au chargement
  useEffect(() => {
    if (isOpen && phoneNumber) {
      checkExistingClient();
    }
  }, [isOpen, phoneNumber]);

  // 🆕 Recherche Google automatique pour nouveau client
  const searchGoogleForContact = async () => {
    if (!phoneNumber) return;

    setIsSearchingGoogle(true);
    try {
      console.log('🔍 Recherche Google pour:', phoneNumber);
      const result = await googlePhoneLookup.lookupPhoneNumber(phoneNumber);

      if (result) {
        setGoogleResult(result);
        console.log('✅ Infos Google trouvées:', result);

        // Pré-remplir le formulaire avec les infos trouvées
        if (result.businessName || result.name) {
          setFormData(prev => ({
            ...prev,
            nom: result.name || prev.nom,
            entreprise: result.businessName || prev.entreprise,
          }));
        }
      } else {
        console.log('ℹ️ Aucune info Google trouvée');
      }
    } catch (error) {
      console.error('❌ Erreur recherche Google:', error);
    } finally {
      setIsSearchingGoogle(false);
    }
  };

  const checkExistingClient = async () => {
    setIsLoading(true);
    try {
      console.log('🔍 Recherche client par téléphone:', phoneNumber);

      // Normaliser le numéro
      const normalizedPhone = normalizePhone(phoneNumber);

      // 🆕 Enregistrer l'appel dans l'historique
      await spamService.recordCall(normalizedPhone);

      // Chercher dans la base
      const clients = await clientService.search(normalizedPhone);
      const isClient = clients && clients.length > 0;

      // 🆕 Analyse intelligente du numéro (localisation, spam score, etc.)
      const analysis = await spamService.analyzePhone(normalizedPhone, isClient);
      setPhoneAnalysis(analysis);
      console.log('📊 Analyse téléphone:', analysis);

      if (isClient) {
        // Client trouvé !
        console.log('✅ Client existant trouvé:', clients[0].nom);
        setExistingClient(clients[0]);
        setCallType('existing_client');
        setStep('client_info');
      } else if (analysis.isSpam) {
        // 🆕 Spam détecté par l'analyse intelligente
        console.log('🚫 Spam détecté:', analysis.spamReason);
        setCallType('spam');
        setStep('identify');  // Laisser l'utilisateur confirmer
      } else {
        // Nouveau numéro - demander identification
        setCallType('unknown');
        setStep('identify');
        // Préparer référence pour nouveau client (récupère le prochain numéro)
        const nextRefNumber = await clientService.getNextReference();
        setNewClientRefNumber(nextRefNumber);
      }
    } catch (error) {
      console.error('❌ Erreur recherche client:', error);
      setStep('identify');
    } finally {
      setIsLoading(false);
    }
  };

  const normalizePhone = (phone: string): string => {
    let clean = phone.replace(/[^0-9+]/g, '');
    if (clean.startsWith('+33')) {
      clean = '0' + clean.substring(3);
    }
    if (clean.startsWith('33') && clean.length === 11) {
      clean = '0' + clean.substring(2);
    }
    return clean;
  };

  // Handlers identification
  const handleSelectSpam = async () => {
    try {
      await spamService.addSpam(normalizePhone(phoneNumber), callerName);
      setCallType('spam');
      setStep('done');
    } catch (error) {
      console.error('❌ Erreur enregistrement spam:', error);
    }
  };

  const handleSelectNotClient = () => {
    setCallType('not_client');
    setStep('done');
  };

  const handleSelectNewClient = async () => {
    setCallType('new_client');
    // Générer référence si pas encore fait
    if (!newClientRefNumber) {
      const nextRefNumber = await clientService.getNextReference();
      setNewClientRefNumber(nextRefNumber);
    }
    // Pré-remplir avec infos Google si disponibles
    setFormData(prev => ({
      ...prev,
      nom: callerName || prev.nom,
      entreprise: callerCompany || prev.entreprise,
    }));
    setStep('new_client_form');

    // 🆕 Lancer recherche Google automatique en arrière-plan
    searchGoogleForContact();
  };

  // Handler calcul distance
  const handleCalculateDistance = async () => {
    if (!formData.code_postal || formData.code_postal.length < 5) return;

    setIsCalculatingDistance(true);
    try {
      const result = await distanceService.calculateDistance(formData.code_postal, '35890');
      setDistance(result);
    } catch (error) {
      console.error('❌ Erreur calcul distance:', error);
    } finally {
      setIsCalculatingDistance(false);
    }
  };

  // Handler soumission nouveau client
  const handleSubmitNewClient = async () => {
    try {
      // Formater la référence avec le numéro
      const formattedRef = clientService.formatReference(newClientRefNumber);

      const clientData: CreateClientData = {
        nom: formattedRef, // La référence COM XXXX comme nom
        prenom: formData.nom || callerName || '', // Le vrai nom en prénom
        telephone: normalizePhone(phoneNumber),
        email: formData.email || undefined,
        vehicule_marque: formData.vehicule_marque || undefined,
        vehicule_modele: formData.vehicule_marque === 'Autre'
          ? formData.vehicule_modele_manuel
          : formData.vehicule_modele || undefined,
        vehicule_annee: formData.vehicule_annee ? parseInt(formData.vehicule_annee) : undefined,
        adresse_code_postal: formData.code_postal || undefined,
        notes: [
          formData.entreprise ? `Entreprise: ${formData.entreprise}` : '',
          formData.reference_commodo ? `🔧 Commodo: ${formData.reference_commodo}` : '',  // 🆕 Ajout référence commodo
          formData.defauts.length > 0 ? `Défauts: ${formData.defauts.join(', ')}` : '',
          formData.defaut_autre ? `Autre défaut: ${formData.defaut_autre}` : '',
          distance ? `Distance: ${distance.km} km (${distance.heures})` : '',
          googleResult?.address ? `📍 Adresse Google: ${googleResult.address}` : '',  // 🆕 Ajout adresse Google
        ].filter(Boolean).join('\n'),
        statut: 'commun',
      };

      console.log('📝 Création nouveau client:', clientData);
      const newClient = await clientService.create(clientData);
      setExistingClient(newClient);

      // Passer aux ratings
      setStep('call_rating');
    } catch (error) {
      console.error('❌ Erreur création client:', error);
    }
  };

  // Handler soumission ratings
  const handleSubmitRatings = async () => {
    try {
      // Sauvegarder les ratings dans les notes du client
      if (existingClient) {
        const ratingNotes = `\n[Appel ${new Date().toLocaleDateString('fr-FR')}] Communication: ${ratingCommunication}/3, Intérêt: ${ratingInteret}/3`;
        await clientService.update(existingClient.id, {
          notes: (existingClient.notes || '') + ratingNotes,
        });
      }
      setStep('done');
    } catch (error) {
      console.error('❌ Erreur sauvegarde ratings:', error);
      setStep('done');
    }
  };

  // Rendu conditionnel
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div className="bg-slate-900 rounded-2xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-blue-400" />
            <div>
              <p className="text-white font-medium">{callerName || 'Appelant'}</p>
              <p className="text-slate-400 text-sm">{phoneNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
            </div>
          ) : (
            <>
              {/* STEP: Identify */}
              {step === 'identify' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white text-center mb-2">
                    Qui est cet appelant ?
                  </h3>

                  {/* 🆕 Affichage analyse téléphone (localisation + spam) */}
                  {phoneAnalysis && (
                    <div className="flex flex-wrap gap-2 justify-center mb-4">
                      {/* Badge localisation */}
                      <div className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${
                        phoneAnalysis.location.isFrench
                          ? 'bg-blue-600/30 text-blue-300 border border-blue-500/50'
                          : phoneAnalysis.location.isEuropean
                            ? 'bg-purple-600/30 text-purple-300 border border-purple-500/50'
                            : 'bg-orange-600/30 text-orange-300 border border-orange-500/50'
                      }`}>
                        <span>{phoneAnalysis.location.flag}</span>
                        <span>{phoneAnalysis.location.country}</span>
                      </div>

                      {/* Badge spam score */}
                      {phoneAnalysis.spamScore > 0.3 && (
                        <div className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${
                          phoneAnalysis.spamScore > 0.7
                            ? 'bg-red-600/30 text-red-300 border border-red-500/50'
                            : 'bg-yellow-600/30 text-yellow-300 border border-yellow-500/50'
                        }`}>
                          <AlertTriangle className="w-3 h-3" />
                          <span>
                            {phoneAnalysis.spamScore > 0.7 ? 'Spam probable' : 'Attention'}
                          </span>
                        </div>
                      )}

                      {/* Badge historique appels */}
                      {phoneAnalysis.callHistory.totalCalls > 0 && (
                        <div className="px-3 py-1 rounded-full text-sm font-medium bg-slate-600/30 text-slate-300 border border-slate-500/50">
                          📞 {phoneAnalysis.callHistory.totalCalls} appel(s)
                        </div>
                      )}
                    </div>
                  )}

                  {/* Raison du spam si détecté */}
                  {phoneAnalysis?.spamReason && phoneAnalysis.spamScore > 0.5 && (
                    <div className="text-center text-sm text-yellow-400 mb-2">
                      ⚠️ {phoneAnalysis.spamReason}
                    </div>
                  )}

                  <button
                    onClick={handleSelectNewClient}
                    className="w-full flex items-center gap-4 p-4 bg-green-600/20 border border-green-500/50 rounded-xl hover:bg-green-600/30 transition"
                  >
                    <UserPlus className="w-8 h-8 text-green-400" />
                    <div className="text-left">
                      <p className="text-white font-medium">Nouveau client</p>
                      <p className="text-slate-400 text-sm">Enregistrer ce contact</p>
                    </div>
                  </button>

                  <button
                    onClick={handleSelectNotClient}
                    className="w-full flex items-center gap-4 p-4 bg-slate-700/50 border border-slate-600 rounded-xl hover:bg-slate-700 transition"
                  >
                    <Ban className="w-8 h-8 text-slate-400" />
                    <div className="text-left">
                      <p className="text-white font-medium">Pas un client</p>
                      <p className="text-slate-400 text-sm">Ne pas enregistrer l'appel</p>
                    </div>
                  </button>

                  <button
                    onClick={handleSelectSpam}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl transition ${
                      phoneAnalysis?.isSpam
                        ? 'bg-red-600/40 border-2 border-red-500 animate-pulse'
                        : 'bg-red-600/20 border border-red-500/50 hover:bg-red-600/30'
                    }`}
                  >
                    <AlertTriangle className="w-8 h-8 text-red-400" />
                    <div className="text-left">
                      <p className="text-white font-medium">
                        {phoneAnalysis?.isSpam ? '🚫 SPAM DÉTECTÉ' : 'Spam / Indésirable'}
                      </p>
                      <p className="text-slate-400 text-sm">Bloquer ce numéro</p>
                    </div>
                  </button>
                </div>
              )}

              {/* STEP: Client existant */}
              {step === 'client_info' && existingClient && (
                <div className="space-y-4">
                  <div className="bg-blue-600/20 border border-blue-500/50 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
                        {existingClient.nom.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-white font-semibold">{existingClient.nom}</p>
                        {existingClient.prenom && (
                          <p className="text-slate-300">{existingClient.prenom}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      {existingClient.vehicule_marque && (
                        <div className="flex items-center gap-2 text-slate-300">
                          <Car className="w-4 h-4" />
                          <span>
                            {existingClient.vehicule_marque} {existingClient.vehicule_modele}
                            {existingClient.vehicule_annee && ` (${existingClient.vehicule_annee})`}
                          </span>
                        </div>
                      )}

                      {existingClient.adresse_code_postal && (
                        <div className="flex items-center gap-2 text-slate-300">
                          <MapPin className="w-4 h-4" />
                          <span>{existingClient.adresse_code_postal} {existingClient.adresse_ville}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-600">
                        <span className="text-green-400 font-medium">
                          CA: {existingClient.ca_total?.toFixed(0) || 0}€
                        </span>
                        <span className="text-slate-400">
                          {existingClient.nombre_interventions || 0} interventions
                        </span>
                      </div>

                      {existingClient.notes && (
                        <div className="mt-3 p-2 bg-slate-800 rounded-lg">
                          <p className="text-slate-400 text-xs whitespace-pre-line">{existingClient.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={onClose}
                    className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition"
                  >
                    Fermer
                  </button>
                </div>
              )}

              {/* STEP: Formulaire nouveau client */}
              {step === 'new_client_form' && (
                <div className="space-y-4">
                  {/* Référence auto + Recherche Google */}
                  <div className="flex gap-3">
                    <div className="flex-1 bg-green-600/20 border border-green-500/50 rounded-lg p-3">
                      <p className="text-slate-400 text-xs text-center">Référence</p>
                      {isEditingRef ? (
                        <div className="flex items-center justify-center gap-1 mt-1">
                          <span className="text-green-400 font-bold text-lg">COM</span>
                          <input
                            type="number"
                            value={newClientRefNumber}
                            onChange={(e) => setNewClientRefNumber(parseInt(e.target.value) || 0)}
                            onBlur={() => setIsEditingRef(false)}
                            autoFocus
                            className="w-20 px-2 py-1 bg-slate-800 border border-green-500 rounded text-green-400 font-bold text-lg text-center"
                            min={1}
                          />
                        </div>
                      ) : (
                        <p
                          onClick={() => setIsEditingRef(true)}
                          className="text-green-400 font-bold text-lg text-center cursor-pointer hover:underline"
                          title="Cliquer pour modifier"
                        >
                          COM {newClientRefNumber}
                        </p>
                      )}
                    </div>
                    {isSearchingGoogle && (
                      <div className="flex items-center gap-2 px-3 bg-blue-600/20 border border-blue-500/50 rounded-lg">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                        <span className="text-blue-400 text-xs">Google...</span>
                      </div>
                    )}
                    {googleResult && (
                      <div className="flex-1 bg-blue-600/20 border border-blue-500/50 rounded-lg p-2 text-center">
                        <p className="text-slate-400 text-xs flex items-center justify-center gap-1">
                          <Search className="w-3 h-3" /> Google
                        </p>
                        <p className="text-blue-300 text-sm truncate">{googleResult.businessName || googleResult.name || 'Trouvé'}</p>
                      </div>
                    )}
                  </div>

                  {/* Nom / Prénom */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-slate-400 text-sm">Nom</label>
                      <input
                        type="text"
                        value={formData.nom}
                        onChange={(e) => setFormData(prev => ({ ...prev, nom: e.target.value }))}
                        className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                        placeholder="Nom"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 text-sm">Prénom</label>
                      <input
                        type="text"
                        value={formData.prenom}
                        onChange={(e) => setFormData(prev => ({ ...prev, prenom: e.target.value }))}
                        className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                        placeholder="Prénom"
                      />
                    </div>
                  </div>

                  {/* Entreprise */}
                  <div>
                    <label className="text-slate-400 text-sm">Entreprise (optionnel)</label>
                    <input
                      type="text"
                      value={formData.entreprise}
                      onChange={(e) => setFormData(prev => ({ ...prev, entreprise: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                      placeholder="Nom de l'entreprise"
                    />
                  </div>

                  {/* 🆕 Code postal + Distance - AVANT le véhicule */}
                  <div>
                    <label className="text-slate-400 text-sm flex items-center gap-2">
                      <MapPin className="w-4 h-4" /> Code postal
                    </label>
                    <div className="flex gap-2 mt-1">
                      <input
                        type="text"
                        value={formData.code_postal}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, code_postal: e.target.value }));
                          setDistance(null);
                        }}
                        className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                        placeholder="Ex: 75001"
                        maxLength={5}
                      />
                      <button
                        onClick={handleCalculateDistance}
                        disabled={isCalculatingDistance || formData.code_postal.length < 5}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
                      >
                        {isCalculatingDistance ? '...' : 'Distance'}
                      </button>
                    </div>
                    {distance && (
                      <div className="mt-2 p-2 bg-blue-600/20 border border-blue-500/50 rounded-lg">
                        <p className="text-blue-300 text-sm">
                          <span className="font-bold">{distance.km} km</span> - {distance.heures} depuis l'atelier
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Véhicule - Marque */}
                  <div>
                    <label className="text-slate-400 text-sm flex items-center gap-2">
                      <Car className="w-4 h-4" /> Marque véhicule
                    </label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {MARQUES_VEHICULES.map((marque) => (
                        <button
                          key={marque.value}
                          onClick={() => setFormData(prev => ({
                            ...prev,
                            vehicule_marque: marque.value,
                            vehicule_modele: '',
                            reference_commodo: ''  // Reset commodo quand on change de marque
                          }))}
                          className={`py-2 px-3 rounded-lg text-sm font-medium transition ${
                            formData.vehicule_marque === marque.value
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {marque.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Véhicule - Modèle */}
                  {formData.vehicule_marque && (
                    <div>
                      <label className="text-slate-400 text-sm">Modèle</label>
                      {formData.vehicule_marque === 'Autre' ? (
                        <input
                          type="text"
                          value={formData.vehicule_modele_manuel}
                          onChange={(e) => setFormData(prev => ({ ...prev, vehicule_modele_manuel: e.target.value }))}
                          className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                          placeholder="Saisir le modèle"
                        />
                      ) : (
                        <div className="flex flex-wrap gap-2 mt-1">
                          {availableModels.map((modele) => (
                            <button
                              key={modele}
                              onClick={() => setFormData(prev => ({
                                ...prev,
                                vehicule_modele: modele,
                                reference_commodo: ''  // Reset pour recalculer
                              }))}
                              className={`py-1 px-3 rounded-lg text-sm transition ${
                                formData.vehicule_modele === modele
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {modele}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 🆕 Suggestion d'années si modèle sélectionné */}
                  {vehicleSuggestion?.yearRange && (
                    <div className="p-2 bg-purple-600/20 border border-purple-500/50 rounded-lg">
                      <p className="text-purple-300 text-xs">
                        📅 Années probables : <span className="font-bold">{vehicleSuggestion.yearRange.min} - {vehicleSuggestion.yearRange.max}</span>
                      </p>
                    </div>
                  )}

                  {/* Année */}
                  <div>
                    <label className="text-slate-400 text-sm flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> Année
                      {vehicleSuggestion?.yearRange && (
                        <span className="text-purple-400 text-xs">
                          ({vehicleSuggestion.yearRange.min}-{vehicleSuggestion.yearRange.max})
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      value={formData.vehicule_annee}
                      onChange={(e) => setFormData(prev => ({ ...prev, vehicule_annee: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                      placeholder={vehicleSuggestion?.yearRange ? `Ex: ${vehicleSuggestion.yearRange.min}` : 'Ex: 2015'}
                      min={vehicleSuggestion?.yearRange?.min || 1990}
                      max={vehicleSuggestion?.yearRange?.max || new Date().getFullYear() + 1}
                    />
                  </div>

                  {/* 🆕 Référence Commodo (auto-suggérée) - APRÈS l'année */}
                  <div>
                    <label className="text-slate-400 text-sm flex items-center gap-2">
                      <Cpu className="w-4 h-4" /> Référence Commodo
                      {vehicleSuggestion?.commodo && (
                        <span className="text-green-400 text-xs">(suggéré)</span>
                      )}
                    </label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {['COM2000', 'COM2002', 'COM2003', 'COM2005', 'COM2008'].map((com) => (
                        <button
                          key={com}
                          onClick={() => setFormData(prev => ({ ...prev, reference_commodo: com }))}
                          className={`py-2 px-4 rounded-lg text-sm font-mono font-bold transition ${
                            formData.reference_commodo === com
                              ? 'bg-green-600 text-white'
                              : vehicleSuggestion?.commodo === com
                                ? 'bg-green-600/30 text-green-300 border border-green-500'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {com}
                        </button>
                      ))}
                    </div>
                    {formData.reference_commodo && (
                      <div className="mt-2 p-2 bg-green-600/20 border border-green-500/50 rounded-lg">
                        <p className="text-green-300 text-sm font-mono">
                          Commodo: <span className="font-bold">{formData.reference_commodo}</span>
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Défauts */}
                  <div>
                    <label className="text-slate-400 text-sm flex items-center gap-2">
                      <Wrench className="w-4 h-4" /> Défaut(s) signalé(s)
                    </label>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {DEFAUTS_COMMODO.map((defaut) => (
                        <button
                          key={defaut}
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              defauts: prev.defauts.includes(defaut)
                                ? prev.defauts.filter(d => d !== defaut)
                                : [...prev.defauts, defaut]
                            }));
                          }}
                          className={`py-1 px-3 rounded-lg text-sm transition ${
                            formData.defauts.includes(defaut)
                              ? 'bg-orange-600 text-white'
                              : 'bg-slate-800 text-slate-300 border border-slate-700'
                          }`}
                        >
                          {defaut}
                        </button>
                      ))}
                    </div>
                    {formData.defauts.includes('Autre') && (
                      <input
                        type="text"
                        value={formData.defaut_autre}
                        onChange={(e) => setFormData(prev => ({ ...prev, defaut_autre: e.target.value }))}
                        className="w-full mt-2 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                        placeholder="Préciser le défaut..."
                      />
                    )}
                  </div>

                  {/* Bouton enregistrer */}
                  <button
                    onClick={handleSubmitNewClient}
                    className="w-full py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" />
                    Enregistrer le client
                  </button>
                </div>
              )}

              {/* STEP: Rating fin d'appel */}
              {step === 'call_rating' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-white text-center">
                    Évaluation de l'appel
                  </h3>

                  {/* Rating Communication */}
                  <div>
                    <p className="text-slate-300 mb-2">Qualité de la communication ?</p>
                    <div className="flex gap-3 justify-center">
                      {[1, 2, 3].map((level) => (
                        <button
                          key={level}
                          onClick={() => setRatingCommunication(level)}
                          className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition ${
                            ratingCommunication === level
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          <Star className={`w-6 h-6 ${ratingCommunication >= level ? 'fill-current' : ''}`} />
                          <span className="text-xs mt-1">
                            {level === 1 ? 'Difficile' : level === 2 ? 'OK' : 'Bien'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rating Intérêt */}
                  <div>
                    <p className="text-slate-300 mb-2">Intérêt du client ?</p>
                    <div className="flex gap-3 justify-center">
                      {[1, 2, 3].map((level) => (
                        <button
                          key={level}
                          onClick={() => setRatingInteret(level)}
                          className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition ${
                            ratingInteret === level
                              ? 'bg-green-600 text-white'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          <span className="text-xl font-bold">{level}</span>
                          <span className="text-xs mt-1">
                            {level === 1 ? 'Faible' : level === 2 ? 'Moyen' : 'Fort'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={handleSubmitRatings}
                    disabled={ratingCommunication === 0 || ratingInteret === 0}
                    className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    Terminer
                  </button>
                </div>
              )}

              {/* STEP: Done */}
              {step === 'done' && (
                <div className="text-center py-8">
                  {callType === 'spam' && (
                    <>
                      <AlertTriangle className="w-16 h-16 text-red-400 mx-auto mb-4" />
                      <p className="text-white font-medium">Numéro marqué comme spam</p>
                      <p className="text-slate-400 text-sm">Ce numéro sera ignoré à l'avenir</p>
                    </>
                  )}
                  {callType === 'not_client' && (
                    <>
                      <Ban className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                      <p className="text-white font-medium">Appel non enregistré</p>
                    </>
                  )}
                  {(callType === 'new_client' || callType === 'existing_client') && (
                    <>
                      <Check className="w-16 h-16 text-green-400 mx-auto mb-4" />
                      <p className="text-white font-medium">Terminé !</p>
                    </>
                  )}

                  <button
                    onClick={onClose}
                    className="mt-6 px-8 py-3 bg-slate-700 text-white rounded-xl hover:bg-slate-600 transition"
                  >
                    Fermer
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

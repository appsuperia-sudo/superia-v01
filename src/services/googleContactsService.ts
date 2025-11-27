import { useState, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { localStorageService } from '@/services/localStorageService';

// ===========================
// TYPES
// ===========================

export interface ContactInfo {
  id: string;
  name: string;
  phoneNumbers: string[];
  emails: string[];
  organization: string | null;
}

// Google People API types
interface GooglePersonName {
  displayName?: string;
}

interface GooglePhoneNumber {
  value: string;
}

interface GoogleEmailAddress {
  value: string;
}

interface GoogleOrganization {
  name?: string;
}

interface GooglePerson {
  resourceName: string;
  names?: GooglePersonName[];
  phoneNumbers?: GooglePhoneNumber[];
  emailAddresses?: GoogleEmailAddress[];
  organizations?: GoogleOrganization[];
}

export interface GoogleAuthState {
  accessToken: string | null;
  idToken: string | null;
  name: string;
  email: string;
  imageUrl: string | null;
}

// ===========================
// SERVICE LOGIC
// ===========================

const isNative = Capacitor.isNativePlatform();

const config = {
  clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || 'YOUR_CLIENT_ID.apps.googleusercontent.com',
};

async function fetchGoogleContacts(accessToken: string, pageSize: number = 500): Promise<ContactInfo[]> {
  console.log('[useGoogleContacts] Fetching Google Contacts...');
  const response = await fetch(
    `https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,organizations&pageSize=${pageSize}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    if (response.status === 401) {
      throw new Error('Token expiré ou invalide');
    }
    throw new Error(`Erreur API Google People: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const connections: GooglePerson[] = data.connections || [];
  console.log(`[useGoogleContacts] ${connections.length} contacts Google récupérés.`);
  return connections.map((person: GooglePerson) => ({
    id: person.resourceName,
    name: person.names?.[0]?.displayName || 'Nom inconnu',
    phoneNumbers: person.phoneNumbers?.map((pn: GooglePhoneNumber) => pn.value) || [],
    emails: person.emailAddresses?.map((ea: GoogleEmailAddress) => ea.value) || [],
    organization: person.organizations?.[0]?.name || null,
  }));
}

// ===========================
// HOOK
// ===========================

export function useGoogleContacts() {
  const queryClient = useQueryClient();
  const [auth, setAuth] = useState<GoogleAuthState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialiser le plugin au démarrage
  useEffect(() => {
    async function initialize() {
      if (isNative && !isInitialized) {
        console.log('[useGoogleContacts] Initializing @capgo/capacitor-social-login...');
        try {
          await SocialLogin.initialize({
            google: {
              webClientId: config.clientId,
              scopes: ['email', 'profile', 'https://www.googleapis.com/auth/contacts.readonly'],
            },
          });
          setIsInitialized(true);
          console.log('[useGoogleContacts] SocialLogin Initialized Successfully');
        } catch (error) {
          console.error('[useGoogleContacts] Failed to initialize SocialLogin', error);
        }
      }
    }
    initialize();
  }, [isInitialized]);

  // Charger l'état d'authentification au démarrage
  useEffect(() => {
    const storedAuth = localStorageService.get<GoogleAuthState>('superia_google_auth');
    if (storedAuth) {
      setAuth(storedAuth);
    }
  }, []);

  const authenticate = useCallback(async () => {
    if (!isNative) throw new Error('Fonctionnalité disponible uniquement sur mobile');
    if (!isInitialized) throw new Error('SocialLogin n\'est pas initialisé.');

    setIsLoading(true);
    try {
      const result = await SocialLogin.login({ provider: 'google' });

      // ==================================================
      //  AJOUT DU LOG DE DÉBOGAGE
      // ==================================================
      console.log("!!! OBJET COMPLET REÇU DE GOOGLE:", JSON.stringify(result, null, 2));

      if (!result.token || !result.accessToken) {
        throw new Error(`Authentification Google échouée: Tokens manquants. Objet reçu: ${JSON.stringify(result)}`);
      }

      const newAuth: GoogleAuthState = {
        accessToken: result.accessToken,
        idToken: result.token,
        name: result.name || 'Utilisateur',
        email: result.email,
        imageUrl: result.imageUrl || null,
      };

      setAuth(newAuth);
      localStorageService.set('superia_google_auth', newAuth);
      console.log('[useGoogleContacts] ✅ Authentification réussie pour', newAuth.email);

      await queryClient.invalidateQueries({ queryKey: ['googleContacts'] });
      return newAuth;
    } catch (error) {
      console.error('[useGoogleContacts] ❌ Erreur authentification:', error);
      setAuth(null);
      localStorageService.remove('superia_google_auth');
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [queryClient, isInitialized]);

  const signOut = useCallback(async () => {
    console.log('[useGoogleContacts] 🚪 Déconnexion...');
    try {
      await SocialLogin.logout({ provider: 'google' });
    } catch (error) {
      console.error('[useGoogleContacts] Erreur lors de la déconnexion native', error);
    }
    setAuth(null);
    localStorageService.remove('superia_google_auth');
    await queryClient.invalidateQueries({ queryKey: ['googleContacts'] });
  }, [queryClient]);

  const { data: contacts, isLoading: contactsLoading, error: contactsError, refetch } = useQuery({
    queryKey: ['googleContacts', auth?.accessToken],
    queryFn: () => {
      if (!auth?.accessToken) return Promise.resolve([]);
      return fetchGoogleContacts(auth.accessToken);
    },
    enabled: !!auth?.accessToken,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  return {
    auth,
    isLoading: isLoading || (contactsLoading && !contacts),
    authenticate,
    signOut,
    getContacts: refetch,
    isAvailable: isNative,
    contacts: contacts || [],
    error: contactsError,
  };
}
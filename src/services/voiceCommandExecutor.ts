/**
 * 🎯 Voice Command Executor - Exécution des commandes vocales
 * SUPERIA V1.0 - Intégration métier
 * Transforme les commandes vocales en actions concrètes
 */

import { VoiceCommand, VoiceResponse } from '@/types/voice';
import { supabase } from '@/integrations/supabase/client';
import { Client, Reparation } from '@/types/superia';

class VoiceCommandExecutor {
  /**
   * Exécute une commande vocale
   */
  async execute(command: VoiceCommand): Promise<VoiceResponse> {
    console.log('🎯 Exécution commande:', command.type, command.params);

    switch (command.type) {
      case 'search_client':
        return await this.searchClient(command);

      case 'create_intervention':
        return await this.createIntervention(command);

      case 'send_sms':
        return await this.sendSMS(command);

      case 'show_planning':
        return await this.showPlanning(command);

      case 'check_stock':
        return await this.checkStock(command);

      case 'create_facture':
        return await this.createFacture(command);

      default:
        return {
          text: "Je n'ai pas compris cette commande",
          data: null,
        };
    }
  }

  /**
   * 🔍 Recherche un client
   * Exemples: "cherche client Dupont", "trouve client 0612345678"
   */
  private async searchClient(command: VoiceCommand): Promise<VoiceResponse> {
    const query = command.params.query as string;

    if (!query) {
      return {
        text: "Je n'ai pas compris quel client rechercher",
        data: null,
      };
    }

    console.log('🔍 Recherche client:', query);

    try {
      // Recherche par nom OU téléphone
      const { data: clients, error } = await supabase
        .from('clients')
        .select('*')
        .or(`nom.ilike.%${query}%,telephone.ilike.%${query}%`)
        .order('updated_at', { ascending: false })
        .limit(5);

      if (error) throw error;

      if (!clients || clients.length === 0) {
        return {
          text: `Aucun client trouvé pour "${query}"`,
          data: { clients: [] },
        };
      }

      const count = clients.length;
      const firstClient = clients[0];

      return {
        text: count === 1
          ? `Client trouvé: ${firstClient.nom}, téléphone ${firstClient.telephone}`
          : `${count} clients trouvés. Premier: ${firstClient.nom}`,
        data: { clients },
        action: () => {
          // Navigation vers détails client (si router disponible)
          console.log('📄 Affichage client:', firstClient.id);
        },
      };
    } catch (error) {
      console.error('❌ Erreur recherche client:', error);
      return {
        text: "Erreur lors de la recherche du client",
        data: null,
      };
    }
  }

  /**
   * ➕ Crée une nouvelle intervention
   * Exemples: "crée intervention Peugeot 308 airbag"
   */
  private async createIntervention(command: VoiceCommand): Promise<VoiceResponse> {
    const description = command.params.query as string;

    if (!description) {
      return {
        text: "Je n'ai pas compris la description de l'intervention",
        data: null,
      };
    }

    console.log('➕ Création intervention:', description);

    // Pour cette démo, on retourne juste un message
    // Dans la vraie implémentation, on ouvrirait un formulaire pré-rempli
    return {
      text: `Intervention à créer: ${description}. Veuillez compléter les détails manuellement.`,
      data: { description },
      action: () => {
        console.log('📝 Ouverture formulaire intervention');
        // Navigation vers formulaire création
      },
    };
  }

  /**
   * 📱 Envoie un SMS
   * Exemples: "envoie SMS à Dupont", "message client Dupont"
   */
  private async sendSMS(command: VoiceCommand): Promise<VoiceResponse> {
    const target = command.params.query as string || command.params.target as string;

    if (!target) {
      return {
        text: "Je n'ai pas compris à qui envoyer le message",
        data: null,
      };
    }

    console.log('📱 Envoi SMS à:', target);

    // Recherche client
    try {
      const { data: clients, error } = await supabase
        .from('clients')
        .select('*')
        .ilike('nom', `%${target}%`)
        .limit(1);

      if (error) throw error;

      if (!clients || clients.length === 0) {
        return {
          text: `Client "${target}" non trouvé`,
          data: null,
        };
      }

      const client = clients[0];

      return {
        text: `Ouverture de l'envoi SMS pour ${client.nom}`,
        data: { client },
        action: () => {
          console.log('📱 Ouverture interface SMS:', client);
          // Navigation vers SMS
        },
      };
    } catch (error) {
      console.error('❌ Erreur envoi SMS:', error);
      return {
        text: "Erreur lors de la préparation du SMS",
        data: null,
      };
    }
  }

  /**
   * 📅 Affiche le planning
   */
  private async showPlanning(command: VoiceCommand): Promise<VoiceResponse> {
    console.log('📅 Affichage planning');

    try {
      // Compte interventions du jour
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: interventions, error } = await supabase
        .from('planning')
        .select('*')
        .gte('date_debut', today.toISOString())
        .order('date_debut', { ascending: true })
        .limit(10);

      if (error) throw error;

      const count = interventions?.length || 0;

      return {
        text: count === 0
          ? "Aucune intervention prévue aujourd'hui"
          : `${count} intervention${count > 1 ? 's' : ''} prévue${count > 1 ? 's' : ''}`,
        data: { interventions },
        action: () => {
          console.log('📅 Navigation vers planning');
          // Navigation vers planning
        },
      };
    } catch (error) {
      console.error('❌ Erreur affichage planning:', error);
      return {
        text: "Erreur lors de la récupération du planning",
        data: null,
      };
    }
  }

  /**
   * 📦 Vérifie le stock
   * Exemples: "vérifie stock COM2000", "stock airbag"
   */
  private async checkStock(command: VoiceCommand): Promise<VoiceResponse> {
    const query = command.params.query as string;

    if (!query) {
      return {
        text: "Je n'ai pas compris quel stock vérifier",
        data: null,
      };
    }

    console.log('📦 Vérification stock:', query);

    try {
      const { data: stock, error } = await supabase
        .from('stock_com2000')
        .select('*')
        .or(`reference.ilike.%${query}%,designation.ilike.%${query}%`)
        .limit(5);

      if (error) throw error;

      if (!stock || stock.length === 0) {
        return {
          text: `Aucun stock trouvé pour "${query}"`,
          data: { stock: [] },
        };
      }

      const firstItem = stock[0];
      const quantity = firstItem.quantite_stock;

      return {
        text: `Stock ${firstItem.designation}: ${quantity} unité${quantity > 1 ? 's' : ''}`,
        data: { stock },
      };
    } catch (error) {
      console.error('❌ Erreur vérification stock:', error);
      return {
        text: "Erreur lors de la vérification du stock",
        data: null,
      };
    }
  }

  /**
   * 🧾 Crée une facture
   * Exemples: "crée facture Dupont"
   */
  private async createFacture(command: VoiceCommand): Promise<VoiceResponse> {
    const query = command.params.query as string;

    if (!query) {
      return {
        text: "Je n'ai pas compris pour quel client créer la facture",
        data: null,
      };
    }

    console.log('🧾 Création facture pour:', query);

    // Recherche client
    try {
      const { data: clients, error } = await supabase
        .from('clients')
        .select('*')
        .ilike('nom', `%${query}%`)
        .limit(1);

      if (error) throw error;

      if (!clients || clients.length === 0) {
        return {
          text: `Client "${query}" non trouvé`,
          data: null,
        };
      }

      const client = clients[0];

      return {
        text: `Ouverture création facture pour ${client.nom}`,
        data: { client },
        action: () => {
          console.log('🧾 Ouverture formulaire facture:', client);
          // Navigation vers création facture
        },
      };
    } catch (error) {
      console.error('❌ Erreur création facture:', error);
      return {
        text: "Erreur lors de la préparation de la facture",
        data: null,
      };
    }
  }
}

// Singleton
export const voiceCommandExecutor = new VoiceCommandExecutor();

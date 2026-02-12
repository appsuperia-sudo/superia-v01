/**
 * SERVICE DASHBOARD INTELLIGENT
 * Prévisions et insights:
 * - Aujourd'hui: RDV, commodos en attente, colis, urgences
 * - Cette semaine: Annonces à renouveler, RDV, livraisons
 * - Ce mois: Tendances, objectifs, rappels
 */

import { supabase } from '@/integrations/supabase/client';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

// Shapes des résultats Supabase avec joins
interface RdvRow {
  id: string;
  date_intervention: string;
  type_intervention: string | null;
  clients: { nom: string; prenom: string | null } | null;
}

interface UrgentRow {
  id: string;
  type_intervention: string | null;
  priorite: string;
  clients: { nom: string; prenom: string | null } | null;
}

interface PackageRow {
  id: string;
  reference: string;
  fournisseur: string | null;
  date_livraison_prevue: string;
}

interface AnnonceRow {
  id: string;
  titre: string;
  plateforme: string;
  date_expiration: string;
}

interface MontantRow {
  montant_total: number | null;
}

export interface TodayInsights {
  rdvCount: number;
  rdvList: Array<{
    id: string;
    clientName: string;
    time: string;
    type: string;
  }>;

  commodosPendingCount: number;
  commodosReadyCount: number;

  expectedPackagesCount: number;
  expectedPackages: Array<{
    id: string;
    reference: string;
    supplier: string;
    expectedDate: Date;
  }>;

  urgentInterventionsCount: number;
  urgentInterventions: Array<{
    id: string;
    clientName: string;
    type: string;
    priority: string;
  }>;

  unpaidInvoicesCount: number;
  unpaidAmount: number;
}

export interface WeekInsights {
  rdvCount: number;
  rdvByDay: Record<string, number>;

  annoncesToRenewCount: number;
  annoncesToRenew: Array<{
    id: string;
    title: string;
    platform: string;
    expiresAt: Date;
  }>;

  expectedDeliveriesCount: number;

  scheduledInterventionsCount: number;

  stockAlertsCount: number;
}

export interface MonthInsights {
  rdvCount: number;
  interventionsCount: number;

  revenue: number;
  expenses: number;
  profit: number;

  newClientsCount: number;
  returningClientsCount: number;

  topServices: Array<{
    name: string;
    count: number;
    revenue: number;
  }>;

  stockToReorderCount: number;

  objectives: {
    revenueTarget: number;
    revenueProgress: number;
    clientsTarget: number;
    clientsProgress: number;
  };
}

class DashboardInsightsService {

  /**
   * AUJOURD'HUI - Vue détaillée journée
   */
  async getTodayInsights(): Promise<TodayInsights> {
    const today = new Date();
    const startDay = startOfDay(today);
    const endDay = endOfDay(today);

    try {
      // 1. RDV aujourd'hui
      const { data: rdvData } = await supabase
        .from('interventions')
        .select(`
          id,
          date_intervention,
          type_intervention,
          clients!inner(nom, prenom)
        `)
        .gte('date_intervention', startDay.toISOString())
        .lte('date_intervention', endDay.toISOString())
        .order('date_intervention', { ascending: true });

      const rdvList = (rdvData || []).map((rdv: RdvRow) => ({
        id: rdv.id,
        clientName: rdv.clients ? `${rdv.clients.prenom || ''} ${rdv.clients.nom}`.trim() : 'Client inconnu',
        time: new Date(rdv.date_intervention).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        type: rdv.type_intervention || 'Intervention',
      }));

      // 2. Commodos en attente/réparation
      const { count: commodosPending } = await supabase
        .from('interventions')
        .select('*', { count: 'exact', head: true })
        .eq('statut', 'en_attente');

      const { count: commodosReady } = await supabase
        .from('interventions')
        .select('*', { count: 'exact', head: true })
        .eq('statut', 'termine')
        .is('date_recuperation', null);

      // 3. Colis attendus aujourd'hui
      const { data: packagesData } = await supabase
        .from('stock_commandes')
        .select('id, reference, fournisseur, date_livraison_prevue')
        .eq('statut', 'en_cours')
        .gte('date_livraison_prevue', startDay.toISOString())
        .lte('date_livraison_prevue', endDay.toISOString());

      const expectedPackages = (packagesData || []).map((pkg: PackageRow) => ({
        id: pkg.id,
        reference: pkg.reference,
        supplier: pkg.fournisseur || 'Fournisseur inconnu',
        expectedDate: new Date(pkg.date_livraison_prevue),
      }));

      // 4. Interventions urgentes
      const { data: urgentData } = await supabase
        .from('interventions')
        .select(`
          id,
          type_intervention,
          priorite,
          clients!inner(nom, prenom)
        `)
        .eq('priorite', 'urgent')
        .neq('statut', 'termine');

      const urgentInterventions = (urgentData || []).map((urgent: UrgentRow) => ({
        id: urgent.id,
        clientName: urgent.clients ? `${urgent.clients.prenom || ''} ${urgent.clients.nom}`.trim() : 'Client inconnu',
        type: urgent.type_intervention || 'Intervention',
        priority: urgent.priorite,
      }));

      // 5. Factures impayées
      const { data: unpaidData } = await supabase
        .from('factures')
        .select('montant_total')
        .eq('statut', 'en_attente');

      const unpaidAmount = (unpaidData || []).reduce((sum: number, f: MontantRow) => sum + (f.montant_total || 0), 0);

      return {
        rdvCount: rdvList.length,
        rdvList,
        commodosPendingCount: commodosPending || 0,
        commodosReadyCount: commodosReady || 0,
        expectedPackagesCount: expectedPackages.length,
        expectedPackages,
        urgentInterventionsCount: urgentInterventions.length,
        urgentInterventions,
        unpaidInvoicesCount: unpaidData?.length || 0,
        unpaidAmount,
      };

    } catch (error) {
      console.error('Erreur getTodayInsights:', error);
      throw error;
    }
  }

  /**
   * CETTE SEMAINE - Vue hebdomadaire
   */
  async getWeekInsights(): Promise<WeekInsights> {
    const today = new Date();
    const startWeekDate = startOfWeek(today, { weekStartsOn: 1 }); // Lundi
    const endWeekDate = endOfWeek(today, { weekStartsOn: 1 }); // Dimanche

    try {
      // 1. RDV de la semaine
      const { data: rdvData } = await supabase
        .from('interventions')
        .select('date_intervention')
        .gte('date_intervention', startWeekDate.toISOString())
        .lte('date_intervention', endWeekDate.toISOString());

      // Grouper par jour
      const rdvByDay: Record<string, number> = {};
      (rdvData || []).forEach((rdv: { date_intervention: string }) => {
        const day = new Date(rdv.date_intervention).toLocaleDateString('fr-FR', { weekday: 'short' });
        rdvByDay[day] = (rdvByDay[day] || 0) + 1;
      });

      // 2. Annonces à renouveler cette semaine
      const { data: annoncesData } = await supabase
        .from('annonces')
        .select('id, titre, plateforme, date_expiration')
        .eq('statut', 'active')
        .gte('date_expiration', today.toISOString())
        .lte('date_expiration', endWeekDate.toISOString());

      const annoncesToRenew = (annoncesData || []).map((annonce: AnnonceRow) => ({
        id: annonce.id,
        title: annonce.titre,
        platform: annonce.plateforme,
        expiresAt: new Date(annonce.date_expiration),
      }));

      // 3. Livraisons attendues cette semaine
      const { count: deliveriesCount } = await supabase
        .from('stock_commandes')
        .select('*', { count: 'exact', head: true })
        .eq('statut', 'en_cours')
        .gte('date_livraison_prevue', startWeekDate.toISOString())
        .lte('date_livraison_prevue', endWeekDate.toISOString());

      // 4. Interventions planifiées
      const { count: interventionsCount } = await supabase
        .from('interventions')
        .select('*', { count: 'exact', head: true })
        .gte('date_intervention', startWeekDate.toISOString())
        .lte('date_intervention', endWeekDate.toISOString());

      // 5. Alertes stock
      const { count: stockAlertsCount } = await supabase
        .from('stock')
        .select('*', { count: 'exact', head: true })
        .filter('stock_actuel', 'lt', 'stock_minimum');

      return {
        rdvCount: rdvData?.length || 0,
        rdvByDay,
        annoncesToRenewCount: annoncesToRenew.length,
        annoncesToRenew,
        expectedDeliveriesCount: deliveriesCount || 0,
        scheduledInterventionsCount: interventionsCount || 0,
        stockAlertsCount: stockAlertsCount || 0,
      };

    } catch (error) {
      console.error('Erreur getWeekInsights:', error);
      throw error;
    }
  }

  /**
   * CE MOIS - Vue mensuelle avec objectifs
   */
  async getMonthInsights(): Promise<MonthInsights> {
    const today = new Date();
    const startMonthDate = startOfMonth(today);
    const endMonthDate = endOfMonth(today);

    try {
      // 1. RDV et interventions du mois
      const { count: rdvCount } = await supabase
        .from('interventions')
        .select('*', { count: 'exact', head: true })
        .gte('date_intervention', startMonthDate.toISOString())
        .lte('date_intervention', endMonthDate.toISOString());

      // 2. Revenus et dépenses
      const { data: facturesData } = await supabase
        .from('factures')
        .select('montant_total')
        .gte('created_at', startMonthDate.toISOString())
        .lte('created_at', endMonthDate.toISOString())
        .eq('statut', 'payee');

      const revenue = (facturesData || []).reduce((sum: number, f: MontantRow) => sum + (f.montant_total || 0), 0);

      // Dépenses (commandes stock)
      const { data: commandesData } = await supabase
        .from('stock_commandes')
        .select('montant_total')
        .gte('created_at', startMonthDate.toISOString())
        .lte('created_at', endMonthDate.toISOString());

      const expenses = (commandesData || []).reduce((sum: number, c: MontantRow) => sum + (c.montant_total || 0), 0);

      // 3. Nouveaux vs anciens clients
      const { count: newClientsCount } = await supabase
        .from('clients')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', startMonthDate.toISOString())
        .lte('created_at', endMonthDate.toISOString());

      // 4. Top services (TODO: adapter selon votre structure)
      const topServices = [
        { name: 'Chaudière', count: 12, revenue: 4500 },
        { name: 'Climatisation', count: 8, revenue: 3200 },
        { name: 'Plomberie', count: 15, revenue: 2800 },
      ];

      // 5. Stock à réapprovisionner
      const { count: stockToReorderCount } = await supabase
        .from('stock')
        .select('*', { count: 'exact', head: true })
        .filter('stock_actuel', 'lt', 'stock_minimum');

      // 6. Objectifs (à personnaliser)
      const revenueTarget = 15000; // €/mois
      const clientsTarget = 50;

      return {
        rdvCount: rdvCount || 0,
        interventionsCount: rdvCount || 0,
        revenue,
        expenses,
        profit: revenue - expenses,
        newClientsCount: newClientsCount || 0,
        returningClientsCount: (rdvCount || 0) - (newClientsCount || 0),
        topServices,
        stockToReorderCount: stockToReorderCount || 0,
        objectives: {
          revenueTarget,
          revenueProgress: (revenue / revenueTarget) * 100,
          clientsTarget,
          clientsProgress: ((newClientsCount || 0) / clientsTarget) * 100,
        },
      };

    } catch (error) {
      console.error('Erreur getMonthInsights:', error);
      throw error;
    }
  }
}

export const dashboardInsights = new DashboardInsightsService();

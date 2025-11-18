import { supabase } from '@/integrations/supabase/client';

export interface BlockedNumber {
  id: string;
  telephone: string;
  raison: string;
  type_menace: 'spam' | 'arnaque' | 'harcelement' | 'autre' | null;
  source: 'manual' | 'auto' | 'risk-based';
  blocked_at: string;
  created_by: string | null;
  updated_at: string;
}

export interface BlockedCallLog {
  id: string;
  telephone: string;
  blocked_number_id: string | null;
  blocked_at: string;
  call_direction: 'incoming' | 'outgoing';
  created_by: string | null;
}

export interface CreateBlockedNumberData {
  telephone: string;
  raison: string;
  type_menace?: 'spam' | 'arnaque' | 'harcelement' | 'autre';
  source?: 'manual' | 'auto' | 'risk-based';
}

class BlockedNumbersService {
  /**
   * Récupère tous les numéros bloqués de l'utilisateur connecté
   */
  async getAll(): Promise<BlockedNumber[]> {
    console.log('[BlockedNumbersService] Fetching all blocked numbers');

    const { data, error } = await supabase
      .from('blocked_numbers')
      .select('*')
      .order('blocked_at', { ascending: false });

    if (error) {
      console.error('[BlockedNumbersService] Error fetching blocked numbers:', error);
      throw error;
    }

    console.log(`[BlockedNumbersService] Fetched ${data?.length || 0} blocked numbers`);
    return data || [];
  }

  /**
   * Bloque un numéro de téléphone
   */
  async blockNumber(data: CreateBlockedNumberData): Promise<BlockedNumber> {
    console.log('[BlockedNumbersService] Blocking number:', data.telephone);

    const { data: user } = await supabase.auth.getUser();

    const { data: blocked, error } = await supabase
      .from('blocked_numbers')
      .insert({
        telephone: data.telephone,
        raison: data.raison,
        type_menace: data.type_menace || 'autre',
        source: data.source || 'manual',
        created_by: user.user?.id,
      })
      .select()
      .single();

    if (error) {
      console.error('[BlockedNumbersService] Error blocking number:', error);
      throw error;
    }

    console.log('[BlockedNumbersService] Number blocked successfully:', blocked.id);
    return blocked;
  }

  /**
   * Débloque un numéro (supprime de la liste)
   */
  async unblockNumber(id: string): Promise<void> {
    console.log('[BlockedNumbersService] Unblocking number:', id);

    const { error } = await supabase
      .from('blocked_numbers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[BlockedNumbersService] Error unblocking number:', error);
      throw error;
    }

    console.log('[BlockedNumbersService] Number unblocked successfully');
  }

  /**
   * Supprime un numéro bloqué
   */
  async deleteNumber(id: string): Promise<void> {
    console.log('[BlockedNumbersService] Deleting blocked number:', id);

    const { error } = await supabase
      .from('blocked_numbers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[BlockedNumbersService] Error deleting blocked number:', error);
      throw error;
    }

    console.log('[BlockedNumbersService] Blocked number deleted successfully');
  }

  /**
   * Vérifie si un numéro est bloqué
   */
  async isBlocked(telephone: string): Promise<boolean> {
    console.log('[BlockedNumbersService] Checking if number is blocked:', telephone);

    const { data, error } = await supabase
      .from('blocked_numbers')
      .select('id')
      .eq('telephone', telephone)
      .maybeSingle();

    if (error) {
      console.error('[BlockedNumbersService] Error checking blocked status:', error);
      return false;
    }

    const blocked = !!data;
    console.log(`[BlockedNumbersService] Number ${telephone} is ${blocked ? 'blocked' : 'not blocked'}`);
    return blocked;
  }

  /**
   * Enregistre un appel bloqué dans l'historique
   */
  async logBlockedCall(telephone: string, blockedNumberId?: string): Promise<void> {
    console.log('[BlockedNumbersService] Logging blocked call:', telephone);

    const { data: user } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('blocked_calls_log')
      .insert({
        telephone,
        blocked_number_id: blockedNumberId || null,
        call_direction: 'incoming',
        created_by: user.user?.id,
      });

    if (error) {
      console.error('[BlockedNumbersService] Error logging blocked call:', error);
      throw error;
    }

    console.log('[BlockedNumbersService] Blocked call logged successfully');
  }

  /**
   * Récupère l'historique des appels bloqués pour un numéro
   */
  async getBlockedCallsHistory(telephone: string): Promise<BlockedCallLog[]> {
    console.log('[BlockedNumbersService] Fetching blocked calls history for:', telephone);

    const { data, error } = await supabase
      .from('blocked_calls_log')
      .select('*')
      .eq('telephone', telephone)
      .order('blocked_at', { ascending: false });

    if (error) {
      console.error('[BlockedNumbersService] Error fetching blocked calls history:', error);
      throw error;
    }

    console.log(`[BlockedNumbersService] Fetched ${data?.length || 0} blocked calls for ${telephone}`);
    return data || [];
  }

  /**
   * Compte le nombre d'appels bloqués pour un numéro
   */
  async countBlockedCalls(blockedNumberId: string): Promise<number> {
    const { count, error } = await supabase
      .from('blocked_calls_log')
      .select('*', { count: 'exact', head: true })
      .eq('blocked_number_id', blockedNumberId);

    if (error) {
      console.error('[BlockedNumbersService] Error counting blocked calls:', error);
      return 0;
    }

    return count || 0;
  }
}

export const blockedNumbersService = new BlockedNumbersService();

import { useQueries, UseQueryResult } from '@tanstack/react-query';
import { callService, CallStats } from '@/services/callService';
import { smartSMSService, SMSStats } from '@/services/smartSMSService';
import { clientService, ClientRiskStats } from '@/services/clientService';

interface DashboardData {
  callStats: CallStats | undefined;
  smsStats: SMSStats | undefined;
  clientRiskStats: ClientRiskStats | undefined;
}

interface DashboardQueryResult {
  data: DashboardData;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
}

export function useDashboardStats(filters?: { continent?: string; isFrancophone?: boolean; riskLevel?: string }): DashboardQueryResult {
  const results = useQueries({
    queries: [
      {
        queryKey: ['dashboard', 'callStats'],
        queryFn: () => callService.getGlobalCallStats(),
        staleTime: 60 * 1000, // 1 minute
      },
      {
        queryKey: ['dashboard', 'smsStats'],
        queryFn: () => smartSMSService.getGlobalSmsStats(),
        staleTime: 60 * 1000, // 1 minute
      },
      {
        queryKey: ['dashboard', 'clientRiskStats', filters],
        queryFn: () => clientService.getGlobalClientRiskStats(filters),
        staleTime: 60 * 1000, // 1 minute
      },
    ],
  });

  const isLoading = results.some(result => result.isLoading);
  const isError = results.some(result => result.isError);
  const error = results.find(result => result.isError)?.error;

  const data: DashboardData = {
    callStats: results[0].data as CallStats | undefined,
    smsStats: results[1].data as SMSStats | undefined,
    clientRiskStats: results[2].data as ClientRiskStats | undefined,
  };

  return { data, isLoading, isError, error };
}

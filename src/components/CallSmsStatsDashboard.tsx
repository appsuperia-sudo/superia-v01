
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { callService } from '../services/callService';
import { smsProcessingService, SmsStats } from '../services/smsProcessingService';
import { CallStats } from '../services/callService';
import { Phone, Mail, Clock, TrendingUp, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const StatBox: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
  <div className="col-span-1">
    <Card className={`${color} text-white border-0`}>
      <CardContent className="p-6 text-center">
        <div className="flex justify-center mb-2">
          {icon}
        </div>
        <div className="text-3xl font-bold mb-1">{value}</div>
        <p className="text-sm opacity-90">{title}</p>
      </CardContent>
    </Card>
  </div>
);

const CallSmsStatsDashboard: React.FC = () => {
  const { data: callStats, isLoading: isLoadingCalls, error: callError } = useQuery<CallStats, Error>({
    queryKey: ['globalCallStats'],
    queryFn: () => callService.getGlobalCallStats(),
  });

  const { data: smsStats, isLoading: isLoadingSms, error: smsError } = useQuery<SmsStats, Error>({
    queryKey: ['globalSmsStats'],
    queryFn: () => smsProcessingService.getGlobalSmsStats(),
  });

  if (isLoadingCalls || isLoadingSms) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Chargement des statistiques...</span>
      </div>
    );
  }

  if (callError || smsError) {
    return (
      <div className="text-center p-8">
        <p className="text-red-500">Erreur de chargement des statistiques.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistiques Appels */}
      <Card className="bg-slate-800/50 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Statistiques d'Appels
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <StatBox title="Total Appels" value={callStats?.total ?? 0} icon={<Phone size={24} />} color="bg-blue-600" />
            <StatBox title="Entrants" value={callStats?.incoming ?? 0} icon={<Phone size={24} />} color="bg-green-600" />
            <StatBox title="Sortants" value={callStats?.outgoing ?? 0} icon={<Phone size={24} />} color="bg-yellow-600" />
            <StatBox title="Manqués" value={callStats?.missed ?? 0} icon={<Phone size={24} />} color="bg-red-600" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <StatBox title="Durée Totale" value={`${callStats?.totalDuration ?? 0} min`} icon={<Clock size={24} />} color="bg-purple-600" />
            <StatBox title="Dernier Appel" value={callStats?.lastCallDate ? new Date(callStats.lastCallDate).toLocaleDateString('fr-FR') : 'N/A'} icon={<Clock size={24} />} color="bg-gray-600" />
          </div>
        </CardContent>
      </Card>

      {/* Statistiques SMS */}
      <Card className="bg-slate-800/50 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Statistiques SMS
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatBox title="Total SMS" value={smsStats?.total ?? 0} icon={<Mail size={24} />} color="bg-blue-600" />
            <StatBox title="Entrants" value={smsStats?.incoming ?? 0} icon={<Mail size={24} />} color="bg-green-600" />
            <StatBox title="Sortants" value={smsStats?.outgoing ?? 0} icon={<Mail size={24} />} color="bg-yellow-600" />
            <StatBox title="Dernier SMS" value={smsStats?.lastSmsDate ? new Date(smsStats.lastSmsDate).toLocaleDateString('fr-FR') : 'N/A'} icon={<Clock size={24} />} color="bg-gray-600" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CallSmsStatsDashboard;

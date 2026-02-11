/**
 * CallerIdCard - Fiche Appelant Compacte (Caller ID Overlay)
 *
 * Composant React affichant les infos client enrichies lors d'un appel.
 * Utilisé dans l'app pour :
 * - Preview/debug dans les settings ou le dashboard
 * - Affichage in-app quand l'overlay natif n'est pas disponible
 *
 * Le vrai overlay par-dessus l'écran d'appel est natif (CallService.java),
 * mais ce composant sert de modèle visuel et de fallback.
 *
 * SUPERIA V1.2
 */

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { CallerIdOverlayData } from '@/services/callerIdService';
import { callerIdService } from '@/services/callerIdService';
import {
  User,
  Car,
  Wrench,
  BadgeEuro,
  AlertTriangle,
  ShieldAlert,
  Phone,
  Clock,
} from 'lucide-react';

interface CallerIdCardProps {
  data: CallerIdOverlayData;
  compact?: boolean;
}

const STATUT_CONFIG: Record<string, { label: string; className: string }> = {
  vip: { label: 'VIP', className: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  interessant: { label: 'Int\u00e9ressant', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  commun: { label: 'Client', className: 'bg-slate-500/20 text-slate-400 border-slate-500/30' },
  negatif: { label: 'N\u00e9gatif', className: 'bg-red-500/20 text-red-400 border-red-500/30' },
};

const RISQUE_CONFIG: Record<string, { label: string; className: string }> = {
  'Faible': { label: 'Risque faible', className: 'text-green-400' },
  'Moyen': { label: 'Risque moyen', className: 'text-yellow-400' },
  '\u00c9lev\u00e9': { label: 'Risque \u00e9lev\u00e9', className: 'text-orange-400' },
  'TR\u00c8S \u00c9LEV\u00c9': { label: 'DANGER', className: 'text-red-400 font-bold' },
};

export function CallerIdCard({ data, compact = false }: CallerIdCardProps) {
  if (!data.found) {
    return (
      <Card className="bg-slate-800/90 border-slate-700 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
              <Phone className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <p className="text-white font-medium">Num\u00e9ro inconnu</p>
              <p className="text-slate-400 text-sm">{data.phoneNumber}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statutConfig = STATUT_CONFIG[data.statut ?? 'commun'];
  const risqueConfig = data.risqueArnaque ? RISQUE_CONFIG[data.risqueArnaque] : null;
  const vehicule = [data.vehiculeMarque, data.vehiculeModele].filter(Boolean).join(' ');
  const fullName = [data.nom, data.prenom].filter(Boolean).join(' ');

  if (compact) {
    return (
      <Card className="bg-slate-800/90 border-slate-700 backdrop-blur-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <User className="w-4 h-4 text-green-400 shrink-0" />
              <span className="text-white font-medium truncate">{fullName}</span>
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 shrink-0 ${statutConfig.className}`}>
                {statutConfig.label}
              </Badge>
            </div>
            {vehicule && (
              <span className="text-slate-400 text-xs truncate ml-2">{vehicule}</span>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-800/90 border-slate-700 backdrop-blur-sm">
      <CardContent className="p-4 space-y-3">
        {/* Header: Nom + Statut */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-green-400" />
            </div>
            <div className="min-w-0">
              <p className="text-white font-semibold text-lg truncate">{fullName}</p>
              <p className="text-slate-400 text-sm">{data.phoneNumber}</p>
            </div>
          </div>
          <Badge variant="outline" className={`shrink-0 ${statutConfig.className}`}>
            {statutConfig.label}
          </Badge>
        </div>

        {/* Infos business : grille 2x2 */}
        <div className="grid grid-cols-2 gap-2">
          {/* V\u00e9hicule */}
          {vehicule && (
            <div className="flex items-center gap-2 text-sm">
              <Car className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-slate-300 truncate">
                {vehicule}
                {data.vehiculeAnnee ? ` (${data.vehiculeAnnee})` : ''}
              </span>
            </div>
          )}

          {/* CA Total */}
          <div className="flex items-center gap-2 text-sm">
            <BadgeEuro className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-300">
              CA: {callerIdService.formatCA(data.caTotal)}
            </span>
          </div>

          {/* Interventions */}
          <div className="flex items-center gap-2 text-sm">
            <Wrench className="w-4 h-4 text-purple-400 shrink-0" />
            <span className="text-slate-300">
              {data.nombreInterventions ?? 0} intervention{(data.nombreInterventions ?? 0) > 1 ? 's' : ''}
            </span>
          </div>

          {/* Derni\u00e8re intervention */}
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-slate-300">
              {callerIdService.formatLastIntervention(data.derniereIntervention)}
            </span>
          </div>
        </div>

        {/* Alertes : risque + note s\u00e9curit\u00e9 */}
        {(risqueConfig || data.noteSecurite) && (
          <div className="space-y-1">
            {risqueConfig && (
              <div className="flex items-center gap-2 text-sm">
                <AlertTriangle className={`w-4 h-4 shrink-0 ${risqueConfig.className}`} />
                <span className={risqueConfig.className}>{risqueConfig.label}</span>
                {data.actionRecommandee && (
                  <span className="text-slate-500 text-xs">({data.actionRecommandee})</span>
                )}
              </div>
            )}
            {data.noteSecurite && (
              <div className="flex items-start gap-2 text-sm">
                <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="text-red-300 text-xs">{data.noteSecurite}</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default CallerIdCard;

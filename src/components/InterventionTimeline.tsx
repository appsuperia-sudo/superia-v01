import { CheckCircle, Clock, Package, Wrench, Truck, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Intervention } from "@/services/interventionService";

interface InterventionTimelineProps {
  intervention: Intervention;
}

export default function InterventionTimeline({ intervention }: InterventionTimelineProps) {
  const statuts = [
    { key: 'recu', label: 'Reçu', icon: Package, color: 'blue' },
    { key: 'diagnostic', label: 'Diagnostic', icon: Clock, color: 'yellow' },
    { key: 'commande_pieces', label: 'Commande pièces', icon: Package, color: 'purple' },
    { key: 'en_cours', label: 'En cours', icon: Wrench, color: 'orange' },
    { key: 'termine', label: 'Terminé', icon: CheckCircle, color: 'green' },
    { key: 'livre', label: 'Livré', icon: Truck, color: 'emerald' },
    { key: 'facture', label: 'Facturé', icon: FileText, color: 'slate' }
  ];

  const currentIndex = statuts.findIndex(s => s.key === intervention.statut);

  const getStepColor = (index: number) => {
    if (index < currentIndex) return 'text-green-400 bg-green-500/20 border-green-500';
    if (index === currentIndex) return 'text-orange-400 bg-orange-500/20 border-orange-500';
    return 'text-slate-500 bg-slate-700/20 border-slate-600';
  };

  const getLineColor = (index: number) => {
    if (index < currentIndex) return 'bg-green-500';
    return 'bg-slate-600';
  };

  const getDate = (statutKey: string) => {
    switch (statutKey) {
      case 'recu':
        return intervention.date_reception;
      case 'en_cours':
        return intervention.date_debut_travail;
      case 'termine':
        return intervention.date_fin_travail;
      case 'livre':
        return intervention.date_livraison;
      default:
        return null;
    }
  };

  return (
    <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
      <CardContent className="p-6">
        <h3 className="text-white font-semibold mb-6 flex items-center gap-2">
          📊 Timeline intervention
        </h3>

        <div className="relative">
          {statuts.map((statut, index) => {
            const Icon = statut.icon;
            const date = getDate(statut.key);
            const isPassed = index < currentIndex;
            const isCurrent = index === currentIndex;

            return (
              <div key={statut.key} className="relative">
                <div className="flex items-center gap-4 mb-6">
                  {/* Icon */}
                  <div className={`flex-shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${getStepColor(index)}`}>
                    {isPassed ? (
                      <CheckCircle size={20} className="text-green-400" />
                    ) : (
                      <Icon size={20} />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <p className={`font-medium ${isCurrent ? 'text-orange-400' : isPassed ? 'text-green-400' : 'text-slate-500'}`}>
                      {statut.label}
                    </p>
                    {date && (
                      <p className="text-xs text-slate-400 mt-1">
                        {new Date(date).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    )}
                    {isCurrent && !date && (
                      <p className="text-xs text-orange-400 mt-1">⏳ En cours...</p>
                    )}
                  </div>

                  {/* Status badge */}
                  {isPassed && (
                    <CheckCircle size={16} className="text-green-400" />
                  )}
                  {isCurrent && (
                    <Clock size={16} className="text-orange-400 animate-pulse" />
                  )}
                </div>

                {/* Connecting line */}
                {index < statuts.length - 1 && (
                  <div className={`absolute left-5 top-10 w-0.5 h-6 transition-all ${getLineColor(index)}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="mt-6 pt-4 border-t border-slate-600 space-y-2 text-sm">
          <div className="flex justify-between text-slate-400">
            <span>Durée estimée:</span>
            <span className="text-white">{intervention.duree_estimee || '—'}h</span>
          </div>
          {intervention.duree_reelle && (
            <div className="flex justify-between text-slate-400">
              <span>Durée réelle:</span>
              <span className={intervention.duree_reelle > (intervention.duree_estimee || 0) ? 'text-orange-400' : 'text-green-400'}>
                {intervention.duree_reelle}h
              </span>
            </div>
          )}
          <div className="flex justify-between text-slate-400">
            <span>Main d'œuvre:</span>
            <span className="text-white">{intervention.cout_main_oeuvre}€</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Pièces:</span>
            <span className="text-white">{intervention.cout_pieces}€</span>
          </div>
          <div className="flex justify-between text-slate-400 font-semibold pt-2 border-t border-slate-600">
            <span>Total:</span>
            <span className="text-green-400">{(intervention.prix_final || intervention.prix_estime || 0)}€</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

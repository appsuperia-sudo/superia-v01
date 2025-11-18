import { memo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Shield, ShieldAlert, ShieldX, AlertTriangle, Ban } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Composant RiskBadge - Badge de risque d'arnaque réutilisable
 *
 * Affiche le niveau de risque avec couleur et icône appropriées
 * Utilisé dans: Clients.tsx, RiskClientsPage.tsx, ClientDetailModal.tsx
 *
 * @param riskLevel - Niveau de risque: 'Faible', 'Moyen', 'Élevé', 'TRÈS ÉLEVÉ'
 * @param actionRecommended - Action recommandée: 'BLOQUER', 'Vérifier', 'Prudence', etc.
 * @param variant - Variante d'affichage: 'default' (badge seul) ou 'detailed' (badge + action)
 * @param size - Taille: 'sm', 'md', 'lg'
 * @param className - Classes CSS supplémentaires
 */

export interface RiskBadgeProps {
  riskLevel?: string | null;
  actionRecommended?: string | null;
  variant?: 'default' | 'detailed';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const RiskBadge = memo(({
  riskLevel,
  actionRecommended,
  variant = 'default',
  size = 'md',
  className,
}: RiskBadgeProps) => {
  // Si pas de risque ou risque faible, ne rien afficher
  if (!riskLevel || riskLevel === 'Faible') {
    return null;
  }

  // Configuration selon niveau de risque
  const riskConfig = getRiskConfig(riskLevel);

  // Classes selon taille
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  const Icon = riskConfig.icon;
  const iconSize = iconSizes[size];

  if (variant === 'detailed' && actionRecommended) {
    // Mode détaillé: Risque + Action recommandée
    return (
      <div className={cn('flex flex-col gap-1', className)}>
        {/* Badge risque */}
        <Badge
          variant="destructive"
          className={cn(
            'flex items-center gap-1.5 font-medium',
            riskConfig.bgColor,
            riskConfig.textColor,
            riskConfig.borderColor,
            'border',
            sizeClasses[size]
          )}
        >
          <Icon size={iconSize} className="flex-shrink-0" />
          <span>{riskLevel}</span>
        </Badge>

        {/* Badge action recommandée */}
        <Badge
          variant="outline"
          className={cn(
            'flex items-center gap-1.5 font-medium',
            getActionConfig(actionRecommended).bgColor,
            getActionConfig(actionRecommended).textColor,
            getActionConfig(actionRecommended).borderColor,
            'border',
            sizeClasses[size]
          )}
        >
          {getActionIcon(actionRecommended, iconSize)}
          <span>{actionRecommended}</span>
        </Badge>
      </div>
    );
  }

  // Mode par défaut: Badge risque seul
  return (
    <Badge
      variant="destructive"
      className={cn(
        'flex items-center gap-1.5 font-medium',
        riskConfig.bgColor,
        riskConfig.textColor,
        riskConfig.borderColor,
        'border',
        sizeClasses[size],
        className
      )}
    >
      <Icon size={iconSize} className="flex-shrink-0" />
      <span>{riskLevel}</span>
    </Badge>
  );
});

RiskBadge.displayName = 'RiskBadge';

export default RiskBadge;

// ============================================
// HELPERS
// ============================================

/**
 * Configuration visuelle selon niveau de risque
 */
function getRiskConfig(riskLevel: string) {
  const normalized = riskLevel.toLowerCase().trim();

  if (normalized.includes('très') || normalized.includes('tres') || normalized === 'très élevé') {
    return {
      icon: ShieldX,
      bgColor: 'bg-red-600 hover:bg-red-700',
      textColor: 'text-white',
      borderColor: 'border-red-700',
    };
  }

  if (normalized.includes('élevé') || normalized.includes('eleve') || normalized === 'élevé') {
    return {
      icon: ShieldAlert,
      bgColor: 'bg-orange-500 hover:bg-orange-600',
      textColor: 'text-white',
      borderColor: 'border-orange-600',
    };
  }

  if (normalized.includes('moyen')) {
    return {
      icon: AlertTriangle,
      bgColor: 'bg-yellow-500 hover:bg-yellow-600',
      textColor: 'text-slate-900',
      borderColor: 'border-yellow-600',
    };
  }

  // Fallback (faible ou inconnu)
  return {
    icon: Shield,
    bgColor: 'bg-green-500 hover:bg-green-600',
    textColor: 'text-white',
    borderColor: 'border-green-600',
  };
}

/**
 * Configuration action recommandée
 */
function getActionConfig(action: string) {
  const normalized = action.toLowerCase().trim();

  if (normalized === 'bloquer') {
    return {
      bgColor: 'bg-red-50 hover:bg-red-100',
      textColor: 'text-red-700',
      borderColor: 'border-red-300',
    };
  }

  if (normalized.includes('vérifier') || normalized.includes('verifier')) {
    return {
      bgColor: 'bg-orange-50 hover:bg-orange-100',
      textColor: 'text-orange-700',
      borderColor: 'border-orange-300',
    };
  }

  if (normalized.includes('prudence')) {
    return {
      bgColor: 'bg-yellow-50 hover:bg-yellow-100',
      textColor: 'text-yellow-700',
      borderColor: 'border-yellow-300',
    };
  }

  // Default
  return {
    bgColor: 'bg-slate-50 hover:bg-slate-100',
    textColor: 'text-slate-700',
    borderColor: 'border-slate-300',
  };
}

/**
 * Icône action recommandée
 */
function getActionIcon(action: string, size: number) {
  const normalized = action.toLowerCase().trim();

  if (normalized === 'bloquer') {
    return <Ban size={size} className="flex-shrink-0" />;
  }

  if (normalized.includes('vérifier') || normalized.includes('verifier')) {
    return <AlertTriangle size={size} className="flex-shrink-0" />;
  }

  if (normalized.includes('prudence')) {
    return <ShieldAlert size={size} className="flex-shrink-0" />;
  }

  return <Shield size={size} className="flex-shrink-0" />;
}

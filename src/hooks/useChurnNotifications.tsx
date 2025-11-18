/**
 * 🔔 Hook Notifications Anti-Churn Automatiques
 * SUPERIA V1.0 - Détection proactive clients à risque
 */

import { useEffect, useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { churnPredictionService } from '@/services/churnPredictionService';
import { ChurnPrediction } from '@/types/churn';

export interface ChurnNotificationConfig {
  enabled: boolean;
  checkInterval: number; // ms (défaut: 5 min)
  minRiskLevel: 'medium' | 'high' | 'critical'; // Niveau min pour notifier
  soundEnabled: boolean;
  maxNotificationsPerSession: number;
}

const DEFAULT_CONFIG: ChurnNotificationConfig = {
  enabled: true,
  checkInterval: 300000, // 5 minutes
  minRiskLevel: 'critical',
  soundEnabled: false,
  maxNotificationsPerSession: 10,
};

export function useChurnNotifications(
  config: Partial<ChurnNotificationConfig> = {}
) {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  const { toast } = useToast();

  const [notifiedClients, setNotifiedClients] = useState<Set<string>>(new Set());
  const [notificationCount, setNotificationCount] = useState(0);
  const [isActive, setIsActive] = useState(finalConfig.enabled);
  const [criticalClients, setCriticalClients] = useState<ChurnPrediction[]>([]);

  /**
   * Vérifie les clients à risque
   */
  const checkChurnRisks = useCallback(async () => {
    if (!isActive) return;
    if (notificationCount >= finalConfig.maxNotificationsPerSession) {
      console.log('⚠️ Max notifications atteint pour cette session');
      return;
    }

    try {
      console.log('🔍 Vérification clients à risque...');

      // Récupérer clients à risque selon config
      const minRiskScore = {
        medium: 50,
        high: 70,
        critical: 85,
      }[finalConfig.minRiskLevel];

      const atRiskClients = await churnPredictionService.getClientsAtRisk(minRiskScore);

      // Filtrer nouveaux clients (pas encore notifiés)
      const newCriticalClients = atRiskClients.filter(
        (client) => !notifiedClients.has(client.client_id)
      );

      if (newCriticalClients.length > 0) {
        console.log(`🚨 ${newCriticalClients.length} nouveaux clients à risque détectés`);

        // Notifier pour chaque nouveau client critique
        newCriticalClients.slice(0, 3).forEach((prediction) => {
          notifyClient(prediction);
        });

        // Si plus de 3, notification groupée
        if (newCriticalClients.length > 3) {
          toast({
            title: '🚨 Alerte Churn Multiple',
            description: `${newCriticalClients.length} clients critiques détectés. Voir dashboard ML.`,
            duration: 10000,
          });
        }

        // Mettre à jour liste notifiés
        const newNotified = new Set(notifiedClients);
        newCriticalClients.forEach((c) => newNotified.add(c.client_id));
        setNotifiedClients(newNotified);
        setNotificationCount((prev) => prev + newCriticalClients.length);

        // Sauvegarder pour dashboard
        setCriticalClients(atRiskClients);
      } else {
        console.log('✅ Aucun nouveau client à risque');
      }
    } catch (error) {
      console.error('❌ Erreur vérification churn:', error);
    }
  }, [
    isActive,
    notifiedClients,
    notificationCount,
    finalConfig.minRiskLevel,
    finalConfig.maxNotificationsPerSession,
    toast,
  ]);

  /**
   * Notifie pour un client spécifique
   */
  const notifyClient = useCallback(
    (prediction: ChurnPrediction) => {
      const client = prediction.client;
      if (!client) return;

      // Icône selon niveau risque
      const icon = {
        low: '🟢',
        medium: '🟡',
        high: '🟠',
        critical: '🔴',
      }[prediction.risk_level];

      // Son (optionnel)
      if (finalConfig.soundEnabled) {
        const audio = new Audio('/notification.mp3');
        audio.play().catch(() => console.log('🔇 Son notification désactivé'));
      }

      // Toast notification
      const description = `Risque: ${prediction.churn_risk}% • CA: ${prediction.lifetime_value}€\n${prediction.recommended_actions?.[0] || 'Action requise'}`;

      toast({
        title: `${icon} Client à risque: ${client.nom}`,
        description,
        duration: 15000, // 15s
        action: (
          <ToastAction
            altText="Voir détails du client à risque"
            onClick={() => {
              // Navigation vers client ou dashboard churn
              console.log('📄 Navigation vers:', client.id);
              window.location.href = '/churn-prevention';
            }}
          >
            Voir détails
          </ToastAction>
        ),
      });

      console.log(`🔔 Notification envoyée: ${client.nom} (${prediction.churn_risk}%)`);
    },
    [finalConfig.soundEnabled, toast]
  );

  /**
   * Polling automatique
   */
  useEffect(() => {
    if (!isActive) return;

    // Check immédiat au montage
    checkChurnRisks();

    // Puis interval
    const intervalId = setInterval(checkChurnRisks, finalConfig.checkInterval);

    return () => clearInterval(intervalId);
  }, [isActive, checkChurnRisks, finalConfig.checkInterval]);

  /**
   * API publique
   */
  return {
    isActive,
    setIsActive,
    criticalClients,
    notificationCount,
    notifiedClients: Array.from(notifiedClients),
    checkNow: checkChurnRisks,
    reset: () => {
      setNotifiedClients(new Set());
      setNotificationCount(0);
      console.log('🔄 Notifications reset');
    },
  };
}

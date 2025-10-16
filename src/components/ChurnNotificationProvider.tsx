/**
 * 🔔 Churn Notification Provider - Notifications Globales
 * SUPERIA V1.0 - Wrapper app pour notifications automatiques
 */

import React, { createContext, useContext, ReactNode } from 'react';
import { useChurnNotifications, ChurnNotificationConfig } from '@/hooks/useChurnNotifications';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Bell, BellOff } from 'lucide-react';

interface ChurnNotificationContextType {
  isActive: boolean;
  setIsActive: (active: boolean) => void;
  notificationCount: number;
  criticalClientsCount: number;
  checkNow: () => void;
  reset: () => void;
}

const ChurnNotificationContext = createContext<ChurnNotificationContextType | null>(null);

export function useChurnNotificationContext() {
  const context = useContext(ChurnNotificationContext);
  if (!context) {
    throw new Error('useChurnNotificationContext must be used within ChurnNotificationProvider');
  }
  return context;
}

interface ChurnNotificationProviderProps {
  children: ReactNode;
  config?: Partial<ChurnNotificationConfig>;
}

export const ChurnNotificationProvider: React.FC<ChurnNotificationProviderProps> = ({
  children,
  config,
}) => {
  const {
    isActive,
    setIsActive,
    criticalClients,
    notificationCount,
    checkNow,
    reset,
  } = useChurnNotifications(config);

  const value: ChurnNotificationContextType = {
    isActive,
    setIsActive,
    notificationCount,
    criticalClientsCount: criticalClients.length,
    checkNow,
    reset,
  };

  return (
    <ChurnNotificationContext.Provider value={value}>
      {children}
    </ChurnNotificationContext.Provider>
  );
};

/**
 * Composant UI pour toggle notifications
 */
export const ChurnNotificationToggle: React.FC = () => {
  const { isActive, setIsActive, notificationCount, criticalClientsCount } =
    useChurnNotificationContext();

  return (
    <div className="fixed bottom-20 right-4 z-50 flex items-center gap-2">
      <Button
        onClick={() => setIsActive(!isActive)}
        variant={isActive ? 'default' : 'outline'}
        size="sm"
        className="shadow-lg"
      >
        {isActive ? (
          <Bell className="h-4 w-4 mr-2 animate-pulse" />
        ) : (
          <BellOff className="h-4 w-4 mr-2" />
        )}
        {isActive ? 'Alertes ON' : 'Alertes OFF'}
      </Button>

      {isActive && criticalClientsCount > 0 && (
        <Badge variant="destructive" className="animate-pulse">
          {criticalClientsCount} à risque
        </Badge>
      )}

      {notificationCount > 0 && (
        <Badge variant="secondary">{notificationCount} notif</Badge>
      )}
    </div>
  );
};

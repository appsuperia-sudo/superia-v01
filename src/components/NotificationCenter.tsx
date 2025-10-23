import { useState, useEffect } from 'react';
import { Bell, X, CheckCircle, AlertTriangle, Info, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface Notification {
  id: string;
  type: 'success' | 'warning' | 'info' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

const NOTIFICATION_STORAGE_KEY = 'superia_notifications';

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Chargement depuis localStorage
  useEffect(() => {
    const saved = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setNotifications(Array.isArray(parsed) ? parsed : []);
      } catch (error) {
        console.error('❌ Erreur parse notifications:', error);
        setNotifications([]);
      }
    } else {
      // Notifications d'exemple initiales
      const initialNotifications: Notification[] = [
        {
          id: crypto.randomUUID(),
          type: 'success',
          title: 'Bienvenue dans SUPERIA !',
          message: 'Votre application de gestion COM2000 est prête à l\'emploi.',
          timestamp: new Date().toISOString(),
          read: false
        },
        {
          id: crypto.randomUUID(),
          type: 'info',
          title: 'IA Perplexity Pro activée',
          message: 'L\'assistant IA est disponible pour vous aider dans vos réparations.',
          timestamp: new Date().toISOString(),
          read: false
        }
      ];
      setNotifications(initialNotifications);
      localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(initialNotifications));
    }
  }, []);

  // Sauvegarde automatique
  const saveNotifications = (newNotifications: Notification[]) => {
    setNotifications(newNotifications);
    localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(newNotifications));
  };

  const unreadCount = (Array.isArray(notifications) ? notifications : []).filter(n => !n.read).length;

  const markAsRead = (id: string) => {
    const updated = notifications.map(n =>
      n.id === id ? { ...n, read: true } : n
    );
    saveNotifications(updated);
  };

  const markAllAsRead = () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    saveNotifications(updated);
  };

  const deleteNotification = (id: string) => {
    const safeNotifications = Array.isArray(notifications) ? notifications : [];
    const updated = safeNotifications.filter(n => n.id !== id);
    saveNotifications(updated);
  };

  const clearAll = () => {
    saveNotifications([]);
  };

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return <CheckCircle size={16} className="text-green-400" />;
      case 'warning':
        return <AlertTriangle size={16} className="text-orange-400" />;
      case 'error':
        return <AlertTriangle size={16} className="text-red-400" />;
      default:
        return <Info size={16} className="text-blue-400" />;
    }
  };

  const getColorClass = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return 'border-green-500/30 bg-green-900/20';
      case 'warning':
        return 'border-orange-500/30 bg-orange-900/20';
      case 'error':
        return 'border-red-500/30 bg-red-900/20';
      default:
        return 'border-blue-500/30 bg-blue-900/20';
    }
  };

  return (
    <div className="fixed top-4 right-4 z-40">
      {/* Bouton notification */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className="relative h-10 w-10 rounded-full bg-slate-700 hover:bg-slate-600 border border-slate-600"
        size="icon"
      >
        <Bell size={18} className="text-white" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {/* Panel notifications */}
      {isOpen && (
        <Card className="absolute top-12 right-0 w-96 max-h-[600px] overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 border-slate-600 shadow-2xl animate-in slide-in-from-top duration-300">
          <CardHeader className="pb-3 border-b border-slate-600">
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                <Bell size={18} className="text-blue-400" />
                Notifications
                {unreadCount > 0 && (
                  <Badge className="bg-red-500/20 text-red-300 border-red-500/50">
                    {unreadCount} non lues
                  </Badge>
                )}
              </CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-6 w-6 text-slate-400 hover:text-white"
              >
                <X size={16} />
              </Button>
            </div>
            {notifications.length > 0 && (
              <div className="flex gap-2 mt-3">
                {unreadCount > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={markAllAsRead}
                    className="text-xs border-slate-600 text-slate-300 hover:bg-slate-700"
                  >
                    Tout marquer lu
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={clearAll}
                  className="text-xs border-red-500/50 text-red-300 hover:bg-red-500/10"
                >
                  <Trash2 size={12} className="mr-1" />
                  Tout effacer
                </Button>
              </div>
            )}
          </CardHeader>

          <CardContent className="p-0 max-h-[500px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Bell size={48} className="mx-auto mb-4 text-slate-600" />
                <p>Aucune notification</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-700">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 hover:bg-slate-800/50 transition-all ${
                      !notification.read ? 'bg-slate-800/30' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg border ${getColorClass(notification.type)}`}>
                        {getIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h4 className={`text-sm font-semibold ${
                            !notification.read ? 'text-white' : 'text-slate-300'
                          }`}>
                            {notification.title}
                          </h4>
                          {!notification.read && (
                            <div className="h-2 w-2 rounded-full bg-blue-400 flex-shrink-0 mt-1"></div>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mb-2">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-slate-500">
                            {new Date(notification.timestamp).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          <div className="flex gap-1">
                            {!notification.read && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => markAsRead(notification.id)}
                                className="h-6 text-xs text-blue-400 hover:text-blue-300"
                              >
                                Marquer lu
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteNotification(notification.id)}
                              className="h-6 w-6 p-0 text-slate-400 hover:text-red-400"
                            >
                              <Trash2 size={12} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Helper function pour ajouter une notification depuis n'importe où dans l'app
export const addNotification = (
  type: Notification['type'],
  title: string,
  message: string
) => {
  const saved = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
  const notifications: Notification[] = saved ? JSON.parse(saved) : [];

  const newNotification: Notification = {
    id: crypto.randomUUID(),
    type,
    title,
    message,
    timestamp: new Date().toISOString(),
    read: false
  };

  const updated = [newNotification, ...notifications].slice(0, 50); // Limiter à 50 notifications
  localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(updated));

  // Trigger un event pour mettre à jour le composant
  window.dispatchEvent(new Event('superia-notification-added'));
};

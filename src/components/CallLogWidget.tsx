/**
 * WIDGET HISTORIQUE APPELS CLIENT
 * Affiche historique téléphonique
 * Bouton click-to-call enrichi
 * Ajout notes post-appel
 */

import { useState, useEffect } from 'react';
import { Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { callService, CallRecord, CallStats } from '@/services/callService';
import { notificationService } from '@/services/notificationService';

interface CallLogWidgetProps {
  clientId: string;
  phoneNumber: string;
}

export function CallLogWidget({ clientId, phoneNumber }: CallLogWidgetProps) {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [stats, setStats] = useState<CallStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [addCallOpen, setAddCallOpen] = useState(false);
  const [callNote, setCallNote] = useState('');
  const [callType, setCallType] = useState<'incoming' | 'outgoing' | 'missed'>('outgoing');
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    loadCallHistory();
  }, [clientId]);

  const loadCallHistory = async () => {
    setLoading(true);
    try {
      const [callHistory, callStats] = await Promise.all([
        callService.getClientCallHistory(clientId),
        callService.getClientCallStats(clientId),
      ]);

      setCalls(callHistory);
      // @ts-ignore
      setStats(callStats);
    } catch (error) {
      console.error('Erreur chargement historique:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCall = () => {
    callService.callClient(phoneNumber);
    notificationService.success('Ouverture numéroteur...');
  };

  const handleAddCall = async () => {
    try {
      await callService.logCall({
        clientId,
        phoneNumber,
        type: callType,
        duration: callDuration,
        note: callNote,
      });

      setAddCallOpen(false);
      setCallNote('');
      setCallDuration(0);
      await loadCallHistory();
      notificationService.success('Appel enregistré');
    } catch (error) {
      console.error('Erreur enregistrement appel:', error);
      notificationService.error('Erreur enregistrement');
    }
  };

  const handleDeleteCall = async (callId: string) => {
    if (!confirm('Supprimer cet appel ?')) return;

    try {
      await callService.deleteCall(callId);
      await loadCallHistory();
      notificationService.success('Appel supprimé');
    } catch (error) {
      console.error('Erreur suppression:', error);
      notificationService.error('Erreur suppression');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header avec stats */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Historique appels</h3>
          {stats && stats.total > 0 && (
            <p className="text-sm text-slate-400">
              {stats.total} appel{stats.total > 1 ? 's' : ''} · {stats.totalDuration} min total
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Button onClick={() => setAddCallOpen(true)} variant="outline" size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Ajouter
          </Button>
          <Button onClick={handleCall} className="bg-green-600 hover:bg-green-700">
            <Phone className="w-4 h-4 mr-2" />
            Appeler
          </Button>
        </div>
      </div>

      {/* Stats rapides */}
      {stats && stats.total > 0 && (
        <div className="grid grid-cols-3 gap-2">
          <Card className="p-3 bg-slate-800 border-slate-700">
            <div className="flex items-center gap-2">
              <PhoneIncoming className="w-4 h-4 text-green-400" />
              <div>
                <div className="text-xs text-slate-400">Entrants</div>
                <div className="text-lg font-bold text-white">{stats.incoming}</div>
              </div>
            </div>
          </Card>

          <Card className="p-3 bg-slate-800 border-slate-700">
            <div className="flex items-center gap-2">
              <PhoneOutgoing className="w-4 h-4 text-blue-400" />
              <div>
                <div className="text-xs text-slate-400">Sortants</div>
                <div className="text-lg font-bold text-white">{stats.outgoing}</div>
              </div>
            </div>
          </Card>

          <Card className="p-3 bg-slate-800 border-slate-700">
            <div className="flex items-center gap-2">
              <PhoneMissed className="w-4 h-4 text-red-400" />
              <div>
                <div className="text-xs text-slate-400">Manqués</div>
                <div className="text-lg font-bold text-white">{stats.missed}</div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Liste appels */}
      <div className="space-y-2">
        {loading && (
          <p className="text-sm text-slate-400 text-center py-4">Chargement...</p>
        )}

        {!loading && calls.length === 0 && (
          <Card className="p-6 bg-slate-800 border-slate-700 text-center">
            <Phone className="w-12 h-12 text-slate-600 mx-auto mb-2" />
            <p className="text-slate-400">Aucun appel enregistré</p>
          </Card>
        )}

        {!loading && calls.map((call) => (
          <Card key={call.id} className="p-3 bg-slate-800 border-slate-700">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                {/* Icône type */}
                <div className={`w-10 h-10 rounded-lg bg-slate-700 flex items-center justify-center ${callService.getCallSummary(call.type).color}`}>
                  {call.type === 'incoming' && <PhoneIncoming className="w-5 h-5" />}
                  {call.type === 'outgoing' && <PhoneOutgoing className="w-5 h-5" />}
                  {call.type === 'missed' && <PhoneMissed className="w-5 h-5" />}
                </div>

                {/* Infos */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${callService.getCallSummary(call.type).color}`}>
                      {callService.getCallSummary(call.type).label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {callService.formatDuration(call.duration)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {new Date(call.timestamp).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                  {call.note && (
                    <div className="text-sm text-slate-300 mt-2 bg-slate-900/50 rounded p-2">
                      {call.note}
                    </div>
                  )}
                </div>
              </div>

              {/* Action suppression */}
              <Button
                onClick={() => handleDeleteCall(call.id)}
                variant="ghost"
                size="sm"
                className="text-red-400 hover:text-red-300"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Dialog ajout appel */}
      <Dialog open={addCallOpen} onOpenChange={setAddCallOpen}>
        <DialogContent className="bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Enregistrer un appel</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Type appel */}
            <div>
              <label className="text-sm text-slate-300 mb-2 block">Type d'appel</label>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  onClick={() => setCallType('outgoing')}
                  variant={callType === 'outgoing' ? 'default' : 'outline'}
                  size="sm"
                >
                  <PhoneOutgoing className="w-4 h-4 mr-2" />
                  Sortant
                </Button>
                <Button
                  onClick={() => setCallType('incoming')}
                  variant={callType === 'incoming' ? 'default' : 'outline'}
                  size="sm"
                >
                  <PhoneIncoming className="w-4 h-4 mr-2" />
                  Entrant
                </Button>
                <Button
                  onClick={() => setCallType('missed')}
                  variant={callType === 'missed' ? 'default' : 'outline'}
                  size="sm"
                >
                  <PhoneMissed className="w-4 h-4 mr-2" />
                  Manqué
                </Button>
              </div>
            </div>

            {/* Durée */}
            <div>
              <label className="text-sm text-slate-300 mb-2 block">Durée (secondes)</label>
              <input
                type="number"
                value={callDuration}
                onChange={(e) => setCallDuration(parseInt(e.target.value) || 0)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
                min="0"
              />
            </div>

            {/* Note */}
            <div>
              <label className="text-sm text-slate-300 mb-2 block">Note (optionnel)</label>
              <Textarea
                value={callNote}
                onChange={(e) => setCallNote(e.target.value)}
                placeholder="Ex: Demande devis chaudière..."
                className="bg-slate-800 border-slate-700 text-white"
                rows={3}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 justify-end">
              <Button onClick={() => setAddCallOpen(false)} variant="outline">
                Annuler
              </Button>
              <Button onClick={handleAddCall}>
                Enregistrer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Search, User, Wrench, FileText, Phone, Mail, Car, MapPin, Crown, Star, Calendar } from 'lucide-react';
import { useClients } from '@/hooks/useClients';
import { useInterventions } from '@/hooks/useInterventions';

interface GlobalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const GlobalSearch = ({ open, onOpenChange }: GlobalSearchProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const { data: allClients } = useClients();
  const { data: allInterventions } = useInterventions();

  console.log('🔍 GlobalSearch - Query:', searchQuery);

  // Filtrer clients
  const filteredClients = (Array.isArray(allClients) ? allClients : [])
    .filter(client => {
      if (!searchQuery) return false;
      const query = searchQuery.toLowerCase();
      return (
        client.nom?.toLowerCase().includes(query) ||
        client.prenom?.toLowerCase().includes(query) ||
        client.telephone?.toLowerCase().includes(query) ||
        client.email?.toLowerCase().includes(query) ||
        client.vehicule_marque?.toLowerCase().includes(query) ||
        client.adresse_ville?.toLowerCase().includes(query) ||
        client.references_com?.some(ref => ref.toLowerCase().includes(query))
      );
    })
    .slice(0, 5); // Top 5 résultats

  // Filtrer interventions
  const filteredInterventions = (Array.isArray(allInterventions) ? allInterventions : [])
    .filter(intervention => {
      if (!searchQuery) return false;
      const query = searchQuery.toLowerCase();
      return (
        intervention.reference_com?.toLowerCase().includes(query) ||
        intervention.description?.toLowerCase().includes(query) ||
        intervention.diagnostic?.toLowerCase().includes(query) ||
        intervention.statut?.toLowerCase().includes(query)
      );
    })
    .slice(0, 5); // Top 5 résultats

  const handleSelectClient = useCallback((clientId: string) => {
    console.log('✅ Client sélectionné:', clientId);
    onOpenChange(false);
    navigate('/clients');
    // TODO: Ouvrir modal détail client
  }, [navigate, onOpenChange]);

  const handleSelectIntervention = useCallback((interventionId: string) => {
    console.log('✅ Intervention sélectionnée:', interventionId);
    onOpenChange(false);
    navigate('/interventions');
    // TODO: Ouvrir modal détail intervention
  }, [navigate, onOpenChange]);

  const totalResults = filteredClients.length + filteredInterventions.length;

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="🔍 Rechercher clients, interventions, COM..."
        value={searchQuery}
        onValueChange={setSearchQuery}
      />
      <CommandList>
        {searchQuery && totalResults === 0 && (
          <CommandEmpty>
            <div className="py-6 text-center text-slate-400">
              <Search size={48} className="mx-auto mb-2 opacity-50" />
              <p>Aucun résultat trouvé</p>
              <p className="text-xs mt-1">Essayez avec un nom, téléphone, COM ou ville</p>
            </div>
          </CommandEmpty>
        )}

        {!searchQuery && (
          <CommandEmpty>
            <div className="py-6 text-center text-slate-400">
              <Search size={48} className="mx-auto mb-2 opacity-50" />
              <p>Commencez à taper pour rechercher...</p>
              <p className="text-xs mt-1">Clients • Interventions • COM</p>
            </div>
          </CommandEmpty>
        )}

        {filteredClients.length > 0 && (
          <CommandGroup heading="👥 Clients">
            {filteredClients.map((client) => (
              <CommandItem
                key={client.id}
                value={client.id}
                onSelect={() => handleSelectClient(client.id)}
                className="flex items-center gap-3 py-3 cursor-pointer"
              >
                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {client.nom?.charAt(0) || '?'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">
                      {client.prenom} {client.nom}
                    </span>
                    {client.statut === 'vip' && <Crown size={14} className="text-yellow-500" />}
                    {client.statut === 'interessant' && <Star size={14} className="text-blue-500" />}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                    {client.telephone && (
                      <span className="flex items-center gap-1">
                        <Phone size={10} />
                        {client.telephone}
                      </span>
                    )}
                    {client.vehicule_marque && (
                      <span className="flex items-center gap-1">
                        <Car size={10} />
                        {client.vehicule_marque} {client.vehicule_modele}
                      </span>
                    )}
                    {client.adresse_ville && (
                      <span className="flex items-center gap-1">
                        <MapPin size={10} />
                        {client.adresse_ville}
                      </span>
                    )}
                  </div>
                  {client.references_com && client.references_com.length > 0 && (
                    <div className="flex gap-1 mt-1">
                      {client.references_com.slice(0, 3).map((ref, idx) => (
                        <span key={idx} className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                          {ref}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {filteredInterventions.length > 0 && (
          <CommandGroup heading="🔧 Interventions">
            {filteredInterventions.map((intervention) => (
              <CommandItem
                key={intervention.id}
                value={intervention.id}
                onSelect={() => handleSelectIntervention(intervention.id)}
                className="flex items-center gap-3 py-3 cursor-pointer"
              >
                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center">
                  <Wrench size={18} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">
                      {intervention.reference_com || 'Sans référence'}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      intervention.statut === 'terminee' ? 'bg-green-500/20 text-green-400' :
                      intervention.statut === 'en_cours' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-slate-500/20 text-slate-400'
                    }`}>
                      {intervention.statut}
                    </span>
                  </div>
                  {intervention.description && (
                    <p className="text-xs text-slate-400 truncate mt-1">
                      {intervention.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                    {intervention.date_intervention && (
                      <span className="flex items-center gap-1">
                        <Calendar size={10} />
                        {new Date(intervention.date_intervention).toLocaleDateString('fr-FR')}
                      </span>
                    )}
                    {intervention.prix_estime && (
                      <span className="text-green-400 font-medium">
                        {intervention.prix_estime}€
                      </span>
                    )}
                  </div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
};

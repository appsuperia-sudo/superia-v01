import { useState } from 'react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface Client {
  id: string;
  nom: string;
  prenom?: string;
  telephone?: string;
  email?: string;
}

interface ClientComboboxProps {
  clients: Client[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function ClientCombobox({
  clients,
  value,
  onValueChange,
  placeholder = "Sélectionner un client...",
  className,
  disabled = false,
}: ClientComboboxProps) {
  const [open, setOpen] = useState(false);

  const selectedClient = clients.find((client) => client.id === value);

  const getClientLabel = (client: Client) => {
    const name = `${client.nom} ${client.prenom || ''}`.trim();
    const phone = client.telephone ? ` • ${client.telephone}` : '';
    return `${name}${phone}`;
  };

  const getSearchableText = (client: Client) => {
    return [
      client.nom,
      client.prenom,
      client.telephone,
      client.email,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "w-full justify-between bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700",
            !value && "text-slate-400",
            className
          )}
        >
          <span className="truncate">
            {selectedClient ? getClientLabel(selectedClient) : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0 bg-slate-800 border-slate-600" align="start">
        <Command className="bg-slate-800">
          <CommandInput
            placeholder="Rechercher par nom, téléphone..."
            className="border-slate-600 bg-slate-800 text-slate-100"
          />
          <CommandList>
            <CommandEmpty className="text-slate-400 py-6 text-center">
              Aucun client trouvé.
            </CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              {clients.map((client) => (
                <CommandItem
                  key={client.id}
                  value={getSearchableText(client)}
                  onSelect={() => {
                    onValueChange(client.id === value ? "" : client.id);
                    setOpen(false);
                  }}
                  className="text-slate-100 hover:bg-slate-700 cursor-pointer"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === client.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {client.nom} {client.prenom}
                    </span>
                    {client.telephone && (
                      <span className="text-xs text-slate-400">
                        📞 {client.telephone}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

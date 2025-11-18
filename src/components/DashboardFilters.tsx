
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Filter } from "lucide-react";

interface DashboardFiltersProps {
  onFilterChange: (filters: { continent?: string; isFrancophone?: boolean; riskLevel?: string }) => void;
}

const DashboardFilters: React.FC<DashboardFiltersProps> = ({ onFilterChange }) => {
  const [continent, setContinent] = useState<string | undefined>(undefined);
  const [isFrancophone, setIsFrancophone] = useState<boolean | undefined>(undefined);
  const [riskLevel, setRiskLevel] = useState<string | undefined>(undefined);

  // Options for filters
  const continentOptions = [
    { value: 'Europe', label: 'Europe' },
    { value: 'Afrique', label: 'Afrique' },
    { value: 'Asie', label: 'Asie' },
    { value: 'Amérique du Nord', label: 'Amérique du Nord' },
    { value: 'Amérique du Sud', label: 'Amérique du Sud' },
    { value: 'Océanie', label: 'Océanie' },
  ];

  const francophonieOptions = [
    { value: 'true', label: 'Oui' },
    { value: 'false', label: 'Non' },
  ];

  const riskLevelOptions = [
    { value: 'Faible', label: 'Faible' },
    { value: 'Moyen', label: 'Moyen' },
    { value: 'Élevé', label: 'Élevé' },
    { value: 'TRÈS ÉLEVÉ', label: 'Très Élevé' },
  ];

  React.useEffect(() => {
    onFilterChange({
      continent: continent === 'all' ? undefined : continent,
      isFrancophone: isFrancophone === undefined ? undefined : isFrancophone,
      riskLevel: riskLevel === 'all' ? undefined : riskLevel,
    });
  }, [continent, isFrancophone, riskLevel, onFilterChange]);

  return (
    <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Filter size={20} className="text-blue-400" />
          Filtres du Tableau de Bord
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="continent-filter" className="text-slate-300">Continent</Label>
          <Select onValueChange={(value) => setContinent(value)} value={continent}>
            <SelectTrigger id="continent-filter" className="w-full bg-slate-700 text-white border-slate-600">
              <SelectValue placeholder="Tous les continents" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 text-white border-slate-600">
              <SelectItem value="all">Tous les continents</SelectItem>
              {continentOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="francophone-filter" className="text-slate-300">Francophonie</Label>
          <Select onValueChange={(value) => setIsFrancophone(value === 'true' ? true : value === 'false' ? false : undefined)} value={isFrancophone === true ? 'true' : isFrancophone === false ? 'false' : 'all'}>
            <SelectTrigger id="francophone-filter" className="w-full bg-slate-700 text-white border-slate-600">
              <SelectValue placeholder="Tous" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 text-white border-slate-600">
              <SelectItem value="all">Tous</SelectItem>
              {francophonieOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="risk-level-filter" className="text-slate-300">Niveau de Risque</Label>
          <Select onValueChange={(value) => setRiskLevel(value)} value={riskLevel}>
            <SelectTrigger id="risk-level-filter" className="w-full bg-slate-700 text-white border-slate-600">
              <SelectValue placeholder="Tous les niveaux" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 text-white border-slate-600">
              <SelectItem value="all">Tous les niveaux</SelectItem>
              {riskLevelOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
};

export default DashboardFilters;

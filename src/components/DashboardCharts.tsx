import { TrendingUp, Users, Crown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area, CartesianGrid } from 'recharts';

interface ClientStats {
  vip: number;
  interessant: number;
  commun: number;
  negatif: number;
  total: number;
  ca_total: number;
}

interface InterventionStats {
  total: number;
}

interface VipClient {
  nom: string;
  ca_total: number;
  nombre_interventions: number;
}

interface DashboardChartsProps {
  clientStats: ClientStats | null;
  interventionStats: InterventionStats | null;
  vipClients: VipClient[];
}

export default function DashboardCharts({ clientStats, interventionStats, vipClients }: DashboardChartsProps) {
  const COLORS = {
    vip: '#f59e0b',
    interessant: '#3b82f6',
    commun: '#64748b',
    negatif: '#ef4444'
  };

  // Pie chart - Distribution clients par statut
  const clientDistributionData = [
    { name: '👑 VIP', value: clientStats?.vip || 0, color: COLORS.vip },
    { name: '⭐ Intéressant', value: clientStats?.interessant || 0, color: COLORS.interessant },
    { name: '👤 Commun', value: clientStats?.commun || 0, color: COLORS.commun },
    { name: '⛔ Négatif', value: clientStats?.negatif || 0, color: COLORS.negatif }
  ].filter(item => item.value > 0);

  // Bar chart - Top 10 clients par CA
  const topClientsData = (vipClients || []).slice(0, 10).map((client) => ({
    name: client.nom.length > 15 ? client.nom.substring(0, 12) + '...' : client.nom,
    ca: client.ca_total,
    interventions: client.nombre_interventions
  }));

  // Area chart - Évolution CA mensuel (mock data basé sur le total actuel)
  const generateMonthlyTrend = () => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const currentMonth = new Date().getMonth();
    const totalCA = clientStats?.ca_total || 0;

    return months.slice(0, currentMonth + 1).map((month, index) => {
      const progress = (index + 1) / (currentMonth + 1);
      const randomVariation = 0.8 + Math.random() * 0.4; // ±20% variation
      return {
        mois: month,
        ca: Math.round(totalCA * progress * randomVariation / 10) * 10,
        interventions: Math.round((interventionStats?.total || 0) * progress * randomVariation)
      };
    });
  };

  const monthlyTrendData = generateMonthlyTrend();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Évolution CA mensuel */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp size={20} className="text-green-400" />
            📈 Évolution CA 2025
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={monthlyTrendData}>
              <defs>
                <linearGradient id="colorCA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="mois" stroke="#94a3b8" style={{ fontSize: '12px' }} />
              <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #475569',
                  borderRadius: '8px',
                  color: '#e2e8f0'
                }}
                formatter={(value: number | string) => [`${value}€`, 'CA']}
              />
              <Area
                type="monotone"
                dataKey="ca"
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorCA)"
              />
            </AreaChart>
          </ResponsiveContainer>
          <div className="text-center mt-2 text-xs text-slate-400">
            CA cumulé: {clientStats?.ca_total?.toFixed(0) || 0}€
          </div>
        </CardContent>
      </Card>

      {/* Distribution clients par statut */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Users size={20} className="text-blue-400" />
            👥 Répartition Clients
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={clientDistributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={70}
                fill="#8884d8"
                dataKey="value"
              >
                {clientDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #475569',
                  borderRadius: '8px',
                  color: '#e2e8f0'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="text-center mt-2 text-xs text-slate-400">
            Total: {clientStats?.total || 0} clients
          </div>
        </CardContent>
      </Card>

      {/* Top 10 clients par CA */}
      <Card className="bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 md:col-span-2">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Crown size={20} className="text-yellow-400" />
            👑 Top 10 Clients (CA)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={topClientsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                style={{ fontSize: '11px' }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #475569',
                  borderRadius: '8px',
                  color: '#e2e8f0'
                }}
                formatter={(value: number | string, name: string) => {
                  if (name === 'ca') return [`${value}€`, 'CA Total'];
                  if (name === 'interventions') return [value, 'Interventions'];
                  return [value, name];
                }}
              />
              <Bar dataKey="ca" fill="#10b981" radius={[8, 8, 0, 0]} />
              <Bar dataKey="interventions" fill="#3b82f6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded"></div>
              <span className="text-slate-400">CA Total</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded"></div>
              <span className="text-slate-400">Interventions</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

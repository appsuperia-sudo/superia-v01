import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lazy, Suspense } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  Euro,
  Calendar,
  Download,
  Target,
  Clock,
  Wrench,
  Phone
} from "lucide-react";

const PredictiveAnalyticsDashboard = lazy(() => import("@/components/PredictiveAnalyticsDashboard"));
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

// Mock data for charts
const revenueData = [
  { month: "Jan", revenue: 4200, repairs: 28 },
  { month: "Fév", revenue: 3800, repairs: 25 },
  { month: "Mar", revenue: 5100, repairs: 34 },
  { month: "Avr", revenue: 4700, repairs: 31 },
  { month: "Mai", revenue: 5600, repairs: 37 },
  { month: "Jui", revenue: 6200, repairs: 41 },
];

const repairTypes = [
  { name: "Écrans", value: 45, count: 128, color: "hsl(194 100% 50%)" },
  { name: "Batteries", value: 25, count: 71, color: "hsl(140 100% 50%)" },
  { name: "Connecteurs", value: 15, count: 43, color: "hsl(30 100% 60%)" },
  { name: "Autres", value: 15, count: 42, color: "hsl(280 100% 70%)" },
];

const stats = [
  {
    title: "Chiffre d'affaires",
    value: "28,750€",
    icon: <Euro className="h-6 w-6" />,
    trend: { value: "+12% ce mois", isPositive: true }
  },
  {
    title: "Nombre de réparations",
    value: "284",
    icon: <Wrench className="h-6 w-6" />,
    trend: { value: "+8 cette semaine", isPositive: true }
  },
  {
    title: "Clients uniques",
    value: "167",
    icon: <Users className="h-6 w-6" />,
    trend: { value: "+23 ce mois", isPositive: true }
  },
  {
    title: "Taux de satisfaction",
    value: "94%",
    icon: <Target className="h-6 w-6" />,
    trend: { value: "+2% ce mois", isPositive: true }
  }
];

const weeklyStats = [
  {
    title: "Temps moyen réparation",
    value: "2h 30min",
    icon: <Clock className="h-6 w-6" />,
    trend: { value: "-15min cette semaine", isPositive: true }
  },
  {
    title: "Appels cette semaine",
    value: "47",
    icon: <Phone className="h-6 w-6" />,
    trend: { value: "+12 vs semaine dernière", isPositive: true }
  },
  {
    title: "Panier moyen",
    value: "156€",
    icon: <Euro className="h-6 w-6" />,
    trend: { value: "+8€ ce mois", isPositive: true }
  },
  {
    title: "Réparations urgentes",
    value: "23",
    icon: <TrendingUp className="h-6 w-6" />,
    trend: { value: "48% du total", isPositive: false }
  }
];

const chartConfig = {
  revenue: {
    label: "Chiffre d'affaires",
    color: "hsl(194 100% 50%)",
  },
  repairs: {
    label: "Réparations",
    color: "hsl(140 100% 50%)",
  },
};

export default function Statistiques() {
  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Statistiques</h1>
          <p className="text-muted-foreground">Analyse des performances de votre activité</p>
        </div>
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Exporter rapport
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
          <TabsTrigger value="revenue">Finances</TabsTrigger>
          <TabsTrigger value="operations">Opérations</TabsTrigger>
          <TabsTrigger value="ai">🤖 AI Prédictions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Main Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="card-gradient">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Évolution mensuelle
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData}>
                      <XAxis dataKey="month" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="card-gradient">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Types de réparations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={repairTypes}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, value }) => `${name} ${value}%`}
                      >
                        {repairTypes.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip 
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-popover border border-border rounded-lg p-3">
                                <p className="font-semibold">{data.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  {data.count} réparations ({data.value}%)
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.filter((_, i) => [0, 2].includes(i)).map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
            {weeklyStats.filter((_, i) => [2].includes(i)).map((stat, index) => (
              <StatCard key={index + 2} {...stat} />
            ))}
            <StatCard 
              title="Factures en attente"
              value="12"
              icon={<Calendar className="h-6 w-6" />}
              trend={{ value: "3,420€ total", isPositive: true }}
            />
          </div>

          <Card className="card-gradient">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Évolution du chiffre d'affaires
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenueData}>
                    <XAxis dataKey="month" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="var(--color-revenue)" 
                      strokeWidth={3}
                      dot={{ fill: "var(--color-revenue)", strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="operations" className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {weeklyStats.map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="card-gradient">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="h-5 w-5" />
                  Réparations par mois
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData}>
                      <XAxis dataKey="month" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="repairs" fill="var(--color-repairs)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="card-gradient">
              <CardHeader>
                <CardTitle>Indicateurs opérationnels</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <span className="text-sm">Taux de réussite première fois</span>
                  <span className="font-semibold text-success">89%</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <span className="text-sm">Délai moyen de livraison</span>
                  <span className="font-semibold">1.8 jours</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <span className="text-sm">Retours clients</span>
                  <span className="font-semibold text-warning">3%</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <span className="text-sm">Stock critique</span>
                  <span className="font-semibold text-destructive">5 pièces</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="ai" className="space-y-6">
          <Suspense fallback={
            <Card className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/50">
              <CardContent className="p-8 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
                <p className="text-muted-foreground">Analyse prédictive en cours...</p>
              </CardContent>
            </Card>
          }>
            <PredictiveAnalyticsDashboard />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
import { memo, useMemo } from 'react';
import { X, MapPin, Users, Ruler, Cloud, Flame, Droplets, TreePine, AlertTriangle, BarChart3 } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useDashboard } from '@/context/DashboardContext';
import { fetchLayerMetrics } from '@/services/layerMetricsApi';
import { cn } from '@/lib/utils';

const ScoreIndicator = ({ label, value, icon: Icon, color }: { label: string; value: number; icon: any; color: string }) => (
  <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/30 border border-border">
    <div className={cn('p-2 rounded-md', color)}>
      <Icon className="h-4 w-4" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold">{value}<span className="text-xs text-muted-foreground">/100</span></p>
    </div>
    <div className="w-12 h-12 relative">
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
        <circle cx="18" cy="18" r="14" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
        <circle
          cx="18" cy="18" r="14" fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray={`${value * 0.88} ${88 - value * 0.88}`}
          className={color.replace('bg-', 'text-').replace('/20', '')}
        />
      </svg>
    </div>
  </div>
);

const CountyDetailPanel = memo(() => {
  const { selectedCounty, setSelectedCounty, comparedCountyIds, toggleComparedCounty, timeRange, stressWeights } = useDashboard();
  const isInCompare = selectedCounty ? comparedCountyIds.includes(selectedCounty.id) : false;

  if (!selectedCounty) return null;

  const metricsQuery = useQuery({
    queryKey: ['layer-metrics', timeRange.month, timeRange.year, stressWeights.drought, stressWeights.flood, stressWeights.vegetation],
    queryFn: () => fetchLayerMetrics(timeRange, stressWeights),
    staleTime: 45_000,
  });

  const monthLabel = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[timeRange.month]} ${timeRange.year}`;
  }, [timeRange.month, timeRange.year]);

  const activeMetric = useMemo(() => {
    return metricsQuery.data?.metrics.find((metric) => metric.countyCode === selectedCounty.code);
  }, [metricsQuery.data, selectedCounty.code]);

  const countyInsights = useMemo(() => {
    const drought = activeMetric?.droughtSeverity ?? selectedCounty.droughtSeverity;
    const flood = activeMetric?.floodRisk ?? selectedCounty.floodRisk;
    const vegetation = activeMetric?.vegetationHealth ?? selectedCounty.vegetationHealth;
    const climateStress = activeMetric?.climateStressIndex ?? selectedCounty.vulnerabilityScore;

    const ndviNow = selectedCounty.ndviTimeSeries[timeRange.month]?.value ?? selectedCounty.ndviTimeSeries[0]?.value ?? 0.5;
    const prevIndex = (timeRange.month + 11) % 12;
    const ndviPrev = selectedCounty.ndviTimeSeries[prevIndex]?.value ?? ndviNow;
    const ndviDelta = ndviNow - ndviPrev;
    const ndviTrend =
      ndviDelta > 0.03 ? 'improving vegetation signal' :
      ndviDelta < -0.03 ? 'declining vegetation signal' :
      'stable vegetation signal';

    const driver =
      drought >= flood && drought >= (100 - vegetation)
        ? `Drought is the dominant stress driver (${drought}/100).`
        : flood >= drought && flood >= (100 - vegetation)
          ? `Flood exposure is the dominant stress driver (${flood}/100).`
          : `Low vegetation health is the dominant stress driver (${vegetation}/100).`;

    const action =
      climateStress >= 70
        ? 'Priority action: activate high-alert adaptation planning and emergency resource pre-positioning.'
        : climateStress >= 50
          ? 'Priority action: strengthen early warning communication and county-level contingency plans.'
          : 'Priority action: maintain preventive monitoring and targeted resilience investments.';

    return [
      `${monthLabel}: Climate stress index is ${climateStress}/100 for ${selectedCounty.name}.`,
      `${driver} NDVI trend is ${ndviTrend}.`,
      action,
    ];
  }, [activeMetric, selectedCounty, timeRange.month, monthLabel]);

  return (
    <div className="absolute top-16 right-0 z-30 w-96 h-[calc(100%-4rem)] bg-card/95 backdrop-blur-md border-l border-border overflow-y-auto animate-slide-in-right">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold">{selectedCounty.name}</h2>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <Cloud className="h-3 w-3" />
              {selectedCounty.climateZone} Climate Zone
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => toggleComparedCounty(selectedCounty.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors',
                isInCompare
                  ? 'bg-primary text-primary-foreground hover:opacity-90'
                  : 'border border-border hover:bg-accent'
              )}
              aria-label={isInCompare ? 'Remove from compare' : 'Add to compare'}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              {isInCompare ? 'In compare' : 'Compare'}
            </button>
            <button
              onClick={() => setSelectedCounty(null)}
              className="p-1 rounded hover:bg-accent transition-colors"
              aria-label="Close detail panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Key stats */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="flex items-center gap-2 p-2 rounded bg-accent/20 text-xs">
            <Users className="h-3.5 w-3.5 text-primary" />
            <div>
              <p className="text-muted-foreground">Population</p>
              <p className="font-semibold">{selectedCounty.population.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-2 rounded bg-accent/20 text-xs">
            <Ruler className="h-3.5 w-3.5 text-primary" />
            <div>
              <p className="text-muted-foreground">Area</p>
              <p className="font-semibold">{selectedCounty.area.toLocaleString()} km²</p>
            </div>
          </div>
        </div>

        {/* Risk scores */}
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Risk Scores</h3>
        <div className="space-y-2 mb-4">
          <ScoreIndicator label="Drought Severity" value={selectedCounty.droughtSeverity} icon={Flame} color="bg-drought/20" />
          <ScoreIndicator label="Flood Risk" value={selectedCounty.floodRisk} icon={Droplets} color="bg-flood/20" />
          <ScoreIndicator label="Vegetation Health" value={selectedCounty.vegetationHealth} icon={TreePine} color="bg-vegetation/20" />
          <ScoreIndicator label="Climate Stress Index" value={activeMetric?.climateStressIndex ?? selectedCounty.vulnerabilityScore} icon={AlertTriangle} color="bg-primary/20" />
        </div>

        {/* Vulnerability */}
        <div className="p-3 rounded-lg border border-primary/30 bg-primary/5 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold">Overall Vulnerability</span>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-primary">{selectedCounty.vulnerabilityScore}</span>
            <span className="text-sm text-muted-foreground mb-1">/100</span>
          </div>
          <div className="w-full h-2 bg-secondary rounded-full mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${selectedCounty.vulnerabilityScore}%` }}
            />
          </div>
        </div>

        {/* County-specific insights */}
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">County Insights</h3>
        <div className="space-y-2 mb-4">
          {metricsQuery.isLoading && (
            <div className="text-xs text-muted-foreground rounded-md border border-border bg-accent/20 px-3 py-2">
              Loading county insights...
            </div>
          )}
          {!metricsQuery.isLoading && countyInsights.map((insight, index) => (
            <div key={`${index}-${insight}`} className="text-xs leading-5 text-foreground bg-accent/40 rounded-md px-3 py-2">
              {insight}
            </div>
          ))}
        </div>

        {/* NDVI Trend */}
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">NDVI Vegetation Trend</h3>
        <div className="h-40 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={selectedCounty.ndviTimeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 18%)" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }} />
              <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(222 47% 9%)',
                  border: '1px solid hsl(217 33% 18%)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Line type="monotone" dataKey="value" stroke="hsl(142 71% 45%)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Rainfall */}
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Monthly Rainfall</h3>
        <div className="h-40 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={selectedCounty.rainfallData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 18%)" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(222 47% 9%)',
                  border: '1px solid hsl(217 33% 18%)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="rainfall" fill="hsl(210 90% 55%)" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="text-[10px] text-muted-foreground text-center">
          Data: World Bank Climate API · NASA EONET
        </p>
      </div>
    </div>
  );
});

CountyDetailPanel.displayName = 'CountyDetailPanel';
export default CountyDetailPanel;

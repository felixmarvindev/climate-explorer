import { memo, useMemo } from 'react';
import { X, BarChart3 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useDashboard } from '@/context/DashboardContext';
import { getCountyById } from '@/data/kenya-counties-data';
import { fetchLayerMetrics } from '@/services/layerMetricsApi';
import { cn } from '@/lib/utils';

const COLORS = ['#38bdf8', '#f97316', '#22c55e'];

const CountyComparePanel = memo(() => {
  const { comparedCountyIds, clearComparedCounties, toggleComparedCounty, timeRange, selectedCounty } = useDashboard();

  const counties = useMemo(
    () => comparedCountyIds.map((id) => getCountyById(id)).filter(Boolean),
    [comparedCountyIds]
  );

  const metricsQuery = useQuery({
    queryKey: ['layer-metrics', timeRange.month, timeRange.year],
    queryFn: () => fetchLayerMetrics(timeRange),
    staleTime: 45_000,
  });

  const metricsByCountyCode = useMemo(() => {
    const map = new Map<number, { droughtSeverity: number; floodRisk: number; vegetationHealth: number; vulnerabilityScore: number }>();
    for (const metric of metricsQuery.data?.metrics ?? []) {
      map.set(metric.countyCode, metric);
    }
    return map;
  }, [metricsQuery.data]);

  if (!counties.length) return null;

  return (
    <div
      className={cn(
        'absolute top-16 z-30 w-[460px] max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-card/95 backdrop-blur-md shadow-lg',
        selectedCounty ? 'right-[25rem]' : 'right-4'
      )}
    >
      <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            County Compare
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Selected counties: {counties.length}/3
          </p>
        </div>
        <button
          type="button"
          onClick={clearComparedCounties}
          className="text-xs px-2 py-1 rounded border border-border hover:bg-accent transition-colors"
        >
          Clear
        </button>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-1 gap-2">
          {counties.map((county, index) => {
            const metric = metricsByCountyCode.get(county.code);
            return (
              <div key={county.id} className="rounded-md border border-border p-3 bg-accent/30">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="text-sm font-medium">{county.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleComparedCounty(county.id)}
                    className="p-1 rounded hover:bg-accent transition-colors"
                    aria-label={`Remove ${county.name} from compare`}
                  >
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 text-[11px]">
                  <div className="rounded bg-card px-2 py-1">
                    <p className="text-muted-foreground">Drought</p>
                    <p className="font-semibold">{metric?.droughtSeverity ?? county.droughtSeverity}</p>
                  </div>
                  <div className="rounded bg-card px-2 py-1">
                    <p className="text-muted-foreground">Flood</p>
                    <p className="font-semibold">{metric?.floodRisk ?? county.floodRisk}</p>
                  </div>
                  <div className="rounded bg-card px-2 py-1">
                    <p className="text-muted-foreground">Veg</p>
                    <p className="font-semibold">{metric?.vegetationHealth ?? county.vegetationHealth}</p>
                  </div>
                  <div className="rounded bg-card px-2 py-1">
                    <p className="text-muted-foreground">Vuln</p>
                    <p className="font-semibold">{metric?.vulnerabilityScore ?? county.vulnerabilityScore}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 18%)" />
              <XAxis
                dataKey="month"
                type="category"
                allowDuplicatedCategory={false}
                tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }}
              />
              <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: 'hsl(215 20% 55%)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(222 47% 9%)',
                  border: '1px solid hsl(217 33% 18%)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              {counties.map((county, index) => (
                <Line
                  key={county.id}
                  data={county.ndviTimeSeries}
                  dataKey="value"
                  name={county.name}
                  type="monotone"
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
});

CountyComparePanel.displayName = 'CountyComparePanel';

export default CountyComparePanel;

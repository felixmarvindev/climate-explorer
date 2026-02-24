import { memo, useMemo, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Brain, ChevronRight, Loader2, Sparkles } from 'lucide-react';
import { useDashboard } from '@/context/DashboardContext';
import { fetchLayerMetrics } from '@/services/layerMetricsApi';
import { buildFallbackInsights, generateAiInsights } from '@/services/aiInsights';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const InsightsPanel = memo(() => {
  const { timeRange, layers } = useDashboard();
  const [open, setOpen] = useState(false);

  const activeLayer = useMemo(
    () => layers.find((layer) => layer.visible) ?? layers[0],
    [layers]
  );

  const metricsQuery = useQuery({
    queryKey: ['layer-metrics', timeRange.month, timeRange.year],
    queryFn: () => fetchLayerMetrics(timeRange),
    staleTime: 45_000,
  });

  const fallbackInsights = useMemo(() => {
    if (!metricsQuery.data?.metrics?.length) return [];
    return buildFallbackInsights({
      timeRange,
      activeLayerName: activeLayer.name,
      metrics: metricsQuery.data.metrics,
    });
  }, [metricsQuery.data, timeRange, activeLayer.name]);

  const insightMutation = useMutation({
    mutationFn: async () => {
      if (!metricsQuery.data?.metrics?.length) {
        return ['No county metrics available for this month yet.'];
      }

      return generateAiInsights({
        timeRange,
        activeLayerName: activeLayer.name,
        metrics: metricsQuery.data.metrics,
      });
    },
  });

  const monthLabel = `${MONTHS[timeRange.month]} ${timeRange.year}`;
  const displayedInsights = insightMutation.data?.length ? insightMutation.data : fallbackInsights;
  const provenanceItems = [
    { label: 'Vegetation NDVI tiles', source: 'NASA GIBS (MODIS)', mode: 'live' },
    { label: 'County boundaries', source: 'Kenya counties GeoJSON', mode: 'live' },
    { label: 'Drought and flood metrics', source: 'Portfolio modeled dataset', mode: 'modeled' },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="absolute top-16 right-4 z-30 h-10 px-3 rounded-md border border-border bg-card/95 backdrop-blur-md text-xs font-medium text-foreground hover:bg-accent transition-colors inline-flex items-center gap-2"
        aria-label={open ? 'Hide insights panel' : 'Show insights panel'}
      >
        <Brain className="h-4 w-4 text-primary" />
        AI Insights
        <ChevronRight className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>

      <aside
        className={cn(
          'absolute top-28 right-4 z-30 w-[360px] max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-card/95 backdrop-blur-md shadow-lg transition-all duration-300',
          open ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-2 pointer-events-none'
        )}
      >
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Climate Insights
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {monthLabel} · {activeLayer.name}
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => insightMutation.mutate()}
              disabled={metricsQuery.isLoading || insightMutation.isPending}
            >
              {insightMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Thinking
                </>
              ) : (
                'Generate'
              )}
            </Button>
          </div>
        </div>

        <div className="p-4 space-y-2">
          {metricsQuery.isLoading && (
            <p className="text-xs text-muted-foreground">Loading county metrics...</p>
          )}

          {!metricsQuery.isLoading && !displayedInsights.length && (
            <p className="text-xs text-muted-foreground">
              Click Generate to create AI narrative insights for the current map state.
            </p>
          )}

          {displayedInsights.map((insight, index) => (
            <div key={`${index}-${insight}`} className="text-xs leading-5 text-foreground bg-accent/40 rounded-md px-3 py-2">
              {insight}
            </div>
          ))}
        </div>

        <div className="px-4 pb-4">
          <div className="rounded-md border border-border bg-accent/20 p-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Data Provenance
            </p>
            {provenanceItems.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-foreground truncate">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{item.source}</p>
                </div>
                <Badge variant={item.mode === 'live' ? 'default' : 'secondary'}>
                  {item.mode}
                </Badge>
              </div>
            ))}
            <p className="text-[10px] text-muted-foreground pt-1">
              Timeline snapshot: {monthLabel}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
});

InsightsPanel.displayName = 'InsightsPanel';

export default InsightsPanel;

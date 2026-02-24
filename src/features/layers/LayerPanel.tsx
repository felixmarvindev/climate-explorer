import { memo } from 'react';
import { Flame, Droplets, TreePine, ChevronLeft, Layers, AlertTriangle } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { useDashboard } from '@/context/DashboardContext';
import { cn } from '@/lib/utils';

const ICONS: Record<string, typeof Flame> = { Flame, Droplets, TreePine, AlertTriangle };

const LayerPanel = memo(() => {
  const {
    layers,
    toggleLayer,
    setLayerOpacity,
    stressWeights,
    setStressWeight,
    ndviOverlayEnabled,
    setNdviOverlayEnabled,
    countyFillEnabled,
    setCountyFillEnabled,
    sidebarOpen,
    setSidebarOpen,
    chatPinnedToSidebar,
  } = useDashboard();

  const showLayerPanel = sidebarOpen && !chatPinnedToSidebar;

  return (
    <div
      className={cn(
        'absolute top-16 left-0 z-20 h-[calc(100%-4rem)] transition-all duration-300 ease-in-out',
        showLayerPanel ? 'w-72' : 'w-0'
      )}
    >
      <div
        className={cn(
          'h-full bg-card/95 backdrop-blur-md border-r border-border overflow-hidden transition-opacity duration-300',
          showLayerPanel ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
      >
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold tracking-wide uppercase text-foreground">Data Layers</h2>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1 rounded hover:bg-accent transition-colors"
              aria-label="Close layer panel"
            >
              <ChevronLeft className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          <div className="space-y-3">
            {layers.map(layer => {
              const Icon = ICONS[layer.icon] || Flame;
              const colorClass =
                layer.id === 'drought'
                  ? 'text-drought'
                  : layer.id === 'flood'
                    ? 'text-flood'
                    : layer.id === 'vegetation'
                      ? 'text-vegetation'
                      : 'text-primary';

              return (
                <div
                  key={layer.id}
                  className={cn(
                    'rounded-lg border p-3 transition-all',
                    layer.visible
                      ? 'border-primary/30 bg-accent/50'
                      : 'border-border bg-card'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Icon className={cn('h-4 w-4', colorClass)} />
                      <span className="text-sm font-medium">{layer.name}</span>
                    </div>
                    <Switch
                      checked={layer.visible}
                      onCheckedChange={() => toggleLayer(layer.id)}
                      aria-label={`Toggle ${layer.name}`}
                    />
                  </div>

                  <p className="text-xs text-muted-foreground mb-2">{layer.description}</p>

                  {layer.visible && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Opacity</span>
                        <span>{Math.round(layer.opacity * 100)}%</span>
                      </div>
                      <Slider
                        value={[layer.opacity]}
                        min={0.1}
                        max={1}
                        step={0.05}
                        onValueChange={([val]) => setLayerOpacity(layer.id, val)}
                        className="w-full"
                      />

                      {/* Color legend */}
                      <div className="mt-2">
                        <div className="flex h-2 rounded-full overflow-hidden">
                          {layer.colorRamp.map((color, i) => (
                            <div
                              key={i}
                              className="flex-1"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                        <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                          <span>Low</span>
                          <span>High</span>
                        </div>
                      </div>

                      {layer.id === 'vegetation' && (
                        <div className="mt-3 space-y-2 border-t border-border pt-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">NDVI Overlay</span>
                            <Switch
                              checked={ndviOverlayEnabled}
                              onCheckedChange={setNdviOverlayEnabled}
                              aria-label="Toggle NDVI overlay"
                            />
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">County Fill</span>
                            <Switch
                              checked={countyFillEnabled}
                              onCheckedChange={setCountyFillEnabled}
                              aria-label="Toggle county fill"
                            />
                          </div>
                        </div>
                      )}

                      {layer.id === 'composite' && (
                        <div className="mt-3 space-y-2 border-t border-border pt-2">
                          <p className="text-xs text-muted-foreground">Stress Weights</p>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-muted-foreground">Drought</span>
                              <span>{Math.round(stressWeights.drought * 100)}%</span>
                            </div>
                            <Slider
                              value={[stressWeights.drought]}
                              min={0}
                              max={1}
                              step={0.05}
                              onValueChange={([val]) => setStressWeight('drought', val)}
                              className="w-full"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-muted-foreground">Flood</span>
                              <span>{Math.round(stressWeights.flood * 100)}%</span>
                            </div>
                            <Slider
                              value={[stressWeights.flood]}
                              min={0}
                              max={1}
                              step={0.05}
                              onValueChange={([val]) => setStressWeight('flood', val)}
                              className="w-full"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-muted-foreground">Vegetation stress</span>
                              <span>{Math.round(stressWeights.vegetation * 100)}%</span>
                            </div>
                            <Slider
                              value={[stressWeights.vegetation]}
                              min={0}
                              max={1}
                              step={0.05}
                              onValueChange={([val]) => setStressWeight('vegetation', val)}
                              className="w-full"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});

LayerPanel.displayName = 'LayerPanel';
export default LayerPanel;

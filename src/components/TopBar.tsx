import { memo } from 'react';
import { Globe, PanelLeft, Share2, FileDown, ImageDown, ChevronDown } from 'lucide-react';
import { useDashboard } from '@/context/DashboardContext';
import CountySearch from '@/features/county-search/CountySearch';
import { fetchLayerMetrics } from '@/services/layerMetricsApi';
import { buildMetricsCsv, downloadDataUrl, downloadTextFile } from '@/services/exportUtils';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const TopBar = memo(() => {
  const {
    sidebarOpen,
    setSidebarOpen,
    timeRange,
    ndviOverlayEnabled,
    setNdviOverlayEnabled,
  } = useDashboard();

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Share link copied');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await fetchLayerMetrics(timeRange);
      const csv = buildMetricsCsv(response.metrics, timeRange);
      const month = String(timeRange.month + 1).padStart(2, '0');
      const filename = `kenya-climate-metrics-${timeRange.year}-${month}.csv`;
      downloadTextFile(filename, csv, 'text/csv;charset=utf-8');
      toast.success('CSV exported');
    } catch {
      toast.error('CSV export failed');
    }
  };

  const captureMapPng = (): string => {
    const canvas = document.querySelector('.mapboxgl-canvas') as HTMLCanvasElement | null;
    if (!canvas) {
      throw new Error('Map canvas not ready');
    }
    return canvas.toDataURL('image/png');
  };

  const handleExportPng = async () => {
    try {
      await delay(60);
      let dataUrl: string;
      try {
        dataUrl = captureMapPng();
      } catch (firstError) {
        // Fallback: NDVI raster may taint export on some browsers.
        if (ndviOverlayEnabled) {
          setNdviOverlayEnabled(false);
          await delay(120);
          dataUrl = captureMapPng();
          setNdviOverlayEnabled(true);
          toast.info('PNG exported without NDVI overlay for browser compatibility');
        } else {
          throw firstError;
        }
      }

      const month = String(timeRange.month + 1).padStart(2, '0');
      const filename = `kenya-climate-map-${timeRange.year}-${month}.png`;
      downloadDataUrl(filename, dataUrl);
      toast.success('PNG exported');
    } catch {
      toast.error('PNG export failed');
    }
  };

  return (
    <header className="absolute top-0 left-0 right-0 z-30 h-14 bg-card/90 backdrop-blur-md border-b border-border flex items-center px-4 gap-3">
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-md hover:bg-accent transition-colors"
          aria-label="Open layer panel"
        >
          <PanelLeft className="h-4 w-4" />
        </button>
      )}

      <div className="flex items-center gap-2">
        <Globe className="h-5 w-5 text-primary" />
        <h1 className="text-sm font-bold tracking-tight">
          Climate Vulnerability Explorer
          <span className="text-muted-foreground font-normal ml-1.5">— Kenya</span>
        </h1>
      </div>

      <div className="flex-1" />

      <CountySearch />

      <div className="flex items-center gap-2">
        <Tooltip>
          <DropdownMenu>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <button
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-2 rounded-md border border-border bg-background hover:bg-accent transition-colors"
                  aria-label="Open share and export actions"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Actions
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>Share and export options</TooltipContent>

            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Share & Export</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleCopyShareLink} className="gap-2">
                <Share2 className="h-4 w-4" />
                Copy share link
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportCsv} className="gap-2">
                <FileDown className="h-4 w-4" />
                Export CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPng} className="gap-2">
                <ImageDown className="h-4 w-4" />
                Export PNG
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Tooltip>
      </div>
    </header>
  );
});

TopBar.displayName = 'TopBar';
export default TopBar;

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { County, LayerConfig, MapViewport, StressWeights, TimeRange } from '@/types';
import { KENYA_CENTER, KENYA_ZOOM } from '@/lib/mapbox';
import { getCurrentTimeRange } from '@/lib/ndviTimeline';

interface DashboardContextType {
  selectedCounty: County | null;
  setSelectedCounty: (county: County | null) => void;
  comparedCountyIds: string[];
  toggleComparedCounty: (countyId: string) => void;
  clearComparedCounties: () => void;
  setComparedCountyIds: (countyIds: string[]) => void;
  layers: LayerConfig[];
  toggleLayer: (id: string) => void;
  setLayerOpacity: (id: string, opacity: number) => void;
  stressWeights: StressWeights;
  setStressWeight: (key: keyof StressWeights, value: number) => void;
  ndviOverlayEnabled: boolean;
  setNdviOverlayEnabled: (enabled: boolean) => void;
  countyFillEnabled: boolean;
  setCountyFillEnabled: (enabled: boolean) => void;
  timeRange: TimeRange;
  setTimeRange: (range: TimeRange) => void;
  mapViewport: MapViewport;
  setMapViewport: (viewport: MapViewport) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  chatPinnedToSidebar: boolean;
  setChatPinnedToSidebar: (pinned: boolean) => void;
  hoveredCounty: string | null;
  setHoveredCounty: (id: string | null) => void;
}

const defaultLayers: LayerConfig[] = [
  {
    id: 'drought',
    name: 'Drought Index',
    visible: true,
    opacity: 0.7,
    colorRamp: ['#fef0d9', '#fdcc8a', '#fc8d59', '#e34a33', '#b30000'],
    description: 'Drought severity based on SPI index',
    icon: 'Flame',
  },
  {
    id: 'flood',
    name: 'Flood Risk Zones',
    visible: false,
    opacity: 0.6,
    colorRamp: ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'],
    description: 'Flood-prone areas by historical data',
    icon: 'Droplets',
  },
  {
    id: 'vegetation',
    name: 'Vegetation Cover (NDVI)',
    visible: false,
    opacity: 0.7,
    colorRamp: ['#d73027', '#fc8d59', '#fee08b', '#d9ef8b', '#1a9850'],
    description: 'Satellite-derived vegetation index',
    icon: 'TreePine',
  },
  {
    id: 'composite',
    name: 'Climate Stress Index',
    visible: false,
    opacity: 0.72,
    colorRamp: ['#e0ecf4', '#9ebcda', '#8c6bb1', '#88419d', '#4d004b'],
    description: 'Weighted blend of drought, flood and vegetation stress',
    icon: 'AlertTriangle',
  },
];

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [selectedCounty, setSelectedCounty] = useState<County | null>(null);
  const [comparedCountyIds, setComparedCountyIds] = useState<string[]>([]);
  const [layers, setLayers] = useState<LayerConfig[]>(defaultLayers);
  const [stressWeights, setStressWeights] = useState<StressWeights>({
    drought: 0.4,
    flood: 0.35,
    vegetation: 0.25,
  });
  const [ndviOverlayEnabled, setNdviOverlayEnabled] = useState(true);
  const [countyFillEnabled, setCountyFillEnabled] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>(getCurrentTimeRange);
  const [mapViewport, setMapViewport] = useState<MapViewport>({
    lng: KENYA_CENTER[0],
    lat: KENYA_CENTER[1],
    zoom: KENYA_ZOOM,
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chatPinnedToSidebar, setChatPinnedToSidebar] = useState(false);
  const [hoveredCounty, setHoveredCounty] = useState<string | null>(null);

  const toggleComparedCounty = useCallback((countyId: string) => {
    setComparedCountyIds((prev) => {
      if (prev.includes(countyId)) {
        return prev.filter((id) => id !== countyId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), countyId];
      }
      return [...prev, countyId];
    });
  }, []);

  const clearComparedCounties = useCallback(() => {
    setComparedCountyIds([]);
  }, []);

  const toggleLayer = useCallback((id: string) => {
    // The map renders one thematic county layer at a time, so selecting a layer
    // should activate it and deactivate the others.
    setLayers(prev =>
      prev.map(l => ({
        ...l,
        visible: l.id === id,
      }))
    );
  }, []);

  const setLayerOpacity = useCallback((id: string, opacity: number) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, opacity } : l));
  }, []);

  const setStressWeight = useCallback((key: keyof StressWeights, value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    setStressWeights((prev) => ({ ...prev, [key]: clamped }));
  }, []);

  return (
    <DashboardContext.Provider
      value={{
        selectedCounty, setSelectedCounty,
        comparedCountyIds, toggleComparedCounty, clearComparedCounties, setComparedCountyIds,
        layers, toggleLayer, setLayerOpacity,
        stressWeights, setStressWeight,
        ndviOverlayEnabled, setNdviOverlayEnabled,
        countyFillEnabled, setCountyFillEnabled,
        timeRange, setTimeRange,
        mapViewport, setMapViewport,
        sidebarOpen, setSidebarOpen,
        chatPinnedToSidebar, setChatPinnedToSidebar,
        hoveredCounty, setHoveredCounty,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) throw new Error('useDashboard must be used within DashboardProvider');
  return context;
}

import { useEffect, useRef, useCallback, memo, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MAPBOX_TOKEN, KENYA_CENTER, KENYA_ZOOM, MAP_STYLE, LAYER_COLORS, GIBS_NDVI_TILE_URL, formatGIBSDate } from '@/lib/mapbox';
import { KENYA_GEOJSON_URL, getCountyByName } from '@/data/kenya-counties-data';
import { useDashboard } from '@/context/DashboardContext';
import { fetchLayerMetrics } from '@/services/layerMetricsApi';
import type { CountyLayerMetric } from '@/types';

mapboxgl.accessToken = MAPBOX_TOKEN;

const GIBS_SOURCE_ID = 'gibs-ndvi';
const GIBS_LAYER_ID = 'gibs-ndvi-layer';

const MapView = memo(() => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const popup = useRef<mapboxgl.Popup | null>(null);
  const baseGeojson = useRef<any | null>(null);
  const comparedFeatureIdsRef = useRef<(string | number)[]>([]);
  const [layersReady, setLayersReady] = useState(false);
  const {
    layers,
    timeRange,
    stressWeights,
    ndviOverlayEnabled,
    countyFillEnabled,
    setSelectedCounty,
    setHoveredCounty,
    comparedCountyIds,
    mapViewport,
    setMapViewport,
  } = useDashboard();

  const getActiveLayer = useCallback(() => {
    return layers.find(l => l.visible) || layers[0];
  }, [layers]);

  const getPropertyForLayer = useCallback((layerId: string) => {
    switch (layerId) {
      case 'drought': return 'droughtSeverity';
      case 'flood': return 'floodRisk';
      case 'vegetation': return 'vegetationHealth';
      case 'composite': return 'climateStressIndex';
      default: return 'vulnerabilityScore';
    }
  }, []);

  const buildCountyGeojson = useCallback((metrics: CountyLayerMetric[] = []) => {
    if (!baseGeojson.current) return null;

    const metricsByCode = new Map(metrics.map((item) => [item.countyCode, item]));

    return {
      ...baseGeojson.current,
      features: baseGeojson.current.features.map((feature: any) => {
        const rawName = feature.properties?.COUNTY_NAM || feature.properties?.name || feature.properties?.NAME;
        const county = getCountyByName(rawName);
        const countyCode = Number(feature.properties?.COUNTY_COD ?? county?.code ?? 0);
        const countyId = county?.id ?? String(countyCode).padStart(3, '0');
        const metric = metricsByCode.get(countyCode);

        return {
          ...feature,
          id: countyId,
          properties: {
            ...feature.properties,
            countyId,
            countyName: county?.name ?? rawName ?? 'Unknown',
            droughtSeverity: metric?.droughtSeverity ?? county?.droughtSeverity ?? 50,
            floodRisk: metric?.floodRisk ?? county?.floodRisk ?? 50,
            vegetationHealth: metric?.vegetationHealth ?? county?.vegetationHealth ?? 50,
            vulnerabilityScore: metric?.vulnerabilityScore ?? county?.vulnerabilityScore ?? 50,
            climateStressIndex: metric?.climateStressIndex ?? county?.vulnerabilityScore ?? 50,
            population: county?.population ?? feature.properties?.population ?? 0,
          },
        };
      }),
    };
  }, []);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: MAP_STYLE,
      center: [mapViewport.lng ?? KENYA_CENTER[0], mapViewport.lat ?? KENYA_CENTER[1]],
      zoom: mapViewport.zoom ?? KENYA_ZOOM,
      minZoom: 4.5,
      maxZoom: 12,
      preserveDrawingBuffer: true,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'bottom-right');

    popup.current = new mapboxgl.Popup({
      closeButton: false,
      closeOnClick: false,
    });

    map.current.on('load', () => {
      fetch(KENYA_GEOJSON_URL)
        .then(res => res.json())
        .then(geojson => {
          // Add NASA GIBS NDVI raster source + layer.
          const gibsDate = formatGIBSDate(timeRange.month, timeRange.year);
          map.current!.addSource(GIBS_SOURCE_ID, {
            type: 'raster',
            tiles: [GIBS_NDVI_TILE_URL(gibsDate)],
            tileSize: 256,
          });
          map.current!.addLayer({
            id: GIBS_LAYER_ID,
            type: 'raster',
            source: GIBS_SOURCE_ID,
            paint: {
              'raster-opacity': 0,  // hidden by default; vegetation layer controls this
            },
          });

          baseGeojson.current = geojson;
          const initialCountyData = buildCountyGeojson();
          if (!initialCountyData) return;

          map.current!.addSource('counties', {
            type: 'geojson',
            data: initialCountyData,
          });

          map.current!.addLayer({
            id: 'counties-fill',
            type: 'fill',
            source: 'counties',
            paint: {
              'fill-color': [
                'interpolate', ['linear'],
                ['coalesce', ['get', 'droughtSeverity'], 50],
                0, LAYER_COLORS.drought[0],
                25, LAYER_COLORS.drought[1],
                50, LAYER_COLORS.drought[2],
                75, LAYER_COLORS.drought[3],
                100, LAYER_COLORS.drought[4],
              ],
              'fill-opacity': 0.7,
            },
          });

          map.current!.addLayer({
            id: 'counties-outline',
            type: 'line',
            source: 'counties',
            paint: {
              'line-color': 'hsl(199, 89%, 48%)',
              'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 2.5, 0.8],
              'line-opacity': 0.6,
            },
          });

          map.current!.addLayer({
            id: 'counties-highlight',
            type: 'line',
            source: 'counties',
            paint: {
              'line-color': 'hsl(199, 89%, 68%)',
              'line-width': 3,
              'line-opacity': ['case', ['boolean', ['feature-state', 'selected'], false], 1, 0],
            },
          });

          map.current!.addLayer({
            id: 'counties-compare',
            type: 'line',
            source: 'counties',
            paint: {
              'line-color': '#facc15',
              'line-width': 3.5,
              'line-opacity': ['case', ['boolean', ['feature-state', 'compare'], false], 0.95, 0],
            },
          });

          // Keep NDVI on top of county fill while preserving boundaries/selection lines.
          map.current!.moveLayer(GIBS_LAYER_ID, 'counties-outline');

          map.current!.on('moveend', () => {
            const center = map.current?.getCenter();
            const zoom = map.current?.getZoom();
            if (!center || typeof zoom !== 'number') return;
            setMapViewport({ lng: center.lng, lat: center.lat, zoom });
          });

          setLayersReady(true);

          // Hover
          let hoveredId: string | number | null = null;
          map.current!.on('mousemove', 'counties-fill', (e) => {
            if (!e.features?.length) return;
            map.current!.getCanvas().style.cursor = 'pointer';
            
            if (hoveredId !== null) {
              map.current!.setFeatureState({ source: 'counties', id: hoveredId }, { hover: false });
            }
            hoveredId = e.features[0].id ?? null;
            if (hoveredId !== null) {
              map.current!.setFeatureState({ source: 'counties', id: hoveredId }, { hover: true });
            }

            const props = e.features[0].properties;
            const name = props?.countyName || props?.COUNTY_NAM || 'Unknown';
            const score = props?.vulnerabilityScore ?? 'N/A';
            setHoveredCounty(name);

            popup.current!
              .setLngLat(e.lngLat)
              .setHTML(`
                <div style="font-size: 13px;">
                  <strong>${name}</strong>
                  <div style="margin-top: 4px; color: hsl(215 20% 55%);">
                    Vulnerability: <span style="color: hsl(199 89% 48%); font-weight: 600;">${score}</span>/100
                  </div>
                </div>
              `)
              .addTo(map.current!);
          });

          map.current!.on('mouseleave', 'counties-fill', () => {
            map.current!.getCanvas().style.cursor = '';
            if (hoveredId !== null) {
              map.current!.setFeatureState({ source: 'counties', id: hoveredId }, { hover: false });
            }
            hoveredId = null;
            setHoveredCounty(null);
            popup.current!.remove();
          });

          // Click
          map.current!.on('click', 'counties-fill', (e) => {
            if (!e.features?.length) return;
            const props = e.features[0].properties;
            const name = props?.countyName || props?.COUNTY_NAM;
            const county = getCountyByName(name);
            if (county) {
              setSelectedCounty(county);
            }
          });
        })
        .catch(console.error);
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [buildCountyGeojson, setMapViewport, setSelectedCounty, setHoveredCounty]);

  // Fetch time-aware county metrics via API contract (with mock fallback),
  // then update county source values without rebuilding the map.
  useEffect(() => {
    if (!map.current || !layersReady || !baseGeojson.current) return;

    let cancelled = false;

    fetchLayerMetrics(timeRange, stressWeights)
      .then((response) => {
        if (cancelled || !map.current) return;
        const data = buildCountyGeojson(response.metrics);
        if (!data) return;

        const source = map.current.getSource('counties') as mapboxgl.GeoJSONSource | undefined;
        source?.setData(data);
      })
      .catch((error) => {
        console.warn('Layer metrics update failed:', error);
      });

    return () => {
      cancelled = true;
    };
  }, [layersReady, timeRange, buildCountyGeojson, stressWeights]);

  // Sync map feature-state for compared counties.
  useEffect(() => {
    if (!map.current || !layersReady || !baseGeojson.current) return;

    for (const featureId of comparedFeatureIdsRef.current) {
      map.current.setFeatureState({ source: 'counties', id: featureId }, { compare: false });
    }

    const nextFeatureIds = comparedCountyIds;

    for (const featureId of nextFeatureIds) {
      map.current.setFeatureState({ source: 'counties', id: featureId }, { compare: true });
    }

    comparedFeatureIdsRef.current = nextFeatureIds;
  }, [comparedCountyIds, layersReady, timeRange.month, timeRange.year]);

  // Fly map when viewport is set programmatically (e.g. search/jump to county).
  useEffect(() => {
    if (!map.current || !layersReady) return;
    const center = map.current.getCenter();
    const zoom = map.current.getZoom();
    const dLng = Math.abs(center.lng - mapViewport.lng);
    const dLat = Math.abs(center.lat - mapViewport.lat);
    const dZoom = Math.abs(zoom - mapViewport.zoom);
    if (dLng < 1e-4 && dLat < 1e-4 && dZoom < 0.05) return;
    map.current.flyTo({
      center: [mapViewport.lng, mapViewport.lat],
      zoom: mapViewport.zoom,
      duration: 800,
    });
  }, [mapViewport.lng, mapViewport.lat, mapViewport.zoom, layersReady]);

  // Update layer colors when active layer changes
  useEffect(() => {
    if (!map.current || !layersReady) return;
    const activeLayer = getActiveLayer();
    const prop = getPropertyForLayer(activeLayer.id);
    const colors = LAYER_COLORS[activeLayer.id as keyof typeof LAYER_COLORS] || LAYER_COLORS.drought;

    try {
      map.current.setPaintProperty('counties-fill', 'fill-color', [
        'interpolate', ['linear'],
        ['coalesce', ['get', prop], 50],
        0, colors[0],
        25, colors[1],
        50, colors[2],
        75, colors[3],
        100, colors[4],
      ]);
      map.current.setPaintProperty('counties-fill', 'fill-opacity', countyFillEnabled ? activeLayer.opacity : 0);
    } catch (e) {
      // Layer may not be ready yet
    }
  }, [layers, layersReady, getActiveLayer, getPropertyForLayer, countyFillEnabled]);

  // Sync NASA GIBS NDVI raster tiles with vegetation layer toggle + time slider
  useEffect(() => {
    if (!map.current || !layersReady) return;

    const vegLayer = layers.find(l => l.id === 'vegetation');
    const isVisible = (vegLayer?.visible ?? false) && ndviOverlayEnabled;

    try {
      // Update opacity: show GIBS tiles only when vegetation layer is on
      map.current.setPaintProperty(
        GIBS_LAYER_ID,
        'raster-opacity',
        isVisible ? (vegLayer?.opacity ?? 0.7) : 0
      );

      if (isVisible) {
        // Swap tile URL to match the current time slider date
        const date = formatGIBSDate(timeRange.month, timeRange.year);
        const source = map.current.getSource(GIBS_SOURCE_ID) as mapboxgl.RasterTileSource;
        if (source) {
          // Mapbox doesn't have a setTiles method on the public API,
          // so we remove + re-add the source and layer
          map.current.removeLayer(GIBS_LAYER_ID);
          map.current.removeSource(GIBS_SOURCE_ID);

          map.current.addSource(GIBS_SOURCE_ID, {
            type: 'raster',
            tiles: [GIBS_NDVI_TILE_URL(date)],
            tileSize: 256,
          });
          // Re-add above county fill (below outlines).
          map.current.addLayer(
            {
              id: GIBS_LAYER_ID,
              type: 'raster',
              source: GIBS_SOURCE_ID,
              paint: { 'raster-opacity': vegLayer?.opacity ?? 0.7 },
            },
            'counties-outline'
          );
        }
      }
    } catch (e) {
      console.warn('GIBS layer update error:', e);
    }
  }, [layers, layersReady, timeRange, ndviOverlayEnabled]);

  return (
    <div ref={mapContainer} className="absolute inset-0 w-full h-full" />
  );
});

MapView.displayName = 'MapView';
export default MapView;

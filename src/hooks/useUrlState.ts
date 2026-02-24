import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDashboard } from '@/context/DashboardContext';
import { getCurrentTimeRange, NDVI_START_YEAR } from '@/lib/ndviTimeline';

const toFixedString = (value: number, digits: number) => Number.isFinite(value) ? value.toFixed(digits) : '';

const parseNumber = (value: string | null, fallback: number) => {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export function useUrlState() {
  const [searchParams, setSearchParams] = useSearchParams();
  const hydratedRef = useRef(false);
  const {
    layers,
    toggleLayer,
    timeRange,
    setTimeRange,
    comparedCountyIds,
    setComparedCountyIds,
    mapViewport,
    setMapViewport,
  } = useDashboard();

  const activeLayer = useMemo(() => layers.find((layer) => layer.visible) ?? layers[0], [layers]);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const layerFromUrl = searchParams.get('layer');
    const monthFromUrl = searchParams.get('month');
    const yearFromUrl = searchParams.get('year');
    const countiesFromUrl = searchParams.get('counties');
    const lngFromUrl = searchParams.get('lng');
    const latFromUrl = searchParams.get('lat');
    const zoomFromUrl = searchParams.get('zoom');

    if (layerFromUrl && layers.some((layer) => layer.id === layerFromUrl) && activeLayer.id !== layerFromUrl) {
      toggleLayer(layerFromUrl);
    }

    if (monthFromUrl || yearFromUrl) {
      const current = getCurrentTimeRange();
      let year = Math.max(NDVI_START_YEAR, Math.min(current.year, parseNumber(yearFromUrl, timeRange.year)));
      let month = parseNumber(monthFromUrl, timeRange.month);
      month = Math.max(0, Math.min(11, month));
      if (year === current.year) {
        month = Math.min(month, current.month);
      }
      setTimeRange({ month, year });
    }

    if (countiesFromUrl) {
      const ids = countiesFromUrl
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
        .slice(0, 3);
      setComparedCountyIds(ids);
    }

    if (lngFromUrl || latFromUrl || zoomFromUrl) {
      setMapViewport({
        lng: parseNumber(lngFromUrl, mapViewport.lng),
        lat: parseNumber(latFromUrl, mapViewport.lat),
        zoom: parseNumber(zoomFromUrl, mapViewport.zoom),
      });
    }
  }, [
    searchParams,
    layers,
    activeLayer.id,
    toggleLayer,
    timeRange.month,
    timeRange.year,
    setTimeRange,
    setComparedCountyIds,
    setMapViewport,
    mapViewport.lng,
    mapViewport.lat,
    mapViewport.zoom,
  ]);

  useEffect(() => {
    if (!hydratedRef.current) return;

    const next = new URLSearchParams(searchParams);
    next.set('layer', activeLayer.id);
    next.set('month', String(timeRange.month));
    next.set('year', String(timeRange.year));
    if (comparedCountyIds.length) {
      next.set('counties', comparedCountyIds.join(','));
    } else {
      next.delete('counties');
    }
    next.set('lng', toFixedString(mapViewport.lng, 4));
    next.set('lat', toFixedString(mapViewport.lat, 4));
    next.set('zoom', toFixedString(mapViewport.zoom, 2));

    const currentString = searchParams.toString();
    const nextString = next.toString();
    if (currentString !== nextString) {
      setSearchParams(next, { replace: true });
    }
  }, [activeLayer.id, comparedCountyIds, mapViewport.lat, mapViewport.lng, mapViewport.zoom, searchParams, setSearchParams, timeRange.month, timeRange.year]);
}


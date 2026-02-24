// Mapbox publishable token — safe to store in code
// Replace with your own token from https://account.mapbox.com/access-tokens/
export const MAPBOX_TOKEN =
  import.meta.env.VITE_MAPBOX_TOKEN;

export const KENYA_CENTER: [number, number] = [37.9062, 0.0236];
export const KENYA_ZOOM = 5.8;

export const MAP_STYLE = "mapbox://styles/mapbox/dark-v11";

export const LAYER_COLORS = {
  drought: ["#fef0d9", "#fdcc8a", "#fc8d59", "#e34a33", "#b30000"],
  flood: ["#eff3ff", "#bdd7e7", "#6baed6", "#3182bd", "#08519c"],
  vegetation: ["#d73027", "#fc8d59", "#fee08b", "#d9ef8b", "#1a9850"],
  composite: ["#e0ecf4", "#9ebcda", "#8c6bb1", "#88419d", "#4d004b"],
};

// NASA GIBS WMTS configuration for NDVI raster tiles.
// The MODIS_Terra_NDVI_8Day layer supports explicit ISO dates.
export const GIBS_NDVI_TILE_URL = (date: string) =>
  `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`;

export const formatGIBSDate = (month: number, year: number): string => {
  // GIBS NDVI availability for this layer starts in early 2025.
  const minDate = new Date(Date.UTC(2025, 1, 12));
  const requested = new Date(Date.UTC(year, month, 1));
  const now = new Date();
  const maxDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const clampedMs = Math.min(Math.max(requested.getTime(), minDate.getTime()), maxDate.getTime());
  const clamped = new Date(clampedMs);
  const y = clamped.getUTCFullYear();
  const m = String(clamped.getUTCMonth() + 1).padStart(2, '0');
  const d = String(clamped.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

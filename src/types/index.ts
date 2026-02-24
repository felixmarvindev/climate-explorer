export interface County {
  id: string;
  name: string;
  code: number;
  population: number;
  area: number;
  climateZone: string;
  droughtSeverity: number;
  floodRisk: number;
  vegetationHealth: number;
  vulnerabilityScore: number;
  center: [number, number];
  ndviTimeSeries: { month: string; value: number }[];
  rainfallData: { month: string; rainfall: number; droughtMonths: number }[];
}

export interface LayerConfig {
  id: 'drought' | 'flood' | 'vegetation' | 'composite';
  name: string;
  visible: boolean;
  opacity: number;
  colorRamp: string[];
  description: string;
  icon: string;
}

export interface TimeRange {
  month: number;
  year: number;
}

export interface MapViewport {
  lng: number;
  lat: number;
  zoom: number;
}

export interface CountyLayerMetric {
  countyCode: number;
  droughtSeverity: number;
  floodRisk: number;
  vegetationHealth: number;
  vulnerabilityScore: number;
  climateStressIndex: number;
}

export interface LayerMetricsResponse {
  month: number;
  year: number;
  metrics: CountyLayerMetric[];
}

export interface StressWeights {
  drought: number;
  flood: number;
  vegetation: number;
}

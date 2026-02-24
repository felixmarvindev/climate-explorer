import { kenyaCounties } from '@/data/kenya-counties-data';
import type { CountyLayerMetric, LayerMetricsResponse, StressWeights, TimeRange } from '@/types';

const clampToPercentage = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

const getDeterministicNoise = (countyCode: number, month: number, year: number) => {
  const seed = countyCode * 97 + month * 31 + year * 17;
  return Math.sin(seed) * 5;
};

const DEFAULT_STRESS_WEIGHTS: StressWeights = {
  drought: 0.4,
  flood: 0.35,
  vegetation: 0.25,
};

const normalizeWeights = (weights: StressWeights): StressWeights => {
  const safe = {
    drought: Math.max(0, weights.drought),
    flood: Math.max(0, weights.flood),
    vegetation: Math.max(0, weights.vegetation),
  };
  const total = safe.drought + safe.flood + safe.vegetation;
  if (total <= 0) return DEFAULT_STRESS_WEIGHTS;
  return {
    drought: safe.drought / total,
    flood: safe.flood / total,
    vegetation: safe.vegetation / total,
  };
};

const computeClimateStressIndex = (
  droughtSeverity: number,
  floodRisk: number,
  vegetationHealth: number,
  weights: StressWeights
) => {
  const normalized = normalizeWeights(weights);
  return clampToPercentage(
    droughtSeverity * normalized.drought +
      floodRisk * normalized.flood +
      (100 - vegetationHealth) * normalized.vegetation
  );
};

const buildMockMetrics = ({ month, year }: TimeRange, weights: StressWeights): CountyLayerMetric[] => {
  const monthAngle = (month / 12) * Math.PI * 2;

  return kenyaCounties.map((county) => {
    const seasonal = Math.sin(monthAngle + county.code / 12);
    const inverseSeasonal = Math.cos(monthAngle + county.code / 10);
    const noise = getDeterministicNoise(county.code, month, year);

    const droughtSeverity = clampToPercentage(county.droughtSeverity + seasonal * 8 + noise * 0.4);
    const floodRisk = clampToPercentage(county.floodRisk + inverseSeasonal * 10 - seasonal * 2 + noise * 0.35);
    const vegetationHealth = clampToPercentage(county.vegetationHealth + seasonal * 7 - droughtSeverity * 0.03 + noise * 0.3);
    const vulnerabilityScore = clampToPercentage(
      droughtSeverity * 0.4 + floodRisk * 0.35 + (100 - vegetationHealth) * 0.25
    );
    const climateStressIndex = computeClimateStressIndex(droughtSeverity, floodRisk, vegetationHealth, weights);

    return {
      countyCode: county.code,
      droughtSeverity,
      floodRisk,
      vegetationHealth,
      vulnerabilityScore,
      climateStressIndex,
    };
  });
};

const normalizeApiPayload = (payload: unknown, fallbackRange: TimeRange, weights: StressWeights): LayerMetricsResponse => {
  if (
    !payload ||
    typeof payload !== 'object' ||
    !Array.isArray((payload as LayerMetricsResponse).metrics)
  ) {
    throw new Error('Layer metrics payload missing metrics array');
  }

  const response = payload as LayerMetricsResponse;
  return {
    month: typeof response.month === 'number' ? response.month : fallbackRange.month,
    year: typeof response.year === 'number' ? response.year : fallbackRange.year,
    metrics: response.metrics.map((item) => {
      const droughtSeverity = clampToPercentage(Number(item.droughtSeverity));
      const floodRisk = clampToPercentage(Number(item.floodRisk));
      const vegetationHealth = clampToPercentage(Number(item.vegetationHealth));
      return {
        countyCode: Number(item.countyCode),
        droughtSeverity,
        floodRisk,
        vegetationHealth,
        vulnerabilityScore: clampToPercentage(Number(item.vulnerabilityScore)),
        climateStressIndex: clampToPercentage(
          Number(item.climateStressIndex ?? computeClimateStressIndex(droughtSeverity, floodRisk, vegetationHealth, weights))
        ),
      };
    }),
  };
};

export async function fetchLayerMetrics(
  timeRange: TimeRange,
  stressWeights: StressWeights = DEFAULT_STRESS_WEIGHTS
): Promise<LayerMetricsResponse> {
  const apiBase = import.meta.env.VITE_LAYER_API_URL?.trim();

  if (apiBase) {
    try {
      const searchParams = new URLSearchParams({
        month: String(timeRange.month),
        year: String(timeRange.year),
        droughtWeight: String(stressWeights.drought),
        floodWeight: String(stressWeights.flood),
        vegetationWeight: String(stressWeights.vegetation),
      });

      const response = await fetch(`${apiBase.replace(/\/$/, '')}/layers?${searchParams.toString()}`);
      if (!response.ok) {
        throw new Error(`Layer API request failed with status ${response.status}`);
      }

      const payload = await response.json();
      return normalizeApiPayload(payload, timeRange, stressWeights);
    } catch (error) {
      console.warn('Layer API unavailable, using mock metrics fallback.', error);
    }
  }

  return {
    month: timeRange.month,
    year: timeRange.year,
    metrics: buildMockMetrics(timeRange, stressWeights),
  };
}

import { kenyaCounties } from '@/data/kenya-counties-data';
import type { CountyLayerMetric, TimeRange } from '@/types';

const countyByCode = new Map(kenyaCounties.map((county) => [county.code, county]));

const escapeCsv = (value: string | number) => {
  const stringValue = String(value);
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

export const buildMetricsCsv = (metrics: CountyLayerMetric[], timeRange: TimeRange) => {
  const headers = [
    'countyId',
    'countyCode',
    'countyName',
    'month',
    'year',
    'droughtSeverity',
    'floodRisk',
    'vegetationHealth',
    'vulnerabilityScore',
    'climateStressIndex',
  ];

  const rows = metrics.map((metric) => {
    const county = countyByCode.get(metric.countyCode);
    return [
      county?.id ?? '',
      metric.countyCode,
      county?.name ?? `County ${metric.countyCode}`,
      timeRange.month + 1,
      timeRange.year,
      metric.droughtSeverity,
      metric.floodRisk,
      metric.vegetationHealth,
      metric.vulnerabilityScore,
      metric.climateStressIndex,
    ].map(escapeCsv).join(',');
  });

  return [headers.join(','), ...rows].join('\n');
};

export const downloadTextFile = (filename: string, content: string, mimeType = 'text/plain;charset=utf-8') => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const downloadDataUrl = (filename: string, dataUrl: string) => {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

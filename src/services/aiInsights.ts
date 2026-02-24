import { kenyaCounties } from '@/data/kenya-counties-data';
import type { CountyLayerMetric, TimeRange } from '@/types';

interface InsightInput {
  timeRange: TimeRange;
  activeLayerName: string;
  metrics: CountyLayerMetric[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const countyByCode = new Map(kenyaCounties.map((county) => [county.code, county.name]));

const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;

const formatCountyList = (items: CountyLayerMetric[], key: keyof CountyLayerMetric) =>
  items
    .slice(0, 3)
    .map((item) => `${countyByCode.get(item.countyCode) ?? `County ${item.countyCode}`} (${item[key]})`)
    .join(', ');

const buildPrompt = ({ timeRange, activeLayerName, metrics }: InsightInput) => {
  const monthLabel = `${MONTHS[timeRange.month]} ${timeRange.year}`;
  const byDrought = [...metrics].sort((a, b) => b.droughtSeverity - a.droughtSeverity);
  const byFlood = [...metrics].sort((a, b) => b.floodRisk - a.floodRisk);
  const byVegetation = [...metrics].sort((a, b) => a.vegetationHealth - b.vegetationHealth);
  const byVulnerability = [...metrics].sort((a, b) => b.vulnerabilityScore - a.vulnerabilityScore);

  const context = [
    `Time window: ${monthLabel}`,
    `Active layer: ${activeLayerName}`,
    `Average drought severity: ${average(metrics.map((m) => m.droughtSeverity))}`,
    `Average flood risk: ${average(metrics.map((m) => m.floodRisk))}`,
    `Average vegetation health: ${average(metrics.map((m) => m.vegetationHealth))}`,
    `Top drought hotspots: ${formatCountyList(byDrought, 'droughtSeverity')}`,
    `Top flood hotspots: ${formatCountyList(byFlood, 'floodRisk')}`,
    `Lowest vegetation counties: ${formatCountyList(byVegetation, 'vegetationHealth')}`,
    `Most vulnerable counties: ${formatCountyList(byVulnerability, 'vulnerabilityScore')}`,
  ];

  return `You are a climate data analyst helping with a Kenya climate map portfolio project.
Provide exactly 3 concise bullet insights and 1 suggested action.
Keep each bullet under 20 words.
No markdown headings, no preamble.

${context.join('\n')}`;
};

const parseBullets = (text: string): string[] => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*]\s*/, ''))
    .map((line) => line.replace(/^\d+\.\s*/, ''))
    .filter(Boolean);

  return lines.slice(0, 4);
};

async function requestOpenRouter(prompt: string, apiKey: string): Promise<string[] | null> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Climate Vulnerability Explorer',
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      temperature: 0.3,
      max_tokens: 220,
      messages: [
        { role: 'system', content: 'Return concise climate insights only.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter error ${response.status}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  return typeof content === 'string' ? parseBullets(content) : null;
}

async function requestGroq(prompt: string, apiKey: string): Promise<string[] | null> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      temperature: 0.3,
      max_tokens: 220,
      messages: [
        { role: 'system', content: 'Return concise climate insights only.' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq error ${response.status}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  return typeof content === 'string' ? parseBullets(content) : null;
}

export function buildFallbackInsights({ timeRange, metrics }: InsightInput): string[] {
  const byDrought = [...metrics].sort((a, b) => b.droughtSeverity - a.droughtSeverity);
  const byFlood = [...metrics].sort((a, b) => b.floodRisk - a.floodRisk);
  const byVegetation = [...metrics].sort((a, b) => a.vegetationHealth - b.vegetationHealth);
  const monthLabel = `${MONTHS[timeRange.month]} ${timeRange.year}`;

  return [
    `${monthLabel}: ${countyByCode.get(byDrought[0]?.countyCode ?? 0) ?? 'Northern counties'} leads drought pressure.`,
    `${countyByCode.get(byFlood[0]?.countyCode ?? 0) ?? 'Lake-region counties'} shows the highest flood exposure currently.`,
    `${countyByCode.get(byVegetation[0]?.countyCode ?? 0) ?? 'Arid counties'} has the weakest vegetation health this month.`,
    'Action: Prioritize drought resilience and flood early-warning support in highest-risk counties.',
  ];
}

export async function generateAiInsights(input: InsightInput): Promise<string[]> {
  const prompt = buildPrompt(input);
  const openRouterKey = import.meta.env.VITE_OPENROUTER_API_KEY?.trim();
  const groqKey = import.meta.env.VITE_GROQ_API_KEY?.trim();

  if (openRouterKey) {
    try {
      const insights = await requestOpenRouter(prompt, openRouterKey);
      if (insights && insights.length) return insights;
    } catch (error) {
      console.warn('OpenRouter insights request failed', error);
    }
  }

  if (groqKey) {
    try {
      const insights = await requestGroq(prompt, groqKey);
      if (insights && insights.length) return insights;
    } catch (error) {
      console.warn('Groq insights request failed', error);
    }
  }

  return buildFallbackInsights(input);
}

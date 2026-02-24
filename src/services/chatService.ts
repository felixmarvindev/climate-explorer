/**
 * Chat: answers general climate/Kenya questions and uses injected app context
 * (counties, layer, time, metrics) when the user asks about the map or selected data.
 * Uses same OpenRouter / Groq setup as AI insights.
 */

import { kenyaCounties, getCountyById } from '@/data/kenya-counties-data';
import type { County, TimeRange } from '@/types';
import type { CountyLayerMetric } from '@/types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface ChatContextInput {
  timeRange: TimeRange;
  activeLayerName: string;
  selectedCounty: County | null;
  comparedCountyIds: string[];
  metrics: CountyLayerMetric[];
}

const countyByCode = new Map(kenyaCounties.map((c) => [c.code, c.name]));

function formatCountySummary(county: County, metric?: CountyLayerMetric) {
  const m = metric;
  const drought = m?.droughtSeverity ?? county.droughtSeverity;
  const flood = m?.floodRisk ?? county.floodRisk;
  const veg = m?.vegetationHealth ?? county.vegetationHealth;
  const stress = m?.climateStressIndex ?? county.vulnerabilityScore;
  return `${county.name}: drought ${drought}, flood ${flood}, vegetation ${veg}, climate stress ${stress}; zone ${county.climateZone}.`;
}

/** Build context string from current map state; injected so the model can use it when relevant. */
export function buildChatContext(input: ChatContextInput): string {
  const { timeRange, activeLayerName, selectedCounty, comparedCountyIds, metrics } = input;
  const monthLabel = `${MONTHS[timeRange.month]} ${timeRange.year}`;
  const metricsByCode = new Map(metrics.map((m) => [m.countyCode, m]));

  const lines: string[] = [
    `Current time: ${monthLabel}. Active map layer: ${activeLayerName}.`,
  ];

  if (selectedCounty) {
    const metric = metricsByCode.get(selectedCounty.code);
    lines.push(`Selected county: ${formatCountySummary(selectedCounty, metric)}`);
  }

  const compared = comparedCountyIds
    .map((id) => getCountyById(id))
    .filter(Boolean) as County[];
  if (compared.length) {
    const summaries = compared.map((c) => {
      const metric = metricsByCode.get(c.code);
      return formatCountySummary(c, metric);
    });
    lines.push('Counties in compare: ' + summaries.join(' | '));
  }

  const topDrought = [...metrics].sort((a, b) => b.droughtSeverity - a.droughtSeverity).slice(0, 3);
  const topFlood = [...metrics].sort((a, b) => b.floodRisk - a.floodRisk).slice(0, 3);
  lines.push(
    'Top drought (this period): ' + topDrought.map((m) => `${countyByCode.get(m.countyCode)} ${m.droughtSeverity}`).join(', ')
  );
  lines.push(
    'Top flood (this period): ' + topFlood.map((m) => `${countyByCode.get(m.countyCode)} ${m.floodRisk}`).join(', ')
  );

  return lines.join('\n');
}

const SYSTEM_PROMPT = `You are a helpful climate and environment assistant for a Kenya climate vulnerability map app. You can answer both:

1) **General questions**: climate change, drought, floods, vegetation (NDVI), Kenya's geography, adaptation, early warning, or related topics. Give concise, informative answers (a few sentences; more if the user asks for detail). Stay factual and avoid making up specific statistics unless from general knowledge.

2) **Map-specific questions**: When the user asks about the selected county, compared counties, or "current" / "this month" data, use ONLY the provided context below. Do not invent county names or numbers for the map—if it's not in the context, say so and suggest selecting a county or changing the layer.

Prefer brief replies (1–4 sentences) unless the user asks for more.`;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const MAX_HISTORY = 10;

async function requestOpenRouter(
  context: string,
  messages: ChatMessage[],
  apiKey: string
): Promise<string> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Climate Vulnerability Explorer',
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      temperature: 0.4,
      max_tokens: 600,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT + '\n\nContext:\n' + context },
        ...messages.slice(-MAX_HISTORY * 2).map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenRouter ${response.status}: ${err}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content.trim() : 'Sorry, I could not generate a reply.';
}

async function requestGroq(
  context: string,
  messages: ChatMessage[],
  apiKey: string
): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      temperature: 0.4,
      max_tokens: 600,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT + '\n\nContext:\n' + context },
        ...messages.slice(-MAX_HISTORY * 2).map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq ${response.status}: ${err}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content.trim() : 'Sorry, I could not generate a reply.';
}

/** Send user message with current context; returns assistant reply. */
export async function sendChatMessage(
  context: string,
  messages: ChatMessage[]
): Promise<string> {
  const openRouterKey = import.meta.env.VITE_OPENROUTER_API_KEY?.trim();
  const groqKey = import.meta.env.VITE_GROQ_API_KEY?.trim();

  if (openRouterKey) {
    try {
      return await requestOpenRouter(context, messages, openRouterKey);
    } catch (e) {
      console.warn('OpenRouter chat failed', e);
      if (groqKey) {
        try {
          return await requestGroq(context, messages, groqKey);
        } catch (e2) {
          console.warn('Groq chat failed', e2);
          throw e;
        }
      }
      throw e;
    }
  }

  if (groqKey) {
    return await requestGroq(context, messages, groqKey);
  }

  throw new Error('No chat API key. Add VITE_OPENROUTER_API_KEY or VITE_GROQ_API_KEY to .env.local.');
}

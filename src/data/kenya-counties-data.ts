import { County } from '@/types';

function generateNDVI(base: number): { month: string; value: number }[] {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.map((month, i) => ({
    month,
    value: Math.max(0.1, Math.min(0.9, base + Math.sin(i / 2) * 0.15 + (Math.random() - 0.5) * 0.1)),
  }));
}

function generateRainfall(): { month: string; rainfall: number; droughtMonths: number }[] {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.map((month, i) => ({
    month,
    rainfall: Math.round([30, 40, 80, 150, 120, 40, 20, 25, 35, 90, 130, 60][i] * (0.7 + Math.random() * 0.6)),
    droughtMonths: [5, 6, 7, 8].includes(i) ? 1 : 0,
  }));
}

export const kenyaCounties: County[] = [
  { id: '001', name: 'Mombasa', code: 1, population: 1208333, area: 212, climateZone: 'Coastal', droughtSeverity: 35, floodRisk: 72, vegetationHealth: 55, vulnerabilityScore: 54, center: [39.6682, -4.0435] },
  { id: '002', name: 'Kwale', code: 2, population: 866820, area: 8270, climateZone: 'Coastal', droughtSeverity: 42, floodRisk: 58, vegetationHealth: 62, vulnerabilityScore: 48, center: [39.4606, -4.1816] },
  { id: '003', name: 'Kilifi', code: 3, population: 1453787, area: 12246, climateZone: 'Coastal', droughtSeverity: 48, floodRisk: 55, vegetationHealth: 58, vulnerabilityScore: 52, center: [39.8499, -3.5107] },
  { id: '004', name: 'Tana River', code: 4, population: 315943, area: 35375, climateZone: 'Semi-Arid', droughtSeverity: 78, floodRisk: 82, vegetationHealth: 30, vulnerabilityScore: 85, center: [39.6518, -1.8321] },
  { id: '005', name: 'Lamu', code: 5, population: 143920, area: 6273, climateZone: 'Coastal', droughtSeverity: 40, floodRisk: 65, vegetationHealth: 60, vulnerabilityScore: 45, center: [40.9020, -2.2686] },
  { id: '006', name: 'Taita-Taveta', code: 6, population: 340671, area: 17084, climateZone: 'Semi-Arid', droughtSeverity: 62, floodRisk: 35, vegetationHealth: 45, vulnerabilityScore: 58, center: [38.3552, -3.3161] },
  { id: '007', name: 'Garissa', code: 7, population: 841353, area: 44175, climateZone: 'Arid', droughtSeverity: 88, floodRisk: 70, vegetationHealth: 18, vulnerabilityScore: 92, center: [39.6380, 0.4532] },
  { id: '008', name: 'Wajir', code: 8, population: 781263, area: 55841, climateZone: 'Arid', droughtSeverity: 92, floodRisk: 45, vegetationHealth: 12, vulnerabilityScore: 95, center: [40.0573, 1.7471] },
  { id: '009', name: 'Mandera', code: 9, population: 867457, area: 25798, climateZone: 'Arid', droughtSeverity: 95, floodRisk: 50, vegetationHealth: 10, vulnerabilityScore: 97, center: [40.9575, 3.5238] },
  { id: '010', name: 'Marsabit', code: 10, population: 459785, area: 66923, climateZone: 'Arid', droughtSeverity: 85, floodRisk: 30, vegetationHealth: 15, vulnerabilityScore: 88, center: [37.9784, 2.3284] },
  { id: '011', name: 'Isiolo', code: 11, population: 268002, area: 25605, climateZone: 'Arid', droughtSeverity: 80, floodRisk: 35, vegetationHealth: 22, vulnerabilityScore: 82, center: [38.4857, 0.9060] },
  { id: '012', name: 'Meru', code: 12, population: 1545714, area: 6930, climateZone: 'Highland', droughtSeverity: 28, floodRisk: 40, vegetationHealth: 72, vulnerabilityScore: 32, center: [37.8087, 0.0515] },
  { id: '013', name: 'Tharaka-Nithi', code: 13, population: 393177, area: 2609, climateZone: 'Highland', droughtSeverity: 35, floodRisk: 38, vegetationHealth: 68, vulnerabilityScore: 35, center: [37.8590, -0.3069] },
  { id: '014', name: 'Embu', code: 14, population: 608599, area: 2818, climateZone: 'Highland', droughtSeverity: 30, floodRisk: 42, vegetationHealth: 70, vulnerabilityScore: 33, center: [37.6566, -0.5389] },
  { id: '015', name: 'Kitui', code: 15, population: 1136187, area: 24385, climateZone: 'Semi-Arid', droughtSeverity: 72, floodRisk: 48, vegetationHealth: 35, vulnerabilityScore: 70, center: [38.3459, -1.3668] },
  { id: '016', name: 'Machakos', code: 16, population: 1421932, area: 6208, climateZone: 'Semi-Arid', droughtSeverity: 55, floodRisk: 50, vegetationHealth: 45, vulnerabilityScore: 55, center: [37.2634, -1.5177] },
  { id: '017', name: 'Makueni', code: 17, population: 987653, area: 8008, climateZone: 'Semi-Arid', droughtSeverity: 65, floodRisk: 45, vegetationHealth: 38, vulnerabilityScore: 62, center: [37.6238, -2.2560] },
  { id: '018', name: 'Nyandarua', code: 18, population: 638289, area: 3245, climateZone: 'Highland', droughtSeverity: 20, floodRisk: 55, vegetationHealth: 78, vulnerabilityScore: 28, center: [36.5220, -0.1804] },
  { id: '019', name: 'Nyeri', code: 19, population: 759164, area: 3337, climateZone: 'Highland', droughtSeverity: 22, floodRisk: 45, vegetationHealth: 75, vulnerabilityScore: 25, center: [36.9515, -0.4197] },
  { id: '020', name: 'Kirinyaga', code: 20, population: 610411, area: 1478, climateZone: 'Highland', droughtSeverity: 18, floodRisk: 52, vegetationHealth: 80, vulnerabilityScore: 22, center: [37.2833, -0.5249] },
  { id: '021', name: "Murang'a", code: 21, population: 1056640, area: 2558, climateZone: 'Highland', droughtSeverity: 22, floodRisk: 50, vegetationHealth: 76, vulnerabilityScore: 26, center: [37.0400, -0.7839] },
  { id: '022', name: 'Kiambu', code: 22, population: 2417735, area: 2543, climateZone: 'Highland', droughtSeverity: 15, floodRisk: 55, vegetationHealth: 65, vulnerabilityScore: 25, center: [36.8328, -1.0314] },
  { id: '023', name: 'Turkana', code: 23, population: 926976, area: 71598, climateZone: 'Arid', droughtSeverity: 93, floodRisk: 55, vegetationHealth: 8, vulnerabilityScore: 96, center: [35.5658, 3.3122] },
  { id: '024', name: 'West Pokot', code: 24, population: 621241, area: 9169, climateZone: 'Semi-Arid', droughtSeverity: 60, floodRisk: 65, vegetationHealth: 42, vulnerabilityScore: 65, center: [35.1095, 1.7399] },
  { id: '025', name: 'Samburu', code: 25, population: 310327, area: 21022, climateZone: 'Arid', droughtSeverity: 82, floodRisk: 32, vegetationHealth: 20, vulnerabilityScore: 84, center: [36.8734, 1.2150] },
  { id: '026', name: 'Trans-Nzoia', code: 26, population: 990341, area: 2470, climateZone: 'Highland', droughtSeverity: 18, floodRisk: 60, vegetationHealth: 82, vulnerabilityScore: 22, center: [34.9509, 1.0567] },
  { id: '027', name: 'Uasin Gishu', code: 27, population: 1163186, area: 3345, climateZone: 'Highland', droughtSeverity: 15, floodRisk: 48, vegetationHealth: 78, vulnerabilityScore: 20, center: [35.3027, 0.5143] },
  { id: '028', name: 'Elgeyo-Marakwet', code: 28, population: 454480, area: 3030, climateZone: 'Highland', droughtSeverity: 25, floodRisk: 62, vegetationHealth: 70, vulnerabilityScore: 30, center: [35.5188, 0.8047] },
  { id: '029', name: 'Nandi', code: 29, population: 885711, area: 2884, climateZone: 'Highland', droughtSeverity: 18, floodRisk: 50, vegetationHealth: 80, vulnerabilityScore: 22, center: [35.1810, 0.1833] },
  { id: '030', name: 'Baringo', code: 30, population: 666763, area: 11015, climateZone: 'Semi-Arid', droughtSeverity: 58, floodRisk: 55, vegetationHealth: 40, vulnerabilityScore: 58, center: [35.9390, 0.6710] },
  { id: '031', name: 'Laikipia', code: 31, population: 518560, area: 9462, climateZone: 'Semi-Arid', droughtSeverity: 45, floodRisk: 35, vegetationHealth: 55, vulnerabilityScore: 42, center: [36.7819, 0.2261] },
  { id: '032', name: 'Nakuru', code: 32, population: 2162202, area: 7495, climateZone: 'Highland', droughtSeverity: 22, floodRisk: 52, vegetationHealth: 68, vulnerabilityScore: 28, center: [36.0800, -0.3031] },
  { id: '033', name: 'Narok', code: 33, population: 1157873, area: 17933, climateZone: 'Semi-Arid', droughtSeverity: 45, floodRisk: 48, vegetationHealth: 60, vulnerabilityScore: 42, center: [35.8700, -1.0918] },
  { id: '034', name: 'Kajiado', code: 34, population: 1117840, area: 21901, climateZone: 'Semi-Arid', droughtSeverity: 55, floodRisk: 40, vegetationHealth: 42, vulnerabilityScore: 52, center: [36.7820, -2.0981] },
  { id: '035', name: 'Kericho', code: 35, population: 901777, area: 2454, climateZone: 'Highland', droughtSeverity: 12, floodRisk: 55, vegetationHealth: 85, vulnerabilityScore: 18, center: [35.2863, -0.3692] },
  { id: '036', name: 'Bomet', code: 36, population: 875689, area: 2471, climateZone: 'Highland', droughtSeverity: 15, floodRisk: 52, vegetationHealth: 82, vulnerabilityScore: 20, center: [35.3412, -0.7816] },
  { id: '037', name: 'Kakamega', code: 37, population: 1867579, area: 3034, climateZone: 'Tropical', droughtSeverity: 10, floodRisk: 65, vegetationHealth: 88, vulnerabilityScore: 18, center: [34.7519, 0.2827] },
  { id: '038', name: 'Vihiga', code: 38, population: 590013, area: 531, climateZone: 'Tropical', droughtSeverity: 8, floodRisk: 60, vegetationHealth: 85, vulnerabilityScore: 16, center: [34.7234, 0.0837] },
  { id: '039', name: 'Bungoma', code: 39, population: 1670570, area: 3032, climateZone: 'Tropical', droughtSeverity: 12, floodRisk: 62, vegetationHealth: 82, vulnerabilityScore: 20, center: [34.5584, 0.5635] },
  { id: '040', name: 'Busia', code: 40, population: 893681, area: 1695, climateZone: 'Tropical', droughtSeverity: 15, floodRisk: 70, vegetationHealth: 78, vulnerabilityScore: 25, center: [34.1115, 0.4347] },
  { id: '041', name: 'Siaya', code: 41, population: 993183, area: 2530, climateZone: 'Tropical', droughtSeverity: 20, floodRisk: 68, vegetationHealth: 72, vulnerabilityScore: 28, center: [34.2422, -0.0617] },
  { id: '042', name: 'Kisumu', code: 42, population: 1155574, area: 2086, climateZone: 'Tropical', droughtSeverity: 18, floodRisk: 72, vegetationHealth: 70, vulnerabilityScore: 30, center: [34.7680, -0.0917] },
  { id: '043', name: 'Homa Bay', code: 43, population: 1131950, area: 3155, climateZone: 'Tropical', droughtSeverity: 22, floodRisk: 75, vegetationHealth: 68, vulnerabilityScore: 32, center: [34.4571, -0.5273] },
  { id: '044', name: 'Migori', code: 44, population: 1116436, area: 2586, climateZone: 'Tropical', droughtSeverity: 20, floodRisk: 68, vegetationHealth: 72, vulnerabilityScore: 28, center: [34.4731, -1.0634] },
  { id: '045', name: 'Kisii', code: 45, population: 1266860, area: 1318, climateZone: 'Highland', droughtSeverity: 10, floodRisk: 55, vegetationHealth: 82, vulnerabilityScore: 18, center: [34.7747, -0.6773] },
  { id: '046', name: 'Nyamira', code: 46, population: 605576, area: 899, climateZone: 'Highland', droughtSeverity: 12, floodRisk: 52, vegetationHealth: 80, vulnerabilityScore: 20, center: [34.9340, -0.5633] },
  { id: '047', name: 'Nairobi', code: 47, population: 4397073, area: 696, climateZone: 'Highland', droughtSeverity: 20, floodRisk: 60, vegetationHealth: 35, vulnerabilityScore: 35, center: [36.8219, -1.2921] },
].map((c) => ({
  ...c,
  center: c.center as [number, number],
  ndviTimeSeries: generateNDVI(c.vegetationHealth / 100),
  rainfallData: generateRainfall(),
})) satisfies County[];

export const KENYA_GEOJSON_URL = 'https://raw.githubusercontent.com/mikelmaron/kenya-election-data/master/data/counties.geojson';

export function getCountyById(id: string): County | undefined {
  return kenyaCounties.find(c => c.id === id);
}

export function getCountyByName(name?: string | null): County | undefined {
  if (!name) return undefined;

  const normalizeCountyName = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]/g, '');

  const normalizedName = normalizeCountyName(name);
  return kenyaCounties.find(c => normalizeCountyName(c.name) === normalizedName);
}

import { geoMercator, geoPath } from 'd3-geo';
import type { GeoPermissibleObjects } from 'd3-geo';
import southAsiaRaw from '../data/boundaries/south_asia_ne50m.json';

export const MAP_WIDTH = 980;
export const MAP_HEIGHT = 700;

/**
 * Shared projection configuration for Undivided Bharat & South Asia.
 * Both the 2D D3-geo SVG map and the 3D Three.js topographic relief slab
 * use this exact projection so every marker, river, route, coastline, and
 * shaded-relief pixel lines up with zero drift.
 */
export const MAP_CENTER: [number, number] = [78.8, 22.8];
export const MAP_SCALE = 1090;

export function createSouthAsiaProjection(width = MAP_WIDTH, height = MAP_HEIGHT) {
  const scaleFactor = width / MAP_WIDTH;
  return geoMercator()
    .center(MAP_CENTER)
    .scale(MAP_SCALE * scaleFactor)
    .translate([width / 2, height / 2]);
}

export interface RiverFeature {
  id: string;
  name: string;
  ancient?: boolean;
  major?: boolean;
  coords: [number, number][];
}

export interface MountainPass {
  name: string;
  coords: [number, number];
  align?: 'start' | 'end';
}

export interface MapLabelItem {
  label: string;
  coords: [number, number];
  style: 'sea' | 'ancient' | 'mountain';
  size?: number;
}

/**
 * Authentic South Asian river courses from Natural Earth / hydrographic references
 * (lon, lat waypoints), ordered downstream for realistic flow rendering.
 */
export const AUTHENTIC_RIVERS: RiverFeature[] = [
  {
    id: 'indus',
    name: 'Sindhu (Indus)',
    major: true,
    coords: [
      [81.35, 31.25],
      [79.75, 32.55],
      [78.85, 33.42],
      [77.58, 34.14],
      [76.45, 34.82],
      [75.45, 35.42],
      [74.55, 35.85],
      [73.55, 35.65],
      [72.92, 34.92],
      [72.32, 34.02],
      [71.52, 32.98],
      [71.08, 31.65],
      [70.82, 30.22],
      [70.28, 29.15],
      [69.45, 28.18],
      [68.78, 27.58],
      [68.32, 26.75],
      [68.37, 25.42],
      [68.02, 24.65],
      [67.55, 24.02],
    ],
  },
  {
    id: 'jhelum',
    name: 'Vitasta (Jhelum)',
    coords: [
      [75.25, 33.58],
      [74.82, 34.08],
      [74.34, 34.28],
      [73.85, 34.32],
      [73.47, 34.18],
      [73.68, 33.25],
      [73.52, 32.82],
      [72.88, 32.32],
      [72.18, 31.48],
      [72.12, 31.12],
    ],
  },
  {
    id: 'chenab',
    name: 'Asikni (Chenab)',
    coords: [
      [77.42, 32.65],
      [76.68, 32.92],
      [75.78, 33.15],
      [75.08, 33.05],
      [74.68, 32.78],
      [74.12, 32.55],
      [73.32, 32.02],
      [72.42, 31.52],
      [71.88, 30.58],
      [71.25, 29.62],
      [70.82, 29.12],
    ],
  },
  {
    id: 'ravi',
    name: 'Iravati (Ravi)',
    coords: [
      [76.72, 32.42],
      [75.95, 32.48],
      [75.22, 32.15],
      [74.55, 31.82],
      [74.22, 31.52],
      [73.42, 31.02],
      [72.45, 30.65],
      [71.85, 30.58],
    ],
  },
  {
    id: 'sutlej',
    name: 'Shutudri (Sutlej)',
    major: true,
    coords: [
      [81.15, 30.92],
      [79.75, 31.55],
      [78.65, 31.82],
      [77.65, 31.45],
      [76.55, 31.15],
      [75.65, 31.02],
      [74.85, 31.12],
      [74.22, 30.72],
      [73.32, 30.22],
      [72.22, 29.82],
      [71.32, 29.52],
      [70.82, 29.12],
    ],
  },
  {
    id: 'sarasvati',
    name: 'Sarasvati–Ghaggar Paleochannel',
    ancient: true,
    coords: [
      [77.32, 30.52],
      [76.62, 30.08],
      [75.78, 29.75],
      [74.88, 29.52],
      [73.92, 29.22],
      [72.92, 28.88],
      [71.88, 28.32],
      [70.92, 27.62],
      [70.18, 26.55],
      [69.62, 25.42],
      [69.18, 24.15],
    ],
  },
  {
    id: 'ganga',
    name: 'Ganga',
    major: true,
    coords: [
      [79.08, 30.92],
      [78.62, 30.35],
      [78.18, 29.92],
      [78.12, 28.92],
      [78.42, 28.12],
      [79.22, 27.45],
      [80.32, 26.48],
      [81.15, 25.92],
      [81.88, 25.42],
      [82.98, 25.32],
      [84.18, 25.68],
      [85.14, 25.62],
      [86.18, 25.38],
      [87.22, 25.25],
      [87.92, 25.02],
      [88.35, 24.42],
      [89.08, 23.95],
      [89.78, 23.75],
      [90.52, 23.18],
      [90.75, 22.45],
    ],
  },
  {
    id: 'hooghly',
    name: 'Bhagirathi–Hooghly',
    coords: [
      [88.08, 24.62],
      [88.28, 24.08],
      [88.35, 23.38],
      [88.36, 22.57],
      [88.12, 21.82],
    ],
  },
  {
    id: 'yamuna',
    name: 'Yamuna',
    major: true,
    coords: [
      [78.45, 31.02],
      [77.82, 30.42],
      [77.32, 29.85],
      [77.22, 28.62],
      [77.67, 27.49],
      [78.02, 27.18],
      [78.98, 26.78],
      [79.82, 26.15],
      [80.85, 25.65],
      [81.88, 25.42],
    ],
  },
  {
    id: 'ghaghara',
    name: 'Sarayu (Ghaghara)',
    coords: [
      [81.05, 30.18],
      [81.48, 28.92],
      [81.32, 27.82],
      [82.22, 26.78],
      [83.48, 26.25],
      [84.62, 25.75],
    ],
  },
  {
    id: 'chambal',
    name: 'Charmanvati (Chambal)',
    coords: [
      [75.68, 22.48],
      [75.55, 23.95],
      [75.85, 25.18],
      [76.82, 25.95],
      [77.92, 26.68],
      [79.05, 26.58],
    ],
  },
  {
    id: 'son',
    name: 'Shona (Son)',
    coords: [
      [81.72, 22.72],
      [81.25, 23.62],
      [81.92, 24.48],
      [83.35, 24.55],
      [84.18, 25.05],
      [84.85, 25.65],
    ],
  },
  {
    id: 'brahmaputra',
    name: 'Lohitya (Brahmaputra)',
    major: true,
    coords: [
      [82.8, 29.75],
      [85.2, 29.25],
      [88.6, 29.18],
      [91.1, 29.32],
      [93.9, 29.22],
      [95.1, 29.52],
      [95.42, 28.32],
      [94.88, 27.35],
      [93.85, 26.78],
      [92.75, 26.62],
      [91.75, 26.18],
      [90.52, 26.15],
      [89.82, 25.82],
      [89.72, 24.72],
      [89.78, 23.75],
    ],
  },
  {
    id: 'narmada',
    name: 'Narmada',
    major: true,
    coords: [
      [81.76, 22.67],
      [80.82, 22.95],
      [79.92, 23.12],
      [78.95, 22.92],
      [77.72, 22.75],
      [76.42, 22.25],
      [75.42, 22.15],
      [74.22, 21.88],
      [72.98, 21.68],
    ],
  },
  {
    id: 'tapi',
    name: 'Tapi',
    coords: [
      [78.28, 21.75],
      [77.22, 21.48],
      [76.22, 21.28],
      [74.92, 21.22],
      [73.58, 21.18],
      [72.72, 21.12],
    ],
  },
  {
    id: 'mahanadi',
    name: 'Mahanadi',
    coords: [
      [81.95, 20.38],
      [81.65, 21.18],
      [82.58, 21.75],
      [83.62, 21.52],
      [84.42, 20.85],
      [85.22, 20.48],
      [86.18, 20.45],
      [86.72, 20.3],
    ],
  },
  {
    id: 'godavari',
    name: 'Godavari',
    major: true,
    coords: [
      [73.55, 19.93],
      [74.75, 19.55],
      [76.02, 19.18],
      [77.32, 19.15],
      [78.42, 18.92],
      [79.68, 18.88],
      [80.22, 18.58],
      [80.92, 17.65],
      [81.75, 17.02],
      [82.22, 16.72],
    ],
  },
  {
    id: 'krishna',
    name: 'Krishna',
    major: true,
    coords: [
      [73.65, 17.92],
      [74.45, 16.95],
      [75.42, 16.45],
      [76.62, 16.25],
      [77.52, 16.18],
      [78.75, 16.02],
      [79.75, 16.52],
      [80.62, 16.48],
      [80.98, 15.82],
    ],
  },
  {
    id: 'tungabhadra',
    name: 'Tungabhadra',
    coords: [
      [75.55, 13.85],
      [75.88, 14.55],
      [76.48, 15.32],
      [77.32, 15.82],
      [78.22, 16.02],
    ],
  },
  {
    id: 'kaveri',
    name: 'Kaveri',
    major: true,
    coords: [
      [75.52, 12.38],
      [76.45, 12.42],
      [77.32, 12.22],
      [77.78, 11.45],
      [78.42, 10.98],
      [79.12, 10.82],
      [79.82, 11.15],
    ],
  },
];

export const ANCIENT_UTTARAPATHA_ROUTE: [number, number][] = [
  [69.18, 34.52],
  [71.15, 34.09],
  [71.55, 34.01],
  [72.83, 33.74],
  [74.34, 31.55],
  [76.78, 30.38],
  [77.21, 28.61],
  [77.67, 27.49],
  [79.92, 27.05],
  [80.94, 26.85],
  [81.85, 25.43],
  [83.01, 25.31],
  [85.14, 25.61],
  [87.92, 22.3],
];

export const MOUNTAIN_PASSES: MountainPass[] = [
  { name: 'Khyber Pass', coords: [71.15, 34.09], align: 'end' },
  { name: 'Bolan Pass', coords: [67.3, 29.88], align: 'end' },
  { name: 'Karakoram Pass', coords: [77.82, 35.51], align: 'start' },
];

export const MAP_LABELS: MapLabelItem[] = [
  { label: 'ARABIAN SEA', coords: [64.4, 15.2], style: 'sea' },
  { label: 'BAY OF BENGAL', coords: [88.6, 14.2], style: 'sea' },
  { label: 'INDIAN OCEAN', coords: [77.8, 5.2], style: 'sea' },
  { label: 'HIMAVAT · HIMALAYAS', coords: [84.2, 29.3], style: 'mountain' },
  { label: 'KARAKORAM', coords: [75.8, 36.2], style: 'mountain' },
  { label: 'HINDU KUSH', coords: [67.8, 35.8], style: 'mountain' },
  { label: 'VINDHYA', coords: [78.4, 23.3], style: 'mountain' },
  { label: 'SAHYADRI', coords: [74.9, 15.3], style: 'mountain' },
  { label: 'GANDHARA', coords: [66.6, 33.1], style: 'ancient' },
  { label: 'KASHMIRA', coords: [75.9, 34.8], style: 'ancient' },
  { label: 'SAPTA-SINDHU', coords: [73.4, 30.8], style: 'ancient' },
  { label: 'SINDHU-SAUVIRA', coords: [67.9, 26.2], style: 'ancient' },
  { label: 'MARUSTHALI', coords: [71.5, 26.6], style: 'ancient' },
  { label: 'ARYAVARTA', coords: [80.2, 27.6], style: 'ancient' },
  { label: 'SAURASHTRA', coords: [70.7, 22.1], style: 'ancient' },
  { label: 'AVANTI / MALWA', coords: [75.7, 23.4], style: 'ancient' },
  { label: 'MAGADHA', coords: [85.2, 24.4], style: 'ancient' },
  { label: 'VANGA / GAUDA', coords: [89.8, 24.4], style: 'ancient' },
  { label: 'KAMARUPA', coords: [93.4, 26.7], style: 'ancient' },
  { label: 'KALINGA', coords: [84.4, 20.1], style: 'ancient' },
  { label: 'DAKSHINAPATHA', coords: [77.6, 18.8], style: 'ancient' },
  { label: 'KARNATA', coords: [76.2, 13.7], style: 'ancient' },
  { label: 'TAMILAKAM', coords: [78.7, 10.6], style: 'ancient' },
  { label: 'SIMHALADVIPA', coords: [80.7, 7.6], style: 'ancient' },
];

/**
 * Helper to compute distance from point (px, py) to segment (ax, ay)-(bx, by)
 */
function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distToPolyline(lon: number, lat: number, pts: [number, number][]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(lon, lat, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

const HIMALAYA_SPINE: [number, number][] = [
  [73.2, 35.6],
  [74.6, 35.1],
  [76.2, 34.1],
  [77.8, 32.8],
  [79.2, 31.3],
  [81.1, 30.1],
  [83.6, 28.9],
  [86.9, 27.98],
  [88.6, 27.7],
  [91.4, 27.85],
  [94.2, 28.5],
  [96.8, 29.1],
];

const KARAKORAM_SPINE: [number, number][] = [
  [71.8, 36.8],
  [73.5, 36.7],
  [75.4, 36.3],
  [76.6, 35.9],
  [78.2, 35.2],
  [79.9, 34.2],
];

const HINDUKUSH_SPINE: [number, number][] = [
  [65.6, 34.4],
  [67.8, 35.0],
  [69.7, 35.6],
  [71.5, 36.3],
  [72.8, 36.8],
];

const SULAIMAN_SPINE: [number, number][] = [
  [69.8, 32.6],
  [69.4, 30.9],
  [67.9, 29.7],
  [66.8, 28.2],
  [66.5, 26.2],
];

const WESTERN_GHATS_SPINE: [number, number][] = [
  [73.65, 20.6],
  [73.6, 18.2],
  [74.15, 15.6],
  [75.05, 13.4],
  [76.45, 11.4],
  [77.15, 10.1],
  [77.45, 8.7],
];

const EASTERN_GHATS_SPINE: [number, number][] = [
  [85.2, 20.4],
  [83.6, 18.8],
  [81.9, 17.6],
  [79.6, 15.2],
  [78.9, 13.2],
  [78.3, 11.8],
];

const ARAVALLI_SPINE: [number, number][] = [
  [72.7, 24.4],
  [73.8, 25.3],
  [74.9, 26.3],
  [76.1, 27.4],
  [77.1, 28.4],
];

const VINDHYA_SPINE: [number, number][] = [
  [74.2, 22.5],
  [76.3, 22.9],
  [78.7, 23.4],
  [80.8, 24.1],
  [83.1, 24.6],
];

const INDO_BURMA_SPINE: [number, number][] = [
  [96.6, 27.2],
  [95.2, 25.8],
  [94.4, 24.1],
  [93.6, 22.1],
  [93.8, 19.6],
];

/**
 * Deterministic multi-octave pseudo-noise for realistic ridge texture without jitter.
 */
function terrainNoise(x: number, y: number): number {
  const n1 = Math.sin(x * 1.7 + y * 0.9) * Math.cos(y * 1.6 - x * 0.7);
  const n2 = Math.sin(x * 3.9 - y * 2.8 + 1.3) * Math.cos(x * 2.4 + y * 4.1 - 0.5) * 0.5;
  const n3 = Math.sin(x * 8.3 + y * 6.7 + 2.1) * Math.cos(x * 7.1 - y * 8.9 + 0.7) * 0.25;
  return (n1 + n2 + n3) / 1.75;
}

/**
 * Analytical topographic elevation model (meters above sea level) calibrated
 * to South Asia's major tectonic and physiographic provinces.
 */
export function sampleElevationMeters(lon: number, lat: number): number {
  const noise = terrainNoise(lon, lat);
  let elev = 110 + noise * 35;

  // Himalayan Arc (dramatic barrier rising rapidly north of 27-32°N)
  const dHim = distToPolyline(lon, lat, HIMALAYA_SPINE);
  if (dHim < 3.6) {
    const ridge = Math.exp(-(dHim * dHim) / 1.15);
    const peaks = 0.78 + 0.22 * Math.abs(Math.sin(lon * 2.4 + lat * 1.9));
    elev = Math.max(elev, 5200 * ridge * peaks + 550 * noise * ridge);
  }

  // Tibetan Plateau north of the Himalayan arc
  if (lon > 78.2 && lon < 97.5) {
    const himLatApprox =
      lon < 86
        ? 34.5 - (lon - 75.5) * 0.62
        : 28.0 + (lon - 86) * 0.12;
    const northDist = lat - himLatApprox;
    if (northDist > -0.6) {
      const plateau = Math.min(1, Math.max(0, (northDist + 0.6) / 1.8));
      const smooth = plateau * plateau * (3 - 2 * plateau);
      elev = Math.max(elev, 4150 * smooth + noise * 320 * smooth);
    }
  }

  // Karakoram & Pamir Knot
  const dKar = distToPolyline(lon, lat, KARAKORAM_SPINE);
  if (dKar < 3.8) {
    const ridge = Math.exp(-(dKar * dKar) / 1.8);
    elev = Math.max(elev, 5600 * ridge + 480 * noise * ridge);
  }

  // Hindu Kush
  const dHK = distToPolyline(lon, lat, HINDUKUSH_SPINE);
  if (dHK < 3.2) {
    const ridge = Math.exp(-(dHK * dHK) / 1.35);
    elev = Math.max(elev, 4400 * ridge + 420 * noise * ridge);
  }

  // Iranian/Afghan highlands (west of Sulaiman)
  if (lon < 67.5 && lat > 26.5 && lat < 36.2) {
    const afg = Math.min(1, (67.5 - lon) / 3.5) * Math.min(1, (lat - 26.5) / 2.2);
    elev = Math.max(elev, 1550 * afg + noise * 320);
  }

  // Sulaiman & Kirthar ranges
  const dSul = distToPolyline(lon, lat, SULAIMAN_SPINE);
  if (dSul < 1.9) {
    const ridge = Math.exp(-(dSul * dSul) / 0.65);
    elev = Math.max(elev, 2250 * ridge + 260 * noise * ridge);
  }

  // Deccan Plateau interior tableland
  if (lat > 11.2 && lat < 22.8 && lon > 73.6 && lon < 81.8) {
    const dx = (lon - 77.1) / 3.6;
    const dy = (lat - 17.5) / 5.2;
    const r2 = dx * dx + dy * dy;
    if (r2 < 1.2) {
      const dec = Math.max(0, 1 - r2 * 0.72);
      elev = Math.max(elev, 640 * dec + 130 * noise);
    }
  }

  // Western Ghats (Sahyadri sharp scarp)
  const dWG = distToPolyline(lon, lat, WESTERN_GHATS_SPINE);
  if (dWG < 1.15) {
    const scarp = Math.exp(-(dWG * dWG) / 0.24);
    const nilgiriBoost = lat < 11.9 && lat > 9.4 ? 1.45 : 1.0;
    elev = Math.max(elev, 1480 * scarp * nilgiriBoost + 220 * noise * scarp);
  }

  // Eastern Ghats
  const dEG = distToPolyline(lon, lat, EASTERN_GHATS_SPINE);
  if (dEG < 1.1) {
    const ridge = Math.exp(-(dEG * dEG) / 0.35);
    elev = Math.max(elev, 980 * ridge + 170 * noise * ridge);
  }

  // Aravalli Range
  const dAr = distToPolyline(lon, lat, ARAVALLI_SPINE);
  if (dAr < 1.1) {
    const ridge = Math.exp(-(dAr * dAr) / 0.25);
    elev = Math.max(elev, 880 * ridge + 130 * noise * ridge);
  }

  // Vindhya & Satpura central scarps
  const dVin = distToPolyline(lon, lat, VINDHYA_SPINE);
  if (dVin < 1.2) {
    const ridge = Math.exp(-(dVin * dVin) / 0.32);
    elev = Math.max(elev, 960 * ridge + 160 * noise * ridge);
  }

  // Meghalaya / Shillong Plateau
  const dShillong = Math.hypot((lon - 91.5) * 0.85, lat - 25.5);
  if (dShillong < 1.8) {
    elev = Math.max(elev, 1550 * Math.exp(-(dShillong * dShillong) / 0.9) + noise * 150);
  }

  // Indo-Burma / Arakan Yoma hills
  const dIB = distToPolyline(lon, lat, INDO_BURMA_SPINE);
  if (dIB < 1.8) {
    const ridge = Math.exp(-(dIB * dIB) / 0.55);
    elev = Math.max(elev, 2100 * ridge + 260 * noise * ridge);
  }

  // Sri Lanka Central Highlands
  const dSL = Math.hypot((lon - 80.72) * 1.15, lat - 7.1);
  if (dSL < 0.95) {
    elev = Math.max(elev, 1950 * Math.exp(-(dSL * dSL) / 0.24) + noise * 120);
  }

  // Flatten Indo-Gangetic & Lower Indus Alluvial Plains slightly for crisp contrast
  if (lat > 24.4 && lat < 30.8 && lon > 74.2 && lon < 89.2) {
    const dPlainHim = distToPolyline(lon, lat, HIMALAYA_SPINE);
    if (dPlainHim > 1.7) {
      elev = Math.min(elev, 260 + Math.abs(noise) * 45);
    }
  }

  return Math.max(20, elev);
}

/**
 * Hypsometric archival tint mapping matching an editorial museum atlas:
 * warm cream alluvial plains -> sage/olive uplands -> sandstone Deccan ->
 * cool taupe/umber foothills -> slate/parchment snow-dusted Himalayan peaks.
 */
function elevationToArchivalRGB(
  elevMeters: number,
  isBharatSphere: boolean,
  lon: number,
  lat: number
): [number, number, number] {
  // Subtle arid warmth across Thar / Marusthali and Balochistan
  const tharWeight =
    Math.exp(-(((lon - 71.2) / 3.4) ** 2 + ((lat - 26.8) / 2.6) ** 2)) *
    (elevMeters < 600 ? 0.65 : 0.15);

  // Stop-based archival parchment hypsometric ramp
  const stops: [number, number, number, number][] = [
    [0, 232, 229, 213],    // Coastal & deltaic alluvial lowlands (soft sage-cream)
    [220, 241, 235, 221],  // Indo-Gangetic & Indus plains (warm ivory)
    [650, 228, 216, 194],  // Deccan & low plateaus (parchment sand)
    [1350, 210, 194, 168], // Ghats / Vindhya / Aravalli (muted ochre-taupe)
    [2400, 189, 171, 146], // Lower Himalayan / Afghan ranges (warm stone)
    [3800, 168, 155, 139], // High mountain ridges (weathered umber-slate)
    [5000, 206, 202, 196], // Alpine sub-nival crest
    [6500, 243, 241, 238], // High Himalayan / Karakoram snows
  ];

  let r = stops[stops.length - 1][1];
  let g = stops[stops.length - 1][2];
  let b = stops[stops.length - 1][3];

  for (let i = 0; i < stops.length - 1; i++) {
    const [e0, r0, g0, b0] = stops[i];
    const [e1, r1, g1, b1] = stops[i + 1];
    if (elevMeters <= e1) {
      const t = Math.max(0, Math.min(1, (elevMeters - e0) / (e1 - e0)));
      r = r0 + (r1 - r0) * t;
      g = g0 + (g1 - g0) * t;
      b = b0 + (b1 - b0) * t;
      break;
    }
  }

  // Blend subtle desert sand warmth in Thar / Marusthali
  if (tharWeight > 0.01) {
    r = r * (1 - tharWeight * 0.45) + 236 * (tharWeight * 0.45);
    g = g * (1 - tharWeight * 0.45) + 214 * (tharWeight * 0.45);
    b = b * (1 - tharWeight * 0.45) + 174 * (tharWeight * 0.45);
  }

  // Slightly mute exterior neighboring territories (Iran, Tibet, SE Asia)
  if (!isBharatSphere) {
    r = r * 0.72 + 214 * 0.28;
    g = g * 0.72 + 208 * 0.28;
    b = b * 0.72 + 196 * 0.28;
  }

  return [r, g, b];
}

export interface BakedReliefAssets {
  albedoCanvas: HTMLCanvasElement;
  albedoDataUrl: string;
  heightGrid: Float32Array;
  landMask: Uint8Array;
  gridWidth: number;
  gridHeight: number;
}

const cachedReliefByKey = new Map<string, BakedReliefAssets>();

/**
 * Generates a real-geography rasterized shaded-relief + ocean-bathymetry map
 * aligned 1:1 with `createSouthAsiaProjection(width, height)` using the bundled
 * Natural Earth 1:50m coastlines & Survey of India landmass masks.
 */
export function generateSouthAsiaRelief(
  width = 980,
  height = 700,
  options?: { includeRiversInAlbedo?: boolean; includeGraticuleInAlbedo?: boolean }
): BakedReliefAssets {
  const key = `${width}x${height}:${options?.includeRiversInAlbedo ? 1 : 0}:${options?.includeGraticuleInAlbedo ? 1 : 0}`;
  const existing = cachedReliefByKey.get(key);
  if (existing) return existing;

  const projection = createSouthAsiaProjection(width, height);
  const pathGen = geoPath().projection(projection);

  // Step 1: Rasterize land mask (all Eurasia/continents) and core Bharat sphere mask
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true })!;
  mCtx.fillStyle = '#000000';
  mCtx.fillRect(0, 0, width, height);

  const pathCtx = geoPath().projection(projection).context(mCtx);

  // Red channel = continuous landmass (all Natural Earth 50m land)
  mCtx.fillStyle = 'rgb(255, 0, 0)';
  mCtx.beginPath();
  pathCtx(southAsiaRaw.land_continuous as unknown as GeoPermissibleObjects);
  mCtx.fill();

  // Also ensure India SoI polygon is solid in Red + Green
  const indiaSoi = southAsiaRaw.features.find((f) => f.properties.id === 'india_soi');
  const bharatFeatures = southAsiaRaw.features.filter(
    (f) => f.properties.kind === 'bharat_sphere' || f.properties.kind === 'india_soi'
  );

  // Green channel = Bharat sphere (India SoI + Pakistan + Afg + Nepal + Bhutan + Bangladesh + Sri Lanka)
  mCtx.globalCompositeOperation = 'lighter';
  mCtx.fillStyle = 'rgb(0, 255, 0)';
  for (const feat of bharatFeatures) {
    mCtx.beginPath();
    pathCtx(feat as unknown as GeoPermissibleObjects);
    mCtx.fill();
  }
  mCtx.globalCompositeOperation = 'source-over';
  if (indiaSoi) {
    mCtx.fillStyle = 'rgb(255, 255, 0)';
    mCtx.beginPath();
    pathCtx(indiaSoi as unknown as GeoPermissibleObjects);
    mCtx.fill();
  }

  const maskData = mCtx.getImageData(0, 0, width, height).data;

  // Step 2: Sample elevation grid & compute ocean shelf proximity via separable blur proxy
  const total = width * height;
  const heightGrid = new Float32Array(total);
  const landMask = new Uint8Array(total);
  const bharatMask = new Uint8Array(total);
  const shelfFloat = new Float32Array(total);

  // Sample elevation on a 2x downsampled lattice and bilinearly interpolate for speed + smoothness
  const step = 2;
  const lw = Math.ceil(width / step) + 1;
  const lh = Math.ceil(height / step) + 1;
  const coarseElev = new Float32Array(lw * lh);
  for (let ly = 0; ly < lh; ly++) {
    const py = Math.min(height - 1, ly * step);
    for (let lx = 0; lx < lw; lx++) {
      const px = Math.min(width - 1, lx * step);
      const ll = projection.invert?.([px, py]);
      coarseElev[ly * lw + lx] = ll ? sampleElevationMeters(ll[0], ll[1]) : 100;
    }
  }

  for (let y = 0; y < height; y++) {
    const fy = y / step;
    const ly0 = Math.floor(fy);
    const ly1 = Math.min(lh - 1, ly0 + 1);
    const ty = fy - ly0;
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const isLand = maskData[idx * 4] > 90;
      const isBharat = maskData[idx * 4 + 1] > 90;
      landMask[idx] = isLand ? 1 : 0;
      bharatMask[idx] = isBharat ? 1 : 0;
      shelfFloat[idx] = isLand ? 1 : 0;

      const fx = x / step;
      const lx0 = Math.floor(fx);
      const lx1 = Math.min(lw - 1, lx0 + 1);
      const tx = fx - lx0;

      const e00 = coarseElev[ly0 * lw + lx0];
      const e10 = coarseElev[ly0 * lw + lx1];
      const e01 = coarseElev[ly1 * lw + lx0];
      const e11 = coarseElev[ly1 * lw + lx1];
      const top = e00 + (e10 - e00) * tx;
      const bot = e01 + (e11 - e01) * tx;
      heightGrid[idx] = isLand ? top + (bot - top) * ty : 0;
    }
  }

  // Smooth coastal shelf mask (2-pass fast box blur on ocean shelf for realistic bathymetry)
  const shelfTmp = new Float32Array(total);
  const blurRadius = 18;
  for (let y = 0; y < height; y++) {
    let sum = 0;
    const row = y * width;
    for (let x = -blurRadius; x <= blurRadius; x++) {
      sum += shelfFloat[row + Math.max(0, Math.min(width - 1, x))];
    }
    const denom = blurRadius * 2 + 1;
    for (let x = 0; x < width; x++) {
      shelfTmp[row + x] = sum / denom;
      const addIdx = Math.min(width - 1, x + blurRadius + 1);
      const remIdx = Math.max(0, x - blurRadius);
      sum += shelfFloat[row + addIdx] - shelfFloat[row + remIdx];
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = -blurRadius; y <= blurRadius; y++) {
      sum += shelfTmp[Math.max(0, Math.min(height - 1, y)) * width + x];
    }
    const denom = blurRadius * 2 + 1;
    for (let y = 0; y < height; y++) {
      shelfFloat[y * width + x] = sum / denom;
      const addY = Math.min(height - 1, y + blurRadius + 1);
      const remY = Math.max(0, y - blurRadius);
      sum += shelfTmp[addY * width + x] - shelfTmp[remY * width + x];
    }
  }

  // Step 3: Shade albedo pixels with NW 315° directional hillshade + bathymetric oceans
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const oCtx = outCanvas.getContext('2d')!;
  const imgData = oCtx.createImageData(width, height);
  const out = imgData.data;

  // Sun vector from NW (azimuth 315°, altitude 42°)
  const sunX = -0.53;
  const sunY = -0.53;
  const sunZ = 0.66;
  const zScale = 0.0036;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const o = idx * 4;

      if (!landMask[idx]) {
        // Bathymetric ocean wash: deeper slate-blue offshore, pale turquoise-blue continental shelf
        const shelf = Math.pow(Math.min(1, shelfFloat[idx] * 1.45), 0.72);
        const latFactor = y / height;
        // Subtle contour bands at continental shelf thresholds
        const bandBoost =
          (shelf > 0.2 && shelf < 0.225) || (shelf > 0.48 && shelf < 0.505) ? 6 : 0;
        const r = 191 + (223 - 191) * shelf - latFactor * 10 + bandBoost;
        const g = 207 + (234 - 207) * shelf - latFactor * 9 + bandBoost;
        const b = 223 + (242 - 223) * shelf - latFactor * 6 + bandBoost;
        out[o] = Math.max(0, Math.min(255, r));
        out[o + 1] = Math.max(0, Math.min(255, g));
        out[o + 2] = Math.max(0, Math.min(255, b));
        out[o + 3] = 255;
        continue;
      }

      const ll = projection.invert?.([x, y]) ?? [78, 22];
      const elev = heightGrid[idx];
      const [br, bg, bb] = elevationToArchivalRGB(elev, bharatMask[idx] === 1, ll[0], ll[1]);

      // Compute Sobel-like gradient for crisp relief hillshading
      const xL = Math.max(0, x - 1);
      const xR = Math.min(width - 1, x + 1);
      const yU = Math.max(0, y - 1);
      const yD = Math.min(height - 1, y + 1);

      const hL = heightGrid[y * width + xL];
      const hR = heightGrid[y * width + xR];
      const hU = heightGrid[yU * width + x];
      const hD = heightGrid[yD * width + x];

      const gx = (hR - hL) * zScale;
      const gy = (hD - hU) * zScale;
      const invLen = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      const nx = -gx * invLen;
      const ny = -gy * invLen;
      const nz = invLen;

      const dot = nx * sunX + ny * sunY + nz * sunZ;
      // Gentle museum-atlas hillshade modulation (never harsh or muddy)
      const shade = 0.78 + Math.max(0, Math.min(1, dot)) * 0.34;
      // Subtle warm coastline edge glow
      const coastalEdge = Math.max(0, 1 - shelfFloat[idx] * 1.15);
      const coastBoost = coastalEdge * 8;

      out[o] = Math.max(0, Math.min(255, br * shade + coastBoost));
      out[o + 1] = Math.max(0, Math.min(255, bg * shade + coastBoost * 0.85));
      out[o + 2] = Math.max(0, Math.min(255, bb * shade + coastBoost * 0.65));
      out[o + 3] = 255;
    }
  }

  oCtx.putImageData(imgData, 0, 0);

  // Optional baked subtle rivers & borders for 3D texture crispness
  if (options?.includeRiversInAlbedo) {
    oCtx.save();
    oCtx.lineCap = 'round';
    oCtx.lineJoin = 'round';
    for (const river of AUTHENTIC_RIVERS) {
      if (river.ancient) {
        oCtx.setLineDash([4, 4]);
        oCtx.strokeStyle = 'rgba(85, 118, 148, 0.55)';
        oCtx.lineWidth = 1.4;
      } else {
        oCtx.setLineDash([]);
        oCtx.strokeStyle = river.major ? 'rgba(78, 118, 158, 0.82)' : 'rgba(105, 140, 174, 0.62)';
        oCtx.lineWidth = river.major ? 2.1 : 1.25;
      }
      oCtx.beginPath();
      let started = false;
      for (const c of river.coords) {
        const pt = projection(c);
        if (!pt) continue;
        if (!started) {
          oCtx.moveTo(pt[0], pt[1]);
          started = true;
        } else {
          oCtx.lineTo(pt[0], pt[1]);
        }
      }
      oCtx.stroke();
    }
    oCtx.restore();

    // Crisp coastline & official Survey of India outline painted on 3D albedo
    const drawGeo = geoPath().projection(projection).context(oCtx);
    oCtx.save();
    oCtx.strokeStyle = 'rgba(78, 92, 108, 0.42)';
    oCtx.lineWidth = 1.1;
    oCtx.beginPath();
    drawGeo(southAsiaRaw.land_continuous as unknown as GeoPermissibleObjects);
    oCtx.stroke();

    // Neighbor context borders (subtle hairline)
    oCtx.strokeStyle = 'rgba(92, 82, 70, 0.28)';
    oCtx.lineWidth = 0.8;
    for (const f of southAsiaRaw.features) {
      if (f.properties.id === 'india_soi' || f.properties.kind === 'context') continue;
      oCtx.beginPath();
      drawGeo(f as unknown as GeoPermissibleObjects);
      oCtx.stroke();
    }

    // Official Survey of India crisp border
    if (indiaSoi) {
      oCtx.strokeStyle = 'rgba(42, 36, 30, 0.78)';
      oCtx.lineWidth = 1.65;
      oCtx.beginPath();
      drawGeo(indiaSoi as unknown as GeoPermissibleObjects);
      oCtx.stroke();
    }
    oCtx.restore();
  }

  // Subtle graticule for 3D map reference
  if (options?.includeGraticuleInAlbedo) {
    oCtx.save();
    oCtx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
    oCtx.lineWidth = 0.75;
    oCtx.setLineDash([3, 5]);
    for (let lon = 60; lon <= 100; lon += 5) {
      oCtx.beginPath();
      for (let lat = 4; lat <= 40; lat += 1) {
        const pt = projection([lon, lat]);
        if (!pt) continue;
        if (lat === 4) oCtx.moveTo(pt[0], pt[1]);
        else oCtx.lineTo(pt[0], pt[1]);
      }
      oCtx.stroke();
    }
    for (let lat = 5; lat <= 40; lat += 5) {
      oCtx.beginPath();
      for (let lon = 56; lon <= 102; lon += 1) {
        const pt = projection([lon, lat]);
        if (!pt) continue;
        if (lon === 56) oCtx.moveTo(pt[0], pt[1]);
        else oCtx.lineTo(pt[0], pt[1]);
      }
      oCtx.stroke();
    }
    oCtx.restore();
  }

  // Keep `pathGen` referenced only for any caller convenience
  void pathGen;

  const assets: BakedReliefAssets = {
    albedoCanvas: outCanvas,
    albedoDataUrl: outCanvas.toDataURL('image/png'),
    heightGrid,
    landMask,
    gridWidth: width,
    gridHeight: height,
  };
  cachedReliefByKey.set(key, assets);
  return assets;
}

/**
 * Converts a sequence of geographic [lon, lat] points into a smooth SVG Catmull-Rom
 * cubic Bezier spline so rivers and historical corridors meander naturally.
 */
export function buildSmoothSplinePath(pts: [number, number][], closed = false): string {
  if (pts.length < 2) return '';
  if (pts.length === 2) {
    return `M ${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} L ${pts[1][0].toFixed(1)},${pts[1][1].toFixed(1)}`;
  }

  const tension = 0.22;
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M ${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  const count = closed ? pts.length : pts.length - 1;
  for (let i = 1; i <= count; i++) {
    const p0 = p[i - 1];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2];
    const cp1x = p1[0] + (p2[0] - p0[0]) * tension;
    const cp1y = p1[1] + (p2[1] - p0[1]) * tension;
    const cp2x = p2[0] - (p3[0] - p1[0]) * tension;
    const cp2y = p2[1] - (p3[1] - p1[1]) * tension;
    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  if (closed) d += ' Z';
  return d;
}

export { southAsiaRaw };

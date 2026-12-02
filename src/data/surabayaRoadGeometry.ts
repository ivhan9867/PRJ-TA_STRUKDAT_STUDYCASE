/**
 * Real Surabaya Street-Following Coordinates, Kali Mas River,
 * and Deterministic 3D Architectural City Block Generator
 * Ensures Reference-1 & Reference-2 white 3D smart-city visuals render
 * instantly at 60 FPS with zero external tile failures.
 */

export type LngLat = [number, number];

export interface RoadSegmentDef {
  id: string;
  from: string;
  to: string;
  roadName: string;
  distanceKm: number;
  defaultTraffic: number;
  coordinates: LngLat[];
}

export const SURABAYA_CENTER: LngLat = [112.755, -7.287];

export const SURABAYA_ROAD_SEGMENTS: RoadSegmentDef[] = [
  {
    id: "pmi-soetomo",
    from: "pmi",
    to: "soetomo",
    roadName: "Jl. Embong Ploso → Jl. Prof. Dr. Moestopo",
    distanceKm: 2.6,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7441, -7.2651],
      [112.7468, -7.2654],
      [112.7502, -7.2666],
      [112.7536, -7.2669],
      [112.7554, -7.2683],
      [112.7581, -7.2683],
    ],
  },
  {
    id: "pmi-husada",
    from: "pmi",
    to: "husada",
    roadName: "Jl. Pemuda → Jl. Mayjen Prof. Dr. Moestopo",
    distanceKm: 3.1,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7441, -7.2651],
      [112.7462, -7.2625],
      [112.7508, -7.2622],
      [112.7544, -7.2636],
      [112.7565, -7.2654],
    ],
  },
  {
    id: "pmi-ramelan",
    from: "pmi",
    to: "ramelan",
    roadName: "Jl. Raya Darmo → Jl. Ahmad Yani (Wonokromo)",
    distanceKm: 4.8,
    defaultTraffic: 1.1,
    coordinates: [
      [112.7441, -7.2651],
      [112.7418, -7.2722],
      [112.7401, -7.2818],
      [112.7392, -7.2915],
      [112.7376, -7.3008],
      [112.738, -7.3095],
    ],
  },
  {
    id: "soetomo-husada",
    from: "soetomo",
    to: "husada",
    roadName: "Jl. Dharmawangsa Utara",
    distanceKm: 1.8,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7581, -7.2683],
      [112.7584, -7.2666],
      [112.7565, -7.2654],
    ],
  },
  {
    id: "soetomo-rsua",
    from: "soetomo",
    to: "rsua",
    roadName: "Jl. Dharmawangsa → Jl. Dr. Ir. H. Soekarno (MERR)",
    distanceKm: 4.2,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7581, -7.2683],
      [112.7646, -7.2681],
      [112.7712, -7.2692],
      [112.7782, -7.2685],
      [112.7847, -7.2697],
    ],
  },
  {
    id: "soetomo-premier",
    from: "soetomo",
    to: "premier",
    roadName: "Jl. Kertajaya → Jl. Nginden Semolo",
    distanceKm: 5.4,
    defaultTraffic: 2.2,
    coordinates: [
      [112.7581, -7.2683],
      [112.7586, -7.2778],
      [112.7618, -7.2865],
      [112.7634, -7.2962],
      [112.7652, -7.3045],
    ],
  },
  {
    id: "soetomo-ramelan",
    from: "soetomo",
    to: "ramelan",
    roadName: "Jl. Sulawesi → Jl. Diponegoro → Wonokromo",
    distanceKm: 5.9,
    defaultTraffic: 1.2,
    coordinates: [
      [112.7581, -7.2683],
      [112.7515, -7.2755],
      [112.7478, -7.2872],
      [112.7445, -7.2988],
      [112.738, -7.3095],
    ],
  },
  {
    id: "rsua-premier",
    from: "rsua",
    to: "premier",
    roadName: "Jl. MERR Ir. Soekarno (Timur)",
    distanceKm: 4.5,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7847, -7.2697],
      [112.7832, -7.2812],
      [112.7815, -7.2928],
      [112.7736, -7.3012],
      [112.7652, -7.3045],
    ],
  },
  {
    id: "ramelan-jemursari",
    from: "ramelan",
    to: "jemursari",
    roadName: "Jl. Ahmad Yani → Jl. Raya Jemursari",
    distanceKm: 2.9,
    defaultTraffic: 1.0,
    coordinates: [
      [112.738, -7.3095],
      [112.7358, -7.3168],
      [112.7378, -7.3218],
      [112.7411, -7.3227],
    ],
  },
  {
    id: "jemursari-premier",
    from: "jemursari",
    to: "premier",
    roadName: "Jl. Raya Jemursari → Jl. Prapen → Nginden",
    distanceKm: 4.7,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7411, -7.3227],
      [112.7498, -7.3204],
      [112.7575, -7.3145],
      [112.7628, -7.3092],
      [112.7652, -7.3045],
    ],
  },
];

// Secondary ambient Surabaya street avenues (creates dense smart-city road grid like Ref 1)
export const SURABAYA_AMBIENT_STREETS: LngLat[][] = [
  // Jl. Basuki Rahmat -> Tunjungan -> Pahlawan
  [
    [112.736, -7.248],
    [112.739, -7.258],
    [112.7415, -7.266],
    [112.7418, -7.274],
  ],
  // Jl. Mayjen Sungkono (West Corridor)
  [
    [112.708, -7.291],
    [112.722, -7.292],
    [112.738, -7.293],
    [112.747, -7.291],
  ],
  // Jl. Kenjeran -> Kapas Krampung (North-East)
  [
    [112.745, -7.252],
    [112.761, -7.253],
    [112.778, -7.254],
    [112.796, -7.251],
  ],
  // Jl. Raya Gubeng -> Ngagel -> Jagir
  [
    [112.751, -7.264],
    [112.751, -7.282],
    [112.75, -7.299],
    [112.748, -7.318],
  ],
  // Jl. Raya Rungkut / MERR South
  [
    [112.781, -7.293],
    [112.782, -7.312],
    [112.781, -7.332],
  ],
  // Jl. Raya Diponegoro -> HR Muhammad
  [
    [112.712, -7.277],
    [112.726, -7.279],
    [112.74, -7.282],
    [112.758, -7.281],
    [112.783, -7.281],
  ],
  // Jl. Ahmad Yani South -> Bundaran Waru
  [
    [112.738, -7.3095],
    [112.732, -7.326],
    [112.729, -7.342],
  ],
  // East-West South Ring (Jemursari -> Rungkut)
  [
    [112.718, -7.321],
    [112.741, -7.323],
    [112.765, -7.321],
    [112.789, -7.318],
  ],
  // North-South West Arterial
  [
    [112.724, -7.252],
    [112.725, -7.278],
    [112.726, -7.304],
    [112.726, -7.33],
  ],
];

// Kali Mas & Jagir River Stylized Ribbon
export const SURABAYA_WATERWAYS: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Kali Mas" },
      geometry: {
        type: "LineString",
        coordinates: [
          [112.734, -7.242],
          [112.741, -7.256],
          [112.747, -7.269],
          [112.746, -7.284],
          [112.743, -7.299],
          [112.735, -7.308],
          [112.716, -7.319],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Kali Jagir" },
      geometry: {
        type: "LineString",
        coordinates: [
          [112.743, -7.299],
          [112.759, -7.304],
          [112.778, -7.307],
          [112.801, -7.306],
        ],
      },
    },
  ],
};

// Surabaya Green City Parks (Taman Bungkul, Taman Surya, Kampus Unair/ITS greens)
export const SURABAYA_PARKS: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Taman Bungkul" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.7395, -7.2914, 0.0022, 0.0018)],
      },
    },
    {
      type: "Feature",
      properties: { name: "Taman Surya" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.7475, -7.2595, 0.0024, 0.0017)],
      },
    },
    {
      type: "Feature",
      properties: { name: "Hutan Kota Keputih" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.792, -7.291, 0.0042, 0.0038)],
      },
    },
    {
      type: "Feature",
      properties: { name: "Kebun Binatang Surabaya" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.7368, -7.2962, 0.0028, 0.0024)],
      },
    },
  ],
};

/**
 * Deterministic PRNG so the 3D white architectural Surabaya skyline looks identical
 * across renders without flickering.
 */
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generate ~240 crisp white/silver architectural 3D city blocks across Surabaya
 * (Tunjungan CBD, Gubeng, Dharmawangsa, Mulyorejo, Darmo, Wonokromo, Nginden, Jemursari)
 * producing the clean architectural white 3D skyline from Reference 1 & Reference 2!
 */
export function buildSurabayaArchitecturalCity(
  excludePoints: Array<{ lng: number; lat: number }>
): GeoJSON.FeatureCollection {
  const rand = seededRandom(202603);
  const features: GeoJSON.Feature[] = [];

  const minLng = 112.716;
  const maxLng = 112.796;
  const minLat = -7.334;
  const maxLat = -7.25;

  const stepLng = 0.0044;
  const stepLat = 0.0042;

  for (let lng = minLng; lng <= maxLng; lng += stepLng) {
    for (let lat = minLat; lat <= maxLat; lat += stepLat) {
      const jLng = lng + (rand() - 0.5) * 0.0018;
      const jLat = lat + (rand() - 0.5) * 0.0016;

      // Leave clean space around our highlighted Hospital / PMI footprints
      const tooClose = excludePoints.some(
        (p) => Math.abs(p.lng - jLng) < 0.003 && Math.abs(p.lat - jLat) < 0.0026
      );
      if (tooClose) continue;

      // Skip a few blocks randomly for realistic urban breathing room
      if (rand() < 0.18) continue;

      // Make CBD (Tunjungan / Gubeng / Darmo) taller architectural towers
      const distFromCbd = Math.hypot((jLng - 112.748) * 1.1, jLat + 7.269);
      const isTower = distFromCbd < 0.018 && rand() > 0.45;
      const height = isTower
        ? Math.round(45 + rand() * 85)
        : Math.round(14 + rand() * 34);

      const halfW = 0.0008 + rand() * 0.0011;
      const halfH = 0.0007 + rand() * 0.0009;
      const shade = isTower ? "#FFFFFF" : rand() > 0.5 ? "#F8FAFC" : "#EFF4F9";

      features.push({
        type: "Feature",
        properties: { height, color: shade },
        geometry: {
          type: "Polygon",
          coordinates: [createBuildingFootprint(jLng, jLat, halfW, halfH)],
        },
      });
    }
  }

  return { type: "FeatureCollection", features };
}

export interface PrecomputedPolyline {
  coords: LngLat[];
  cumLengths: number[];
  totalLength: number;
}

const ROAD_SEGMENT_MAP = new Map<string, LngLat[]>();
for (const seg of SURABAYA_ROAD_SEGMENTS) {
  ROAD_SEGMENT_MAP.set(`${seg.from}|${seg.to}`, seg.coordinates);
  ROAD_SEGMENT_MAP.set(`${seg.to}|${seg.from}`, [...seg.coordinates].reverse());
}

export function getRoadCoordsBetween(u: string, v: string): LngLat[] {
  return ROAD_SEGMENT_MAP.get(`${u}|${v}`) ?? [];
}

export function buildPathCoordinates(nodePath: string[]): LngLat[] {
  if (nodePath.length < 2) return [];
  const merged: LngLat[] = [];
  for (let i = 0; i < nodePath.length - 1; i++) {
    const leg = getRoadCoordsBetween(nodePath[i], nodePath[i + 1]);
    if (leg.length === 0) continue;
    if (merged.length === 0) merged.push(...leg);
    else merged.push(...leg.slice(1));
  }
  return merged;
}

export function precomputePolyline(coords: LngLat[]): PrecomputedPolyline {
  const cumLengths: number[] = [0];
  let totalLength = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const dx = coords[i + 1][0] - coords[i][0];
    const dy = coords[i + 1][1] - coords[i][1];
    totalLength += Math.hypot(dx, dy);
    cumLengths.push(totalLength);
  }
  return { coords, cumLengths, totalLength };
}

export function samplePrecomputedPolyline(
  poly: PrecomputedPolyline,
  t: number
): { point: LngLat; bearing: number } {
  const { coords, cumLengths, totalLength } = poly;
  if (coords.length === 0) return { point: SURABAYA_CENTER, bearing: 0 };
  if (coords.length === 1 || t <= 0 || totalLength === 0) {
    return { point: coords[0], bearing: 0 };
  }
  if (t >= 1) return { point: coords[coords.length - 1], bearing: 0 };

  const targetDist = t * totalLength;
  // Binary search over cumulative lengths for O(log k) sampling
  let lo = 0;
  let hi = cumLengths.length - 2;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cumLengths[mid + 1] < targetDist) lo = mid + 1;
    else hi = mid;
  }

  const segStart = cumLengths[lo];
  const segLen = cumLengths[lo + 1] - segStart;
  const localT = segLen > 0 ? (targetDist - segStart) / segLen : 0;
  const [x1, y1] = coords[lo];
  const [x2, y2] = coords[lo + 1];
  return {
    point: [x1 + (x2 - x1) * localT, y1 + (y2 - y1) * localT],
    bearing: (Math.atan2(x2 - x1, y2 - y1) * 180) / Math.PI,
  };
}

export function interpolateAlongPolyline(
  coords: LngLat[],
  t: number
): { point: LngLat; bearing: number } {
  if (coords.length === 0) return { point: SURABAYA_CENTER, bearing: 0 };
  if (coords.length === 1 || t <= 0) return { point: coords[0], bearing: 0 };
  if (t >= 1) return { point: coords[coords.length - 1], bearing: 0 };

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const dx = coords[i + 1][0] - coords[i][0];
    const dy = coords[i + 1][1] - coords[i][1];
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    totalLen += len;
  }

  let targetDist = t * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    if (targetDist <= segLengths[i] || i === segLengths.length - 1) {
      const localT = segLengths[i] > 0 ? targetDist / segLengths[i] : 0;
      const [x1, y1] = coords[i];
      const [x2, y2] = coords[i + 1];
      const point: LngLat = [x1 + (x2 - x1) * localT, y1 + (y2 - y1) * localT];
      const bearing = (Math.atan2(x2 - x1, y2 - y1) * 180) / Math.PI;
      return { point, bearing };
    }
    targetDist -= segLengths[i];
  }
  return { point: coords[coords.length - 1], bearing: 0 };
}

export function createBuildingFootprint(
  lng: number,
  lat: number,
  halfWidth = 0.00165,
  halfHeight = 0.00125
): LngLat[] {
  return [
    [lng - halfWidth, lat - halfHeight],
    [lng + halfWidth, lat - halfHeight],
    [lng + halfWidth, lat + halfHeight],
    [lng - halfWidth, lat + halfHeight],
    [lng - halfWidth, lat - halfHeight],
  ];
}

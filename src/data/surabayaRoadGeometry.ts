/**
 * Regional Corridor Geometry: Surabaya — Mojokerto — Nganjuk — Malang
 * Includes strict regional bounds, inverse spotlight cutout mask,
 * real highway/arterial road polylines, and proportional 3D hospital complexes.
 */

import { HospitalFacility } from "./surabayaSeed";

export type LngLat = [number, number];

export interface RoadSegmentDef {
  id: string;
  from: string;
  to: string;
  roadName: string;
  distanceKm: number;
  defaultTraffic: number;
  isHighway?: boolean;
  coordinates: LngLat[];
}

export const SURABAYA_CENTER: LngLat = [112.755, -7.282];
export const CORRIDOR_CENTER: LngLat = [112.46, -7.54];

/** Strict pan bounds locking the 3D map to Surabaya, Mojokerto, Nganjuk, and Malang */
export const EAST_JAVA_CORRIDOR_BOUNDS: [LngLat, LngLat] = [
  [111.74, -8.12],
  [112.92, -7.14],
];

/** Inner cutout polygon tracing Surabaya, Sidoarjo, Mojokerto, Jombang, Nganjuk, Batu, Malang */
const CORRIDOR_INNER_RING: LngLat[] = [
  [112.58, -7.18], // Gresik / North Surabaya
  [112.84, -7.20], // Kenjeran / Suramadu Coast
  [112.86, -7.38], // East Surabaya / Sidoarjo Coast
  [112.82, -7.62], // Porong / Pandaan East
  [112.79, -7.92], // Singosari / East Malang
  [112.72, -8.07], // South Malang
  [112.50, -8.06], // Kepanjen / Batu South
  [112.34, -7.86], // Pujon / Pare Corridor
  [112.06, -7.75], // Kediri-Nganjuk Corridor
  [111.81, -7.68], // West Nganjuk
  [111.82, -7.48], // North Nganjuk
  [112.14, -7.43], // North Jombang
  [112.38, -7.36], // North Mojokerto / Krian
  [112.58, -7.18], // Close ring
];

/** Inverse spotlight mask: hides all regions outside Surabaya–Mojokerto–Nganjuk–Malang */
export const CORRIDOR_INVERSE_MASK: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Outside Region Mask" },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-180, -85],
            [180, -85],
            [180, 85],
            [-180, 85],
            [-180, -85],
          ],
          [...CORRIDOR_INNER_RING].reverse(),
        ],
      },
    },
  ],
};

/** Luminous corridor boundary line framing Surabaya, Mojokerto, Nganjuk & Malang */
export const CORRIDOR_BORDER_LINE: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Koridor Simulasi Jatim" },
      geometry: {
        type: "LineString",
        coordinates: CORRIDOR_INNER_RING,
      },
    },
  ],
};

export const SURABAYA_ROAD_SEGMENTS: RoadSegmentDef[] = [
  // --- INTRA-SURABAYA ARTERIES ---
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
    roadName: "Jl. Dharmawangsa → Jl. MERR Ir. Soekarno",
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

  // --- INTER-CITY TOLL & REGIONAL CORRIDORS (SURABAYA ↔ MOJOKERTO ↔ NGANJUK ↔ MALANG) ---
  {
    id: "ramelan-mojokerto",
    from: "ramelan",
    to: "mojokerto",
    roadName: "Tol Surabaya–Mojokerto (Sumo · Waru–Krian–Mojokerto)",
    distanceKm: 48.5,
    defaultTraffic: 1.1,
    isHighway: true,
    coordinates: [
      [112.738, -7.3095],
      [112.728, -7.345],
      [112.695, -7.362],
      [112.642, -7.379],
      [112.585, -7.402],
      [112.528, -7.428],
      [112.482, -7.452],
      [112.4418, -7.4726],
    ],
  },
  {
    id: "mojokerto-nganjuk",
    from: "mojokerto",
    to: "nganjuk",
    roadName: "Tol Trans-Jawa (Mojokerto–Jombang–Kertosono–Nganjuk)",
    distanceKm: 64.2,
    defaultTraffic: 1.0,
    isHighway: true,
    coordinates: [
      [112.4418, -7.4726],
      [112.375, -7.495],
      [112.285, -7.526],
      [112.212, -7.548],
      [112.118, -7.575],
      [112.025, -7.594],
      [111.955, -7.601],
      [111.9036, -7.6032],
    ],
  },
  {
    id: "jemursari-malang",
    from: "jemursari",
    to: "malang",
    roadName: "Tol Surabaya–Malang (Waru–Sidoarjo–Pandaan–Singosari)",
    distanceKm: 86.4,
    defaultTraffic: 1.15,
    isHighway: true,
    coordinates: [
      [112.7411, -7.3227],
      [112.732, -7.362],
      [112.712, -7.448],
      [112.705, -7.542],
      [112.698, -7.648],
      [112.694, -7.742],
      [112.676, -7.835],
      [112.658, -7.912],
      [112.6316, -7.9722],
    ],
  },
  {
    id: "mojokerto-malang",
    from: "mojokerto",
    to: "malang",
    roadName: "Koridor Alternatif Mojokerto–Pacet–Batu–Malang",
    distanceKm: 69.5,
    defaultTraffic: 1.35,
    isHighway: true,
    coordinates: [
      [112.4418, -7.4726],
      [112.482, -7.545],
      [112.536, -7.638],
      [112.532, -7.748],
      [112.525, -7.868],
      [112.582, -7.926],
      [112.6316, -7.9722],
    ],
  },
  {
    id: "nganjuk-malang",
    from: "nganjuk",
    to: "malang",
    roadName: "Jalur Nganjuk–Kertosono–Pare–Pujon–Malang",
    distanceKm: 108.0,
    defaultTraffic: 1.25,
    isHighway: true,
    coordinates: [
      [111.9036, -7.6032],
      [112.012, -7.648],
      [112.115, -7.728],
      [112.238, -7.772],
      [112.375, -7.835],
      [112.515, -7.892],
      [112.6316, -7.9722],
    ],
  },
];

// Secondary ambient Surabaya street avenues (fallback mode)
export const SURABAYA_AMBIENT_STREETS: LngLat[][] = [
  [
    [112.736, -7.248],
    [112.739, -7.258],
    [112.7415, -7.266],
    [112.7418, -7.274],
  ],
  [
    [112.708, -7.291],
    [112.722, -7.292],
    [112.738, -7.293],
    [112.747, -7.291],
  ],
  [
    [112.745, -7.252],
    [112.761, -7.253],
    [112.778, -7.254],
    [112.796, -7.251],
  ],
  [
    [112.751, -7.264],
    [112.751, -7.282],
    [112.75, -7.299],
    [112.748, -7.318],
  ],
  [
    [112.781, -7.293],
    [112.782, -7.312],
    [112.781, -7.332],
  ],
  [
    [112.712, -7.277],
    [112.726, -7.279],
    [112.74, -7.282],
    [112.758, -7.281],
    [112.783, -7.281],
  ],
];

// Kali Mas, Kali Jagir & Sungai Brantas (Mojokerto–Surabaya)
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
      properties: { name: "Kali Brantas" },
      geometry: {
        type: "LineString",
        coordinates: [
          [112.01, -7.62],
          [112.22, -7.54],
          [112.44, -7.46],
          [112.58, -7.44],
          [112.72, -7.39],
        ],
      },
    },
  ],
};

// Green parks & East Java highlands (Taman Bungkul, Taman Surya, Arjuno-Welirang / Batu highlands)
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
      properties: { name: "Pegunungan Arjuno–Welirang (Mojokerto–Batu)" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.55, -7.74, 0.055, 0.048)],
      },
    },
    {
      type: "Feature",
      properties: { name: "Hutan Kota Malang" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.615, -7.955, 0.014, 0.012)],
      },
    },
  ],
};

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Fallback Architectural City Clusters across Surabaya, Mojokerto, Nganjuk & Malang.
 */
export function buildSurabayaArchitecturalCity(
  excludePoints: Array<{ lng: number; lat: number }>,
  palette: { low: string; mid: string; tower: string } = {
    low: "#EFF4F9",
    mid: "#F8FAFC",
    tower: "#FFFFFF",
  }
): GeoJSON.FeatureCollection {
  const rand = seededRandom(202603);
  const features: GeoJSON.Feature[] = [];

  const cityClusters = [
    { minLng: 112.718, maxLng: 112.792, minLat: -7.33, maxLat: -7.252, step: 0.0046, cbd: [112.748, -7.269] },
    { minLng: 112.42, maxLng: 112.465, minLat: -7.492, maxLat: -7.454, step: 0.0052, cbd: [112.4418, -7.4726] },
    { minLng: 111.882, maxLng: 111.925, minLat: -7.622, maxLat: -7.584, step: 0.0055, cbd: [111.9036, -7.6032] },
    { minLng: 112.605, maxLng: 112.658, minLat: -7.995, maxLat: -7.948, step: 0.0052, cbd: [112.6316, -7.9722] },
  ];

  for (const cluster of cityClusters) {
    for (let lng = cluster.minLng; lng <= cluster.maxLng; lng += cluster.step) {
      for (let lat = cluster.minLat; lat <= cluster.maxLat; lat += cluster.step) {
        const jLng = lng + (rand() - 0.5) * 0.0018;
        const jLat = lat + (rand() - 0.5) * 0.0016;

        const tooClose = excludePoints.some(
          (p) => Math.abs(p.lng - jLng) < 0.0024 && Math.abs(p.lat - jLat) < 0.0022
        );
        if (tooClose || rand() < 0.24) continue;

        const distFromCbd = Math.hypot((jLng - cluster.cbd[0]) * 1.1, jLat - cluster.cbd[1]);
        const isTower = distFromCbd < 0.015 && rand() > 0.5;
        const height = isTower ? Math.round(40 + rand() * 68) : Math.round(12 + rand() * 26);

        const halfW = 0.0007 + rand() * 0.0009;
        const halfH = 0.0006 + rand() * 0.0008;
        const color = isTower ? palette.tower : rand() > 0.5 ? palette.mid : palette.low;

        features.push({
          type: "Feature",
          properties: { height, color },
          geometry: {
            type: "Polygon",
            coordinates: [createBuildingFootprint(jLng, jLat, halfW, halfH)],
          },
        });
      }
    }
  }

  return { type: "FeatureCollection", features };
}

/**
 * Proportional Multi-Wing 3D Hospital & PMI Complexes
 * Renders a realistic courtyard plinth + main tower + medical accent wing scaled to map blocks.
 */
export function buildFacility3DComplexes(
  facilities: HospitalFacility[],
  selectedId: string,
  activeDestId: string | undefined,
  isNight: boolean
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];

  facilities.forEach((fac) => {
    const isSelected = fac.id === selectedId;
    const isDest = fac.id === activeDestId;
    const isPmi = fac.type === "PMI";

    const accentColor =
      isSelected || isDest
        ? "#F59E0B"
        : isPmi
          ? "#0EA5E9"
          : fac.status === "kritis"
            ? "#EF4444"
            : fac.status === "padat"
              ? "#FB923C"
              : "#10B981";

    const towerColor = isNight ? "#E2E8F0" : "#FFFFFF";
    const plinthColor = isSelected || isDest ? "#FDE68A" : isNight ? "#1E293B" : "#DBEAFE";

    // Scale regional standalone hubs slightly larger so they remain crisp at inter-city zoom
    const scale =
      fac.region === "Mojokerto" || fac.region === "Nganjuk" || fac.region === "Malang"
        ? 1.55
        : 1.0;

    // 1. Courtyard / Campus Plinth
    features.push({
      type: "Feature",
      properties: { id: fac.id, color: plinthColor, height: 6 * scale, base: 0 },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(fac.lng, fac.lat, 0.00105 * scale, 0.00082 * scale)],
      },
    });

    // 2. Main Hospital / PMI Architectural Tower (West Wing)
    features.push({
      type: "Feature",
      properties: {
        id: fac.id,
        color: towerColor,
        height: (isSelected || isDest ? 44 : 34) * scale,
        base: 6 * scale,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          createBuildingFootprint(
            fac.lng - 0.00024 * scale,
            fac.lat + 0.00008 * scale,
            0.00052 * scale,
            0.00046 * scale
          ),
        ],
      },
    });

    // 3. Colored Emergency IGD / PMI Accent Wing (East Wing — Reference 2 Signature Accent!)
    features.push({
      type: "Feature",
      properties: {
        id: fac.id,
        color: accentColor,
        height: (isSelected || isDest ? 32 : 24) * scale,
        base: 6 * scale,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          createBuildingFootprint(
            fac.lng + 0.00038 * scale,
            fac.lat - 0.00014 * scale,
            0.00044 * scale,
            0.00036 * scale
          ),
        ],
      },
    });
  });

  return { type: "FeatureCollection", features };
}

export function getRoadCoordsBetween(u: string, v: string): LngLat[] {
  const seg = SURABAYA_ROAD_SEGMENTS.find(
    (s) => (s.from === u && s.to === v) || (s.from === v && s.to === u)
  );
  if (!seg) return [];
  return seg.from === u ? seg.coordinates : [...seg.coordinates].reverse();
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

/** Splits a route into traveled (completed) and remaining segments at progress t in [0, 1] */
export function splitPolylineAtProgress(
  coords: LngLat[],
  t: number
): { traveled: LngLat[]; remaining: LngLat[] } {
  if (coords.length < 2) return { traveled: coords, remaining: coords };
  if (t <= 0) return { traveled: [coords[0], coords[0]], remaining: coords };
  if (t >= 1) return { traveled: coords, remaining: [coords[coords.length - 1], coords[coords.length - 1]] };

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const len = Math.hypot(coords[i + 1][0] - coords[i][0], coords[i + 1][1] - coords[i][1]);
    segLengths.push(len);
    totalLen += len;
  }

  let targetDist = t * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    if (targetDist <= segLengths[i] || i === segLengths.length - 1) {
      const localT = segLengths[i] > 0 ? targetDist / segLengths[i] : 0;
      const [x1, y1] = coords[i];
      const [x2, y2] = coords[i + 1];
      const splitPt: LngLat = [x1 + (x2 - x1) * localT, y1 + (y2 - y1) * localT];
      return {
        traveled: [...coords.slice(0, i + 1), splitPt],
        remaining: [splitPt, ...coords.slice(i + 1)],
      };
    }
    targetDist -= segLengths[i];
  }
  return { traveled: coords, remaining: [coords[coords.length - 1], coords[coords.length - 1]] };
}

export function createBuildingFootprint(
  lng: number,
  lat: number,
  halfWidth = 0.00145,
  halfHeight = 0.00105
): LngLat[] {
  return [
    [lng - halfWidth, lat - halfHeight],
    [lng + halfWidth, lat - halfHeight],
    [lng + halfWidth, lat + halfHeight],
    [lng - halfWidth, lat + halfHeight],
    [lng - halfWidth, lat - halfHeight],
  ];
}

/**
 * Surabaya City 3D Map Geometry & Road Graph Network
 * Strictly focused on Kota Surabaya (5 Regions, 13 Hospitals + UDD PMI Embong Ploso).
 * Includes Surabaya administrative spotlight cutout, real arterial street polylines,
 * 24 residential NPC spawn hubs, Haversine distance calculation, and detailed 3D hospital complexes.
 */

import { HospitalFacility, SurabayaRegion } from "./surabayaSeed";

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

export interface SurabayaNeighborhood {
  id: string;
  name: string;
  region: SurabayaRegion;
  lng: number;
  lat: number;
  nearestFacilityIds: string[];
}

export const SURABAYA_CENTER: LngLat = [112.742, -7.279];

/** Strict pan bounds locking the 3D map exclusively to Kota Surabaya */
export const SURABAYA_CITY_BOUNDS: [LngLat, LngLat] = [
  [112.575, -7.368],
  [112.855, -7.185],
];

/** Clean polygon tracing Kota Surabaya administrative coastline & city border */
const SURABAYA_INNER_RING: LngLat[] = [
  [112.606, -7.235], // Benowo / Romokalisari West
  [112.652, -7.212], // Tanjung Perak West
  [112.728, -7.196], // Pelabuhan Tanjung Perak / Suramadu
  [112.785, -7.214], // Kenjeran / Bulak Coast
  [112.825, -7.262], // Pantai Timur / Mulyorejo Coast
  [112.835, -7.318], // Keputih / Wonorejo Mangrove Coast
  [112.815, -7.352], // Gunung Anyar / Rungkut South
  [112.752, -7.354], // Gayungan / Bundaran Waru
  [112.688, -7.346], // Karang Pilang / Wiyung South
  [112.628, -7.326], // Lakarsantri / Citraland West
  [112.598, -7.278], // Pakal / Benowo West
  [112.606, -7.235], // Close ring
];

/** Inverse spotlight mask framing Kota Surabaya cleanly */
export const SURABAYA_INVERSE_MASK: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Outside Surabaya Mask" },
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
          [...SURABAYA_INNER_RING].reverse(),
        ],
      },
    },
  ],
};

/** Crisp glowing border outlining Kota Surabaya */
export const SURABAYA_BORDER_LINE: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Batas Kota Surabaya" },
      geometry: {
        type: "LineString",
        coordinates: SURABAYA_INNER_RING,
      },
    },
  ],
};

/** 24 Authentic Surabaya Neighborhoods where synthetic citizen NPCs depart for hospitals */
export const SURABAYA_NEIGHBORHOODS: SurabayaNeighborhood[] = [
  { id: "nb-gubeng", name: "Kertajaya · Gubeng", region: "Pusat", lng: 112.755, lat: -7.278, nearestFacilityIds: ["soetomo", "siloam", "husada"] },
  { id: "nb-tunjungan", name: "Tunjungan · Genteng", region: "Pusat", lng: 112.7385, lat: -7.2605, nearestFacilityIds: ["adihusada", "siloam", "soetomo"] },
  { id: "nb-tegalsari", name: "Tegalsari · Basuki Rahmat", region: "Pusat", lng: 112.735, lat: -7.275, nearestFacilityIds: ["siloam", "soetomo", "ramelan"] },
  { id: "nb-bubutan", name: "Bubutan · Tugu Pahlawan", region: "Pusat", lng: 112.7335, lat: -7.2485, nearestFacilityIds: ["adihusada", "soewandhie", "siloam"] },
  { id: "nb-tambaksari", name: "Pacar Keling · Tambaksari", region: "Pusat", lng: 112.764, lat: -7.258, nearestFacilityIds: ["husada", "soetomo", "soewandhie"] },
  { id: "nb-mulyorejo", name: "Kalisari · Mulyorejo", region: "Timur", lng: 112.796, lat: -7.266, nearestFacilityIds: ["rsua", "mitrakenjeran", "haji"] },
  { id: "nb-keputih", name: "Keputih · ITS Sukolilo", region: "Timur", lng: 112.801, lat: -7.289, nearestFacilityIds: ["haji", "rsua", "premier"] },
  { id: "nb-manyar", name: "Manyar Kertoarjo", region: "Timur", lng: 112.771, lat: -7.280, nearestFacilityIds: ["haji", "soetomo", "rsua"] },
  { id: "nb-rungkut", name: "Rungkut Asri · MERR", region: "Timur", lng: 112.783, lat: -7.323, nearestFacilityIds: ["premier", "jemursari", "haji"] },
  { id: "nb-gununganyar", name: "Gunung Anyar · UPN", region: "Timur", lng: 112.789, lat: -7.336, nearestFacilityIds: ["premier", "jemursari"] },
  { id: "nb-darmo", name: "Taman Bungkul · Darmo", region: "Selatan", lng: 112.739, lat: -7.291, nearestFacilityIds: ["ramelan", "siloam", "soetomo"] },
  { id: "nb-wonokromo", name: "Jagir · Wonokromo", region: "Selatan", lng: 112.747, lat: -7.304, nearestFacilityIds: ["ramelan", "premier", "jemursari"] },
  { id: "nb-ketintang", name: "Ketintang · UNESA", region: "Selatan", lng: 112.728, lat: -7.316, nearestFacilityIds: ["ramelan", "jemursari"] },
  { id: "nb-gayungan", name: "Gayungan · Ahmad Yani", region: "Selatan", lng: 112.731, lat: -7.335, nearestFacilityIds: ["jemursari", "ramelan"] },
  { id: "nb-jambangan", name: "Jambangan · Pagesangan", region: "Selatan", lng: 112.716, lat: -7.326, nearestFacilityIds: ["jemursari", "ramelan", "national"] },
  { id: "nb-wiyung", name: "Wiyung · Babatan", region: "Barat", lng: 112.691, lat: -7.314, nearestFacilityIds: ["national", "ramelan"] },
  { id: "nb-pakuwon", name: "Graha Famili · Pakuwon", region: "Barat", lng: 112.677, lat: -7.289, nearestFacilityIds: ["national", "bdh"] },
  { id: "nb-citraland", name: "CitraLand · Sambikerep", region: "Barat", lng: 112.652, lat: -7.286, nearestFacilityIds: ["national", "bdh"] },
  { id: "nb-dukuhpakis", name: "HR Muhammad · Dukuh Pakis", region: "Barat", lng: 112.704, lat: -7.286, nearestFacilityIds: ["national", "siloam", "ramelan"] },
  { id: "nb-tandes", name: "Tandes · Margomulyo", region: "Barat", lng: 112.681, lat: -7.259, nearestFacilityIds: ["bdh", "national", "adihusada"] },
  { id: "nb-benowo", name: "Sememi · Benowo", region: "Barat", lng: 112.625, lat: -7.249, nearestFacilityIds: ["bdh", "national"] },
  { id: "nb-semampir", name: "Ampel · Semampir", region: "Utara", lng: 112.744, lat: -7.231, nearestFacilityIds: ["soewandhie", "adihusada"] },
  { id: "nb-kenjeran", name: "Bulak · Pantai Kenjeran", region: "Utara", lng: 112.796, lat: -7.241, nearestFacilityIds: ["mitrakenjeran", "rsua", "soewandhie"] },
  { id: "nb-kapasan", name: "Kapasan · Simokerto", region: "Utara", lng: 112.752, lat: -7.241, nearestFacilityIds: ["soewandhie", "adihusada", "mitrakenjeran"] },
];

/**
 * 24 Real Arterial Street Segments forming the Surabaya Weighted Graph (14 Nodes, 24 Undirected Edges)
 */
export const SURABAYA_ROAD_SEGMENTS: RoadSegmentDef[] = [
  // --- PUSAT HUBS ---
  {
    id: "pmi-soetomo",
    from: "pmi",
    to: "soetomo",
    roadName: "Jl. Embong Ploso → Jl. Prof. Dr. Moestopo",
    distanceKm: 2.3,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7441, -7.2651],
      [112.7472, -7.2656],
      [112.7506, -7.2666],
      [112.7541, -7.2672],
      [112.7581, -7.2683],
    ],
  },
  {
    id: "pmi-siloam",
    from: "pmi",
    to: "siloam",
    roadName: "Jl. Pemuda → Jl. Raya Gubeng",
    distanceKm: 1.4,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7441, -7.2651],
      [112.7458, -7.2684],
      [112.7463, -7.2712],
      [112.7465, -7.2739],
    ],
  },
  {
    id: "pmi-adihusada",
    from: "pmi",
    to: "adihusada",
    roadName: "Jl. Yos Sudarso → Jl. Undaan Wetan",
    distanceKm: 1.8,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7441, -7.2651],
      [112.7462, -7.2614],
      [112.7471, -7.2572],
      [112.7478, -7.2535],
    ],
  },
  {
    id: "pmi-husada",
    from: "pmi",
    to: "husada",
    roadName: "Jl. Pemuda → Jl. Kusuma Bangsa → Moestopo",
    distanceKm: 2.1,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7441, -7.2651],
      [112.7468, -7.2624],
      [112.7514, -7.2626],
      [112.7548, -7.2641],
      [112.7565, -7.2654],
    ],
  },
  {
    id: "soetomo-husada",
    from: "soetomo",
    to: "husada",
    roadName: "Jl. Dharmawangsa Utara",
    distanceKm: 0.7,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7581, -7.2683],
      [112.7576, -7.2668],
      [112.7565, -7.2654],
    ],
  },
  {
    id: "soetomo-siloam",
    from: "soetomo",
    to: "siloam",
    roadName: "Jl. Airlangga → Jl. Raya Gubeng",
    distanceKm: 1.9,
    defaultTraffic: 1.1,
    coordinates: [
      [112.7581, -7.2683],
      [112.7538, -7.2708],
      [112.7495, -7.2725],
      [112.7465, -7.2739],
    ],
  },
  {
    id: "adihusada-soewandhie",
    from: "adihusada",
    to: "soewandhie",
    roadName: "Jl. Undaan → Jl. Kapasan → Tambak Rejo",
    distanceKm: 1.7,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7478, -7.2535],
      [112.7506, -7.2504],
      [112.7542, -7.2481],
      [112.7574, -7.2464],
    ],
  },
  {
    id: "husada-soewandhie",
    from: "husada",
    to: "soewandhie",
    roadName: "Jl. Tambaksari → Jl. Tambak Rejo",
    distanceKm: 2.5,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7565, -7.2654],
      [112.7572, -7.2591],
      [112.7578, -7.2528],
      [112.7574, -7.2464],
    ],
  },

  // --- UTARA & TIMUR ---
  {
    id: "soewandhie-mitrakenjeran",
    from: "soewandhie",
    to: "mitrakenjeran",
    roadName: "Jl. Kenjeran Raya (Utara–Timur)",
    distanceKm: 3.4,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7574, -7.2464],
      [112.7662, -7.2468],
      [112.7755, -7.2475],
      [112.7844, -7.2485],
    ],
  },
  {
    id: "mitrakenjeran-rsua",
    from: "mitrakenjeran",
    to: "rsua",
    roadName: "Jl. MERR Ir. Soekarno Utara (Kenjeran–Mulyorejo)",
    distanceKm: 2.8,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7844, -7.2485],
      [112.7852, -7.2555],
      [112.7851, -7.2628],
      [112.7847, -7.2697],
    ],
  },
  {
    id: "soetomo-rsua",
    from: "soetomo",
    to: "rsua",
    roadName: "Jl. Prof. Dr. Moestopo → Jl. Mulyosari",
    distanceKm: 3.6,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7581, -7.2683],
      [112.7655, -7.2681],
      [112.7734, -7.2688],
      [112.7801, -7.2692],
      [112.7847, -7.2697],
    ],
  },
  {
    id: "rsua-haji",
    from: "rsua",
    to: "haji",
    roadName: "Jl. MERR Ir. Soekarno (Mulyorejo–Sukolilo)",
    distanceKm: 2.1,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7847, -7.2697],
      [112.7834, -7.2748],
      [112.7821, -7.2798],
      [112.7803, -7.2839],
    ],
  },
  {
    id: "soetomo-haji",
    from: "soetomo",
    to: "haji",
    roadName: "Jl. Kertajaya → Jl. Manyar Kertoarjo",
    distanceKm: 3.5,
    defaultTraffic: 1.15,
    coordinates: [
      [112.7581, -7.2683],
      [112.7625, -7.2742],
      [112.7695, -7.2785],
      [112.7758, -7.2816],
      [112.7803, -7.2839],
    ],
  },
  {
    id: "haji-premier",
    from: "haji",
    to: "premier",
    roadName: "Jl. MERR → Jl. Nginden Intan Barat",
    distanceKm: 3.2,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7803, -7.2839],
      [112.7785, -7.2912],
      [112.7742, -7.2982],
      [112.7695, -7.3024],
      [112.7652, -7.3045],
    ],
  },
  {
    id: "soetomo-premier",
    from: "soetomo",
    to: "premier",
    roadName: "Jl. Kertajaya → Jl. Nginden Semolo",
    distanceKm: 4.8,
    defaultTraffic: 2.2,
    coordinates: [
      [112.7581, -7.2683],
      [112.7586, -7.2778],
      [112.7618, -7.2865],
      [112.7634, -7.2962],
      [112.7652, -7.3045],
    ],
  },

  // --- SELATAN ---
  {
    id: "siloam-ramelan",
    from: "siloam",
    to: "ramelan",
    roadName: "Jl. Raya Darmo → Jl. Wonokromo",
    distanceKm: 4.3,
    defaultTraffic: 1.1,
    coordinates: [
      [112.7465, -7.2739],
      [112.7418, -7.2805],
      [112.7401, -7.2905],
      [112.7388, -7.3005],
      [112.738, -7.3095],
    ],
  },
  {
    id: "pmi-ramelan",
    from: "pmi",
    to: "ramelan",
    roadName: "Jl. Basuki Rahmat → Jl. Raya Darmo → Ahmad Yani",
    distanceKm: 5.2,
    defaultTraffic: 1.1,
    coordinates: [
      [112.7441, -7.2651],
      [112.7412, -7.2732],
      [112.7398, -7.2845],
      [112.7385, -7.2975],
      [112.738, -7.3095],
    ],
  },
  {
    id: "ramelan-jemursari",
    from: "ramelan",
    to: "jemursari",
    roadName: "Jl. Ahmad Yani → Jl. Raya Jemursari",
    distanceKm: 2.6,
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
    distanceKm: 4.1,
    defaultTraffic: 1.0,
    coordinates: [
      [112.7411, -7.3227],
      [112.7498, -7.3204],
      [112.7575, -7.3145],
      [112.7628, -7.3092],
      [112.7652, -7.3045],
    ],
  },
  {
    id: "ramelan-premier",
    from: "ramelan",
    to: "premier",
    roadName: "Jl. Jagir Wonokromo → Jl. Panjang Jiwo",
    distanceKm: 3.4,
    defaultTraffic: 1.05,
    coordinates: [
      [112.738, -7.3095],
      [112.7458, -7.3082],
      [112.7548, -7.3068],
      [112.7652, -7.3045],
    ],
  },

  // --- BARAT ---
  {
    id: "siloam-national",
    from: "siloam",
    to: "national",
    roadName: "Jl. Diponegoro → Jl. Mayjen Sungkono → HR Muhammad",
    distanceKm: 8.6,
    defaultTraffic: 1.2,
    coordinates: [
      [112.7465, -7.2739],
      [112.7342, -7.2815],
      [112.7195, -7.2862],
      [112.7025, -7.2898],
      [112.6885, -7.2952],
      [112.6761, -7.2995],
    ],
  },
  {
    id: "ramelan-national",
    from: "ramelan",
    to: "national",
    roadName: "Jl. Gunungsari → Jl. Raya Wiyung",
    distanceKm: 7.5,
    defaultTraffic: 1.1,
    coordinates: [
      [112.738, -7.3095],
      [112.7245, -7.3112],
      [112.7082, -7.3118],
      [112.6924, -7.3075],
      [112.6761, -7.2995],
    ],
  },
  {
    id: "national-bdh",
    from: "national",
    to: "bdh",
    roadName: "Jl. Lingkar Luar Barat → Jl. Raya Benowo",
    distanceKm: 7.8,
    defaultTraffic: 1.0,
    coordinates: [
      [112.6761, -7.2995],
      [112.6652, -7.2895],
      [112.6565, -7.2772],
      [112.6462, -7.2665],
      [112.6362, -7.2557],
    ],
  },
  {
    id: "adihusada-bdh",
    from: "adihusada",
    to: "bdh",
    roadName: "Jl. Demak → Jl. Margomulyo → Tol/Jl. Raya Benowo",
    distanceKm: 13.4,
    defaultTraffic: 1.15,
    isHighway: true,
    coordinates: [
      [112.7478, -7.2535],
      [112.7265, -7.2505],
      [112.7015, -7.2512],
      [112.6785, -7.2528],
      [112.6565, -7.2542],
      [112.6362, -7.2557],
    ],
  },
];

// Secondary ambient Surabaya street avenues (fallback mode)
export const SURABAYA_AMBIENT_STREETS: LngLat[][] = [
  [
    [112.736, -7.242],
    [112.739, -7.258],
    [112.7415, -7.274],
    [112.739, -7.295],
    [112.735, -7.322],
  ],
  [
    [112.668, -7.288],
    [112.705, -7.287],
    [112.738, -7.289],
    [112.768, -7.286],
    [112.796, -7.285],
  ],
  [
    [112.745, -7.248],
    [112.765, -7.248],
    [112.785, -7.249],
    [112.801, -7.247],
  ],
  [
    [112.784, -7.248],
    [112.784, -7.272],
    [112.782, -7.296],
    [112.781, -7.325],
  ],
  [
    [112.636, -7.256],
    [112.675, -7.254],
    [112.715, -7.252],
    [112.748, -7.253],
  ],
];

// Kali Mas & Kali Jagir Surabaya
export const SURABAYA_WATERWAYS: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Kali Mas" },
      geometry: {
        type: "LineString",
        coordinates: [
          [112.734, -7.218],
          [112.741, -7.246],
          [112.747, -7.269],
          [112.746, -7.286],
          [112.743, -7.302],
          [112.728, -7.315],
          [112.704, -7.328],
        ],
      },
    },
    {
      type: "Feature",
      properties: { name: "Kali Jagir" },
      geometry: {
        type: "LineString",
        coordinates: [
          [112.743, -7.302],
          [112.762, -7.304],
          [112.788, -7.306],
          [112.822, -7.309],
        ],
      },
    },
  ],
};

// Surabaya City Parks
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
      properties: { name: "Hutan Bambu Keputih" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.803, -7.294, 0.0045, 0.0032)],
      },
    },
    {
      type: "Feature",
      properties: { name: "Ekowisata Mangrove Wonorejo" },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(112.818, -7.311, 0.007, 0.006)],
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
 * Fallback Architectural 3D City Blocks focused tightly on Kota Surabaya
 */
export function buildSurabayaArchitecturalCity(
  excludePoints: Array<{ lng: number; lat: number }>,
  palette: { low: string; mid: string; tower: string } = {
    low: "#E8EFF6",
    mid: "#F4F8FC",
    tower: "#FFFFFF",
  }
): GeoJSON.FeatureCollection {
  const rand = seededRandom(202605);
  const features: GeoJSON.Feature[] = [];

  for (let lng = 112.63; lng <= 112.805; lng += 0.0052) {
    for (let lat = -7.335; lat <= -7.235; lat += 0.0048) {
      const jLng = lng + (rand() - 0.5) * 0.002;
      const jLat = lat + (rand() - 0.5) * 0.0018;

      const tooClose = excludePoints.some(
        (p) => Math.abs(p.lng - jLng) < 0.0025 && Math.abs(p.lat - jLat) < 0.0022
      );
      if (tooClose || rand() < 0.28) continue;

      const distFromCbd = Math.hypot((jLng - 112.742) * 1.1, jLat + 7.269);
      const isTower = distFromCbd < 0.018 && rand() > 0.45;
      const height = isTower ? Math.round(42 + rand() * 72) : Math.round(12 + rand() * 26);

      const halfW = 0.00075 + rand() * 0.00085;
      const halfH = 0.00065 + rand() * 0.00075;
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

  return { type: "FeatureCollection", features };
}

/**
 * Enhanced Architectural 4-Part 3D Hospital & PMI Complexes for Surabaya
 * Renders: Courtyard Plinth + Main Inpatient Tower + Status Emergency Wing + Rooftop Helipad/Crown.
 * In Night Mode, towers glow subtly and emergency wings/crowns shine vividly!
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
    const isMajor = fac.icuTotal >= 6 || isPmi;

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

    const towerColor = isNight ? "#94A3B8" : "#F8FAFC";
    const podiumColor = isNight ? "#334155" : "#E2E8F0";
    const plinthColor = isSelected || isDest ? "#FDE68A" : isNight ? "#1E293B" : "#DBEAFE";
    const crownColor = isNight ? "#38BDF8" : accentColor;

    const s = isMajor ? 1.15 : 0.96;

    // 1. Campus Plinth Base
    features.push({
      type: "Feature",
      properties: { id: fac.id, color: plinthColor, height: 5, base: 0 },
      geometry: {
        type: "Polygon",
        coordinates: [createBuildingFootprint(fac.lng, fac.lat, 0.00105 * s, 0.00084 * s)],
      },
    });

    // 2. Main Hospital / PMI Architectural Tower (West Wing)
    const mainH = (isSelected || isDest ? 54 : isMajor ? 46 : 36);
    features.push({
      type: "Feature",
      properties: { id: fac.id, color: towerColor, height: mainH, base: 5 },
      geometry: {
        type: "Polygon",
        coordinates: [
          createBuildingFootprint(
            fac.lng - 0.00026 * s,
            fac.lat + 0.00008 * s,
            0.00048 * s,
            0.00046 * s
          ),
        ],
      },
    });

    // 3. Rooftop Helipad / Illuminated Beacon Crown (Shines brightly at night!)
    features.push({
      type: "Feature",
      properties: { id: fac.id, color: crownColor, height: mainH + 5, base: mainH },
      geometry: {
        type: "Polygon",
        coordinates: [
          createBuildingFootprint(
            fac.lng - 0.00026 * s,
            fac.lat + 0.00008 * s,
            0.00024 * s,
            0.00024 * s
          ),
        ],
      },
    });

    // 4. Secondary Podium Wing (North-East)
    features.push({
      type: "Feature",
      properties: { id: fac.id, color: podiumColor, height: 22, base: 5 },
      geometry: {
        type: "Polygon",
        coordinates: [
          createBuildingFootprint(
            fac.lng + 0.00032 * s,
            fac.lat + 0.00024 * s,
            0.00036 * s,
            0.00025 * s
          ),
        ],
      },
    });

    // 5. Colored Emergency IGD / PMI Accent Wing (South-East)
    features.push({
      type: "Feature",
      properties: {
        id: fac.id,
        color: accentColor,
        height: isSelected || isDest ? 36 : 27,
        base: 5,
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          createBuildingFootprint(
            fac.lng + 0.00035 * s,
            fac.lat - 0.00018 * s,
            0.00042 * s,
            0.00032 * s
          ),
        ],
      },
    });
  });

  return { type: "FeatureCollection", features };
}

/** Haversine distance between two [lng, lat] points in kilometers */
export function haversineKm(a: LngLat, b: LngLat): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Total distance along a polyline in kilometers */
export function computePolylineDistanceKm(coords: LngLat[]): number {
  if (coords.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    total += haversineKm(coords[i], coords[i + 1]);
  }
  return Math.max(0.2, Number(total.toFixed(2)));
}

/** Builds an orthogonal street-grid-like fallback polyline between arbitrary Surabaya points */
export function buildStreetGridFallback(start: LngLat, end: LngLat): LngLat[] {
  const midLng = start[0] + (end[0] - start[0]) * 0.55;
  const midLat = start[1] + (end[1] - start[1]) * 0.45;
  return [
    start,
    [midLng, start[1]],
    [midLng, midLat],
    [end[0], midLat],
    end,
  ];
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
  if (coords.length === 1 || t <= 0) {
    const bearing =
      coords.length >= 2
        ? (Math.atan2(coords[1][0] - coords[0][0], coords[1][1] - coords[0][1]) * 180) / Math.PI
        : 0;
    return { point: coords[0], bearing };
  }
  if (t >= 1) {
    const n = coords.length;
    const bearing =
      n >= 2
        ? (Math.atan2(coords[n - 1][0] - coords[n - 2][0], coords[n - 1][1] - coords[n - 2][1]) *
            180) /
          Math.PI
        : 0;
    return { point: coords[n - 1], bearing };
  }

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

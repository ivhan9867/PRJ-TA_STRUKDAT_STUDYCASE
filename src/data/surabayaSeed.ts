import { RegionTreeNode } from "@/core/structures";

export type UserRole = "public" | "operator_rs" | "operator_pmi" | "super_admin";

export type SurabayaRegion = "Pusat" | "Timur" | "Selatan" | "Barat" | "Utara";

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  facility: string;
  description: string;
}

export interface HospitalFacility {
  id: string;
  name: string;
  shortName: string;
  type: "RS" | "PMI";
  region: SurabayaRegion;
  district: string;
  lat: number;
  lng: number;
  canvasX: number;
  canvasY: number;
  icuTotal: number;
  icuFree: number;
  igdCapacity?: number;
  igdQueueCount: number;
  pharmacyQueueCount: number;
  bloodStockBags: number;
  facilitiesList?: string[];
  status: "normal" | "padat" | "kritis";
}

export const DEFAULT_RS_FACILITIES: string[] = [
  "IGD 24 Jam",
  "ICU",
  "Farmasi",
  "Bank Darah",
];

export interface BloodStockItem {
  type: "O+" | "O-" | "A+" | "B+" | "AB+";
  bags: number;
  percentage: number;
  color: string;
  critical: boolean;
}

export interface DonorEventItem {
  id: string;
  title: string;
  location: string;
  district: string;
  lat: number;
  lng: number;
  dateDay: number;
  dateLabel: string;
  targetBlood: string;
  registeredCount: number;
  status: "Aktif" | "Terjadwal";
}

export interface ActivityHistoryItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  category: "IGD" | "PMI" | "Farmasi" | "Rujukan";
  structureUsed: "Stack" | "Priority Queue" | "Graph Dijkstra" | "Circular LL";
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "usr-admin",
    name: "Andri Setiawan",
    email: "admin@suramed.id",
    role: "super_admin",
    roleLabel: "Administrator · Command Center",
    facility: "Command Center Kota Surabaya",
    description: "Pengelolaan menyeluruh sistem layanan rumah sakit dan PMI Kota Surabaya.",
  },
  {
    id: "usr-rs",
    name: "Nadia Kusuma",
    email: "igd.soetomo@suramed.id",
    role: "operator_rs",
    roleLabel: "Tenaga Kesehatan · Operator RS",
    facility: "RSUD Dr. Soetomo Surabaya",
    description: "Kelola Triase IGD, bed ICU, resep Farmasi, surat rujukan, & request darah PMI.",
  },
  {
    id: "usr-pmi",
    name: "Budi Santoso",
    email: "udd@pmisurabaya.id",
    role: "operator_pmi",
    roleLabel: "Petugas UDD PMI Surabaya",
    facility: "UDD PMI Kota Surabaya (Embong Ploso)",
    description: "Proses permintaan darah, distribusi ke RS, & kelola Event Donor di peta.",
  },
  {
    id: "usr-public",
    name: "Raka Pratama",
    email: "warga@surabaya.id",
    role: "public",
    roleLabel: "Masyarakat · Layanan Umum",
    facility: "Kota Surabaya",
    description: "Pantau ketersediaan RS & PMI Surabaya serta lakukan pendaftaran layanan.",
  },
];

/**
 * 13 Rumah Sakit Rujukan Nyata di 5 Wilayah Kota Surabaya + 1 UDD PMI Kota Surabaya (14 Node)
 * Awal simulasi semua RS dimulai KOSONG (0 antrean, semua bed ICU tersedia) agar data sintetis
 * tumbuh secara organik mengikuti pergerakan NPC motor, mobil, ambulans, dan PMI!
 */
export const SURABAYA_FACILITIES: HospitalFacility[] = [
  // --- SURABAYA PUSAT ---
  {
    id: "pmi",
    name: "UDD PMI Kota Surabaya",
    shortName: "PMI Embong Ploso",
    type: "PMI",
    region: "Pusat",
    district: "Genteng, Surabaya Pusat",
    lat: -7.2651,
    lng: 112.7441,
    canvasX: 350,
    canvasY: 185,
    icuTotal: 0,
    icuFree: 0,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 62,
    status: "normal",
  },
  {
    id: "soetomo",
    name: "RSUD Dr. Soetomo",
    shortName: "RS Dr. Soetomo",
    type: "RS",
    region: "Pusat",
    district: "Gubeng, Surabaya Pusat",
    lat: -7.2683,
    lng: 112.7581,
    canvasX: 465,
    canvasY: 190,
    icuTotal: 6,
    icuFree: 6,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 10,
    status: "normal",
  },
  {
    id: "husada",
    name: "RS Husada Utama",
    shortName: "RS Husada Utama",
    type: "RS",
    region: "Pusat",
    district: "Tambaksari, Surabaya Pusat",
    lat: -7.2654,
    lng: 112.7565,
    canvasX: 430,
    canvasY: 165,
    icuTotal: 4,
    icuFree: 4,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 9,
    status: "normal",
  },
  {
    id: "siloam",
    name: "Siloam Hospitals Surabaya",
    shortName: "Siloam Gubeng",
    type: "RS",
    region: "Pusat",
    district: "Gubeng, Surabaya Pusat",
    lat: -7.2739,
    lng: 112.7465,
    canvasX: 380,
    canvasY: 215,
    icuTotal: 5,
    icuFree: 5,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 8,
    status: "normal",
  },
  {
    id: "adihusada",
    name: "RS Adi Husada Undaan Wetan",
    shortName: "RS Adi Husada",
    type: "RS",
    region: "Pusat",
    district: "Genteng, Surabaya Pusat",
    lat: -7.2535,
    lng: 112.7478,
    canvasX: 385,
    canvasY: 145,
    icuTotal: 4,
    icuFree: 4,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 8,
    status: "normal",
  },

  // --- SURABAYA TIMUR ---
  {
    id: "rsua",
    name: "RS Universitas Airlangga (RSUA)",
    shortName: "RSUA Mulyorejo",
    type: "RS",
    region: "Timur",
    district: "Mulyorejo, Surabaya Timur",
    lat: -7.2697,
    lng: 112.7847,
    canvasX: 590,
    canvasY: 185,
    icuTotal: 6,
    icuFree: 6,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 11,
    status: "normal",
  },
  {
    id: "haji",
    name: "RSUD Haji Provinsi Jawa Timur",
    shortName: "RSUD Haji",
    type: "RS",
    region: "Timur",
    district: "Sukolilo, Surabaya Timur",
    lat: -7.2839,
    lng: 112.7803,
    canvasX: 575,
    canvasY: 245,
    icuTotal: 5,
    icuFree: 5,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 9,
    status: "normal",
  },
  {
    id: "premier",
    name: "RS Premier Surabaya",
    shortName: "RS Premier",
    type: "RS",
    region: "Timur",
    district: "Nginden, Surabaya Timur",
    lat: -7.3045,
    lng: 112.7652,
    canvasX: 540,
    canvasY: 310,
    icuTotal: 5,
    icuFree: 5,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 10,
    status: "normal",
  },

  // --- SURABAYA SELATAN ---
  {
    id: "ramelan",
    name: "RSPAL dr. Ramelan Surabaya",
    shortName: "RSPAL Ramelan",
    type: "RS",
    region: "Selatan",
    district: "Wonokromo, Surabaya Selatan",
    lat: -7.3095,
    lng: 112.738,
    canvasX: 345,
    canvasY: 325,
    icuTotal: 6,
    icuFree: 6,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 8,
    status: "normal",
  },
  {
    id: "jemursari",
    name: "RSI Surabaya Jemursari",
    shortName: "RSI Jemursari",
    type: "RS",
    region: "Selatan",
    district: "Wonocolo, Surabaya Selatan",
    lat: -7.3227,
    lng: 112.7411,
    canvasX: 390,
    canvasY: 370,
    icuTotal: 5,
    icuFree: 5,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 9,
    status: "normal",
  },

  // --- SURABAYA BARAT ---
  {
    id: "national",
    name: "National Hospital Surabaya",
    shortName: "National Hospital",
    type: "RS",
    region: "Barat",
    district: "Wiyung, Surabaya Barat",
    lat: -7.2995,
    lng: 112.6761,
    canvasX: 195,
    canvasY: 290,
    icuTotal: 5,
    icuFree: 5,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 9,
    status: "normal",
  },
  {
    id: "bdh",
    name: "RSUD Bhakti Dharma Husada (BDH)",
    shortName: "RSUD BDH Benowo",
    type: "RS",
    region: "Barat",
    district: "Benowo, Surabaya Barat",
    lat: -7.2557,
    lng: 112.6362,
    canvasX: 115,
    canvasY: 165,
    icuTotal: 5,
    icuFree: 5,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 7,
    status: "normal",
  },

  // --- SURABAYA UTARA ---
  {
    id: "soewandhie",
    name: "RSUD dr. Mohamad Soewandhie",
    shortName: "RSUD Soewandhie",
    type: "RS",
    region: "Utara",
    district: "Simokerto, Surabaya Utara",
    lat: -7.2464,
    lng: 112.7574,
    canvasX: 435,
    canvasY: 110,
    icuTotal: 5,
    icuFree: 5,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 8,
    status: "normal",
  },
  {
    id: "mitrakenjeran",
    name: "RS Mitra Keluarga Kenjeran",
    shortName: "RS Mitra Kenjeran",
    type: "RS",
    region: "Utara",
    district: "Kenjeran, Surabaya Utara",
    lat: -7.2485,
    lng: 112.7844,
    canvasX: 575,
    canvasY: 118,
    icuTotal: 4,
    icuFree: 4,
    igdQueueCount: 0,
    pharmacyQueueCount: 0,
    bloodStockBags: 8,
    status: "normal",
  },
];

export const SURABAYA_REGION_TREE: RegionTreeNode = {
  id: "surabaya-city",
  name: "Kota Surabaya (5 Wilayah · 13 RS Rujukan)",
  level: "Kota",
  children: [
    {
      id: "pusat",
      name: "Surabaya Pusat",
      level: "Wilayah",
      children: [
        { id: "n-soetomo", name: "RSUD Dr. Soetomo", level: "RS", facilityId: "soetomo", children: [] },
        { id: "n-husada", name: "RS Husada Utama", level: "RS", facilityId: "husada", children: [] },
        { id: "n-siloam", name: "Siloam Hospitals Surabaya", level: "RS", facilityId: "siloam", children: [] },
        { id: "n-adihusada", name: "RS Adi Husada Undaan", level: "RS", facilityId: "adihusada", children: [] },
      ],
    },
    {
      id: "timur",
      name: "Surabaya Timur",
      level: "Wilayah",
      children: [
        { id: "n-rsua", name: "RS Universitas Airlangga", level: "RS", facilityId: "rsua", children: [] },
        { id: "n-haji", name: "RSUD Haji Jawa Timur", level: "RS", facilityId: "haji", children: [] },
        { id: "n-premier", name: "RS Premier Surabaya", level: "RS", facilityId: "premier", children: [] },
      ],
    },
    {
      id: "selatan",
      name: "Surabaya Selatan",
      level: "Wilayah",
      children: [
        { id: "n-ramelan", name: "RSPAL dr. Ramelan", level: "RS", facilityId: "ramelan", children: [] },
        { id: "n-jemursari", name: "RSI Surabaya Jemursari", level: "RS", facilityId: "jemursari", children: [] },
      ],
    },
    {
      id: "barat",
      name: "Surabaya Barat",
      level: "Wilayah",
      children: [
        { id: "n-national", name: "National Hospital", level: "RS", facilityId: "national", children: [] },
        { id: "n-bdh", name: "RSUD BDH Benowo", level: "RS", facilityId: "bdh", children: [] },
      ],
    },
    {
      id: "utara",
      name: "Surabaya Utara",
      level: "Wilayah",
      children: [
        { id: "n-soewandhie", name: "RSUD dr. M. Soewandhie", level: "RS", facilityId: "soewandhie", children: [] },
        { id: "n-mitrakenjeran", name: "RS Mitra Keluarga Kenjeran", level: "RS", facilityId: "mitrakenjeran", children: [] },
      ],
    },
  ],
};

export const PMI_BLOOD_STOCK: BloodStockItem[] = [
  { type: "O+", bags: 24, percentage: 36, color: "#5B6CE2", critical: false },
  { type: "A+", bags: 17, percentage: 25, color: "#4FC3F7", critical: false },
  { type: "B+", bags: 14, percentage: 21, color: "#8B93F2", critical: false },
  { type: "O-", bags: 7, percentage: 10, color: "#F43F5E", critical: true },
  { type: "AB+", bags: 5, percentage: 8, color: "#CBD5E1", critical: true },
];

export const PMI_DONOR_EVENTS: DonorEventItem[] = [
  {
    id: "ev-1",
    title: "Mobil Unit Donor Balai Kota",
    location: "Taman Surya, Balai Kota Surabaya",
    district: "Genteng · Surabaya Pusat",
    lat: -7.2595,
    lng: 112.7475,
    dateDay: 18,
    dateLabel: "18 Desember 2026",
    targetBlood: "O- & AB+",
    registeredCount: 14,
    status: "Aktif",
  },
  {
    id: "ev-2",
    title: "Aksi Donor Kampus UNESA Ketintang",
    location: "Gedung Rektorat UNESA",
    district: "Gayungan · Surabaya Selatan",
    lat: -7.3168,
    lng: 112.7278,
    dateDay: 22,
    dateLabel: "22 Desember 2026",
    targetBlood: "O+ & A+",
    registeredCount: 11,
    status: "Terjadwal",
  },
  {
    id: "ev-3",
    title: "Donor Darah Pakuwon Surabaya Barat",
    location: "Pakuwon Mall Atrium",
    district: "Wiyung · Surabaya Barat",
    lat: -7.2892,
    lng: 112.6754,
    dateDay: 27,
    dateLabel: "27 Desember 2026",
    targetBlood: "O- & B+",
    registeredCount: 9,
    status: "Terjadwal",
  },
];

export const INITIAL_ACTIVITY_LOG: ActivityHistoryItem[] = [
  {
    id: "act-init-1",
    title: "Jaringan 13 RS & UDD PMI Surabaya Aktif",
    subtitle: "Pemantauan kapasitas bed ICU, IGD, & pasokan darah siap digunakan",
    timestamp: "Baru saja",
    category: "IGD",
    structureUsed: "Priority Queue",
  },
];

import { RegionTreeNode } from "@/core/structures";

export type UserRole = "public" | "operator_rs" | "operator_pmi" | "super_admin";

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
  region: "Pusat" | "Timur" | "Selatan" | "Barat" | "Utara";
  district: string;
  lat: number;
  lng: number;
  canvasX: number;
  canvasY: number;
  icuTotal: number;
  icuFree: number;
  igdQueueCount: number;
  pharmacyQueueCount: number;
  bloodStockBags: number;
  status: "normal" | "padat" | "kritis";
}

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
    name: "dr. Andri Setiawan",
    email: "admin@suramed.id",
    role: "super_admin",
    roleLabel: "Super Admin · Command Center",
    facility: "Dinas Kesehatan Kota Surabaya",
    description: "Kontrol penuh Sandbox (Play/Pause/Skenario), Graph kemacetan, & Benchmark Lab.",
  },
  {
    id: "usr-rs",
    name: "Ns. Nadia Kusuma",
    email: "igd.soetomo@suramed.id",
    role: "operator_rs",
    roleLabel: "Operator Rumah Sakit",
    facility: "RSUD Dr. Soetomo Surabaya",
    description: "Kelola Triase IGD, bed ICU, resep Farmasi, surat rujukan, & request darah PMI.",
  },
  {
    id: "usr-pmi",
    name: "Budi Santoso, S.KM",
    email: "udd@pmisurabaya.id",
    role: "operator_pmi",
    roleLabel: "Operator UDD PMI",
    facility: "UDD PMI Kota Surabaya (Embong Ploso)",
    description: "Proses antrean permintaan darah, kirim via Dijkstra, & atur Event Donor.",
  },
  {
    id: "usr-public",
    name: "Raka Pratama",
    email: "warga@surabaya.id",
    role: "public",
    roleLabel: "Warga / Publik (Viewer)",
    facility: "Masyarakat Kota Surabaya",
    description: "Pantau Live Sandbox kondisi RS & PMI Surabaya serta daftar event donor darah.",
  },
];

export const SURABAYA_FACILITIES: HospitalFacility[] = [
  {
    id: "pmi",
    name: "UDD PMI Kota Surabaya",
    shortName: "PMI Embong Ploso",
    type: "PMI",
    region: "Pusat",
    district: "Genteng",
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
    district: "Gubeng",
    lat: -7.2683,
    lng: 112.7581,
    canvasX: 465,
    canvasY: 190,
    icuTotal: 10,
    icuFree: 2,
    igdQueueCount: 7,
    pharmacyQueueCount: 5,
    bloodStockBags: 5,
    status: "kritis",
  },
  {
    id: "rsua",
    name: "RS Universitas Airlangga",
    shortName: "RSUA Mulyorejo",
    type: "RS",
    region: "Timur",
    district: "Mulyorejo",
    lat: -7.2697,
    lng: 112.7847,
    canvasX: 605,
    canvasY: 155,
    icuTotal: 8,
    icuFree: 4,
    igdQueueCount: 3,
    pharmacyQueueCount: 2,
    bloodStockBags: 14,
    status: "normal",
  },
  {
    id: "ramelan",
    name: "RSAL Dr. Ramelan",
    shortName: "RSAL Ramelan",
    type: "RS",
    region: "Selatan",
    district: "Wonokromo",
    lat: -7.3095,
    lng: 112.738,
    canvasX: 315,
    canvasY: 310,
    icuTotal: 8,
    icuFree: 1,
    igdQueueCount: 6,
    pharmacyQueueCount: 4,
    bloodStockBags: 4,
    status: "kritis",
  },
  {
    id: "jemursari",
    name: "RSI Jemursari Surabaya",
    shortName: "RSI Jemursari",
    type: "RS",
    region: "Selatan",
    district: "Wonocolo",
    lat: -7.3227,
    lng: 112.7411,
    canvasX: 425,
    canvasY: 360,
    icuTotal: 6,
    icuFree: 4,
    igdQueueCount: 2,
    pharmacyQueueCount: 2,
    bloodStockBags: 11,
    status: "normal",
  },
  {
    id: "premier",
    name: "RS Premier Surabaya",
    shortName: "RS Premier",
    type: "RS",
    region: "Timur",
    district: "Sukolilo",
    lat: -7.3045,
    lng: 112.7652,
    canvasX: 575,
    canvasY: 285,
    icuTotal: 6,
    icuFree: 3,
    igdQueueCount: 4,
    pharmacyQueueCount: 3,
    bloodStockBags: 12,
    status: "padat",
  },
  {
    id: "husada",
    name: "RS Husada Utama",
    shortName: "RS Husada Utama",
    type: "RS",
    region: "Pusat",
    district: "Tambaksari",
    lat: -7.2654,
    lng: 112.7565,
    canvasX: 430,
    canvasY: 105,
    icuTotal: 6,
    icuFree: 3,
    igdQueueCount: 2,
    pharmacyQueueCount: 1,
    bloodStockBags: 10,
    status: "normal",
  },
];

export const SURABAYA_REGION_TREE: RegionTreeNode = {
  id: "sby",
  name: "Kota Surabaya",
  level: "Kota",
  children: [
    {
      id: "pusat",
      name: "Surabaya Pusat",
      level: "Wilayah",
      children: [
        { id: "n-soetomo", name: "RSUD Dr. Soetomo", level: "RS", facilityId: "soetomo", children: [] },
        { id: "n-husada", name: "RS Husada Utama", level: "RS", facilityId: "husada", children: [] },
      ],
    },
    {
      id: "timur",
      name: "Surabaya Timur",
      level: "Wilayah",
      children: [
        { id: "n-rsua", name: "RS Universitas Airlangga", level: "RS", facilityId: "rsua", children: [] },
        { id: "n-premier", name: "RS Premier Surabaya", level: "RS", facilityId: "premier", children: [] },
      ],
    },
    {
      id: "selatan",
      name: "Surabaya Selatan",
      level: "Wilayah",
      children: [
        { id: "n-ramelan", name: "RSAL Dr. Ramelan", level: "RS", facilityId: "ramelan", children: [] },
        { id: "n-jemursari", name: "RSI Jemursari Surabaya", level: "RS", facilityId: "jemursari", children: [] },
      ],
    },
  ],
};

export const SURABAYA_ROAD_EDGES: Array<[string, string, number, number]> = [
  ["pmi", "soetomo", 2.6, 1.0],
  ["pmi", "husada", 3.1, 1.0],
  ["pmi", "ramelan", 4.8, 1.1],
  ["soetomo", "husada", 1.8, 1.0],
  ["soetomo", "rsua", 4.2, 1.0],
  ["soetomo", "premier", 5.4, 2.2],
  ["soetomo", "ramelan", 5.9, 1.2],
  ["rsua", "premier", 4.5, 1.0],
  ["ramelan", "jemursari", 2.9, 1.0],
  ["jemursari", "premier", 4.7, 1.0],
];

export const PMI_BLOOD_STOCK: BloodStockItem[] = [
  { type: "O+", bags: 22, percentage: 35, color: "#5B6CE2", critical: false },
  { type: "A+", bags: 16, percentage: 26, color: "#4FC3F7", critical: false },
  { type: "B+", bags: 13, percentage: 21, color: "#8B93F2", critical: false },
  { type: "O-", bags: 6, percentage: 10, color: "#F43F5E", critical: true },
  { type: "AB+", bags: 5, percentage: 8, color: "#CBD5E1", critical: true },
];

export const PMI_DONOR_EVENTS: DonorEventItem[] = [
  {
    id: "ev-1",
    title: "Donor Darah Balai Kota",
    location: "Taman Surya, Balai Kota",
    district: "Genteng · Pusat",
    dateDay: 18,
    dateLabel: "18 Desember 2026",
    targetBlood: "O- & AB+",
    registeredCount: 42,
    status: "Aktif",
  },
  {
    id: "ev-2",
    title: "Aksi Donor Kampus Unesa & ITS",
    location: "Graha Unesa Ketintang",
    district: "Gayungan · Selatan",
    dateDay: 22,
    dateLabel: "22 Desember 2026",
    targetBlood: "O+ & A+",
    registeredCount: 31,
    status: "Terjadwal",
  },
  {
    id: "ev-3",
    title: "Donor Darah Royal Plaza",
    location: "Atrium Utama Royal Plaza",
    district: "Wonokromo · Selatan",
    dateDay: 27,
    dateLabel: "27 Desember 2026",
    targetBlood: "O- & B+",
    registeredCount: 25,
    status: "Terjadwal",
  },
];

export const INITIAL_ACTIVITY_LOG: ActivityHistoryItem[] = [
  {
    id: "act-1",
    title: "Kirim 3 Kantong O- → RSAL Ramelan",
    subtitle: "PMI Embong Ploso · Rute Dijkstra 4.8 km",
    timestamp: "Baru saja",
    category: "PMI",
    structureUsed: "Graph Dijkstra",
  },
  {
    id: "act-2",
    title: "Triase Merah Masuk IGD Dr. Soetomo",
    subtitle: "Pasien Sintetis #P-408 (DBD Syok)",
    timestamp: "4 menit lalu",
    category: "IGD",
    structureUsed: "Priority Queue",
  },
  {
    id: "act-3",
    title: "Resep Farmasi & Surat Rujukan ICU",
    subtitle: "RS Premier → RSUA Mulyorejo",
    timestamp: "12 menit lalu",
    category: "Farmasi",
    structureUsed: "Stack",
  },
];

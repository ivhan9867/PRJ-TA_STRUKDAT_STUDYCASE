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
  region: "Pusat" | "Timur" | "Selatan" | "Mojokerto" | "Nganjuk" | "Malang";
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
    facility: "Command Center Koridor Jatim",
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
    facility: "Masyarakat Koridor Surabaya–Malang",
    description: "Pantau Live Sandbox kondisi RS & PMI serta daftar event donor darah.",
  },
];

export const SURABAYA_FACILITIES: HospitalFacility[] = [
  {
    id: "pmi",
    name: "UDD PMI Kota Surabaya",
    shortName: "PMI Embong Ploso",
    type: "PMI",
    region: "Pusat",
    district: "Genteng, Surabaya",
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
    district: "Gubeng, Surabaya",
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
    district: "Mulyorejo, Surabaya",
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
    district: "Wonokromo, Surabaya",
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
    district: "Wonocolo, Surabaya",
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
    district: "Sukolilo, Surabaya",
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
    district: "Tambaksari, Surabaya",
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
  // --- KORIDOR REGIONAL: MOJOKERTO, NGANJUK, MALANG ---
  {
    id: "mojokerto",
    name: "RSUD Dr. Wahidin Sudiro Husodo",
    shortName: "RSUD Mojokerto",
    type: "RS",
    region: "Mojokerto",
    district: "Prajurit Kulon, Mojokerto",
    lat: -7.4726,
    lng: 112.4418,
    canvasX: 220,
    canvasY: 380,
    icuTotal: 6,
    icuFree: 3,
    igdQueueCount: 2,
    pharmacyQueueCount: 1,
    bloodStockBags: 7,
    status: "padat",
  },
  {
    id: "nganjuk",
    name: "RSUD Nganjuk",
    shortName: "RSUD Nganjuk",
    type: "RS",
    region: "Nganjuk",
    district: "Kec. Nganjuk, Nganjuk",
    lat: -7.6032,
    lng: 111.9036,
    canvasX: 110,
    canvasY: 410,
    icuTotal: 6,
    icuFree: 4,
    igdQueueCount: 1,
    pharmacyQueueCount: 1,
    bloodStockBags: 6,
    status: "normal",
  },
  {
    id: "malang",
    name: "RSUD Dr. Saiful Anwar (RSSA)",
    shortName: "RSSA Malang",
    type: "RS",
    region: "Malang",
    district: "Klojen, Kota Malang",
    lat: -7.9722,
    lng: 112.6316,
    canvasX: 390,
    canvasY: 460,
    icuTotal: 10,
    icuFree: 4,
    igdQueueCount: 3,
    pharmacyQueueCount: 2,
    bloodStockBags: 9,
    status: "padat",
  },
];

export const SURABAYA_REGION_TREE: RegionTreeNode = {
  id: "jatim-corridor",
  name: "Koridor Surabaya–Mojokerto–Nganjuk–Malang",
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
    {
      id: "mojokerto-reg",
      name: "Mojokerto & Nganjuk",
      level: "Wilayah",
      children: [
        { id: "n-mojokerto", name: "RSUD Dr. Wahidin Mojokerto", level: "RS", facilityId: "mojokerto", children: [] },
        { id: "n-nganjuk", name: "RSUD Nganjuk", level: "RS", facilityId: "nganjuk", children: [] },
      ],
    },
    {
      id: "malang-reg",
      name: "Malang Raya",
      level: "Wilayah",
      children: [
        { id: "n-malang", name: "RSUD Dr. Saiful Anwar (RSSA)", level: "RS", facilityId: "malang", children: [] },
      ],
    },
  ],
};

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
    title: "Donor Darah Balai Kota Surabaya",
    location: "Taman Surya, Balai Kota",
    district: "Genteng · Surabaya",
    dateDay: 18,
    dateLabel: "18 Desember 2026",
    targetBlood: "O- & AB+",
    registeredCount: 42,
    status: "Aktif",
  },
  {
    id: "ev-2",
    title: "Aksi Donor Alun-Alun Mojokerto",
    location: "Alun-Alun Wiraraja Mojokerto",
    district: "Magersari · Mojokerto",
    dateDay: 22,
    dateLabel: "22 Desember 2026",
    targetBlood: "O+ & A+",
    registeredCount: 31,
    status: "Terjadwal",
  },
  {
    id: "ev-3",
    title: "Donor Darah Kampus UB & Malang",
    location: "Bundaran Tugu Kota Malang",
    district: "Klojen · Malang",
    dateDay: 27,
    dateLabel: "27 Desember 2026",
    targetBlood: "O- & B+",
    registeredCount: 28,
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
    title: "Rujukan Tol Sumo · Mojokerto → Soetomo",
    subtitle: "Ambulans Rujukan ICU · 48.5 km via Tol",
    timestamp: "3 menit lalu",
    category: "Rujukan",
    structureUsed: "Graph Dijkstra",
  },
  {
    id: "act-3",
    title: "Triase Merah Masuk IGD RSSA Malang",
    subtitle: "Pasien Sintetis #RM-2616 (Trauma)",
    timestamp: "9 menit lalu",
    category: "IGD",
    structureUsed: "Priority Queue",
  },
];

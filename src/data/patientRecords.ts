/**
 * Safe Synthetic Patient Records & Random Surabaya NPC Generator (CPL-9 Ethical Privacy Compliant)
 * Powers real-life IGD Priority Queue, ICU Bed Management, Farmasi FIFO Queue,
 * Doubly Linked List Care Pathway, Printable Medical Letters, and Auto-NPC 3D Simulation.
 */

export type TriageLevel = "Merah" | "Kuning" | "Hijau";
export type PatientStage = "IGD" | "ICU" | "Farmasi" | "Dipulangkan" | "Dirujuk";
export type BloodGroup = "O+" | "O-" | "A+" | "B+" | "AB+";
export type VehicleMode = "motor" | "car" | "ambulance" | "pmi";

export interface PatientVitals {
  bp: string;
  hr: number;
  spo2: number;
  temp: number;
}

export interface PatientRecord {
  id: string;
  name: string;
  age: number;
  gender: "L" | "P";
  nikMasked: string;
  bloodType: BloodGroup;
  hospitalId: string;
  triage: TriageLevel;
  priorityRank: 1 | 2 | 3;
  stage: PatientStage;
  bedCode?: string;
  complaint: string;
  diagnosis: string;
  vitals: PatientVitals;
  doctorName: string;
  needsBlood: boolean;
  dischargeEligible: boolean;
  prescription: string[];
  carePathway: string[];
  admittedAt: string;
  arrivalVehicle?: VehicleMode;
  originNeighborhood?: string;
  isManual?: boolean;
  referredToHospitalId?: string;
  referredToHospitalName?: string;
  referralRoute?: string;
  letterNumber?: string;
}

/**
 * Default start = EMPTY (0 patients across all 13 Surabaya hospitals)
 * so synthetic citizen NPCs populate hospitals organically based on random behavior!
 */
export const INITIAL_PATIENTS: PatientRecord[] = [];

/** Optional one-click Demo Seed (10 synthetic Surabaya patients) for instant rubric inspection */
export const DEMO_SEED_PATIENTS: PatientRecord[] = [
  {
    id: "RM-2601",
    name: "Budi Santoso",
    age: 44,
    gender: "L",
    nikMasked: "3578••••••••0142",
    bloodType: "O-",
    hospitalId: "soetomo",
    triage: "Merah",
    priorityRank: 1,
    stage: "IGD",
    complaint: "Demam tinggi 4 hari, pendarahan gusi, lemah",
    diagnosis: "DBD Grade III (Trombosit 34.000/µL)",
    vitals: { bp: "88/58", hr: 118, spo2: 92, temp: 39.2 },
    doctorName: "dr. Hendra Wijaya, Sp.PD",
    needsBlood: true,
    dischargeEligible: false,
    prescription: ["Infus Ringer Laktat 500ml", "Transfusi PRC O- 2 Kantong", "Paracetamol IV 1g"],
    carePathway: ["Berangkat Ambulans 112", "Registrasi IGD", "Triase Merah"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "ambulance",
    originNeighborhood: "Kertajaya · Gubeng",
  },
  {
    id: "RM-2602",
    name: "Siti Rahmawati",
    age: 58,
    gender: "P",
    nikMasked: "3578••••••••0289",
    bloodType: "A+",
    hospitalId: "soetomo",
    triage: "Kuning",
    priorityRank: 2,
    stage: "ICU",
    bedCode: "ICU-01",
    complaint: "Sesak napas memberat sejak malam hari",
    diagnosis: "Eksaserbasi Akut PPOK",
    vitals: { bp: "138/84", hr: 102, spo2: 93, temp: 37.1 },
    doctorName: "dr. Arif Rahman, Sp.An-KIC",
    needsBlood: false,
    dischargeEligible: false,
    prescription: ["Nebulisasi Combivent", "Oksigen Nasal 3 Lpm", "Metilprednisolon IV"],
    carePathway: ["Berangkat Mobil Pribadi", "Triase Kuning", "Masuk ICU-01"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "car",
    originNeighborhood: "Tunjungan · Genteng",
  },
  {
    id: "RM-2603",
    name: "Dimas Pratama",
    age: 27,
    gender: "L",
    nikMasked: "3578••••••••0311",
    bloodType: "O+",
    hospitalId: "siloam",
    triage: "Hijau",
    priorityRank: 3,
    stage: "Farmasi",
    complaint: "Luka robek ringan lengan kiri akibat jatuh",
    diagnosis: "Vulnus Laceratum Antebrachii",
    vitals: { bp: "120/78", hr: 82, spo2: 99, temp: 36.6 },
    doctorName: "dr. Nadia Kusuma",
    needsBlood: false,
    dischargeEligible: true,
    prescription: ["Amoxicillin 500mg (3x1)", "Asam Mefenamat 500mg", "Salep Antibiotik"],
    carePathway: ["Berangkat Motor", "Triase Hijau", "Antrean Farmasi"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "motor",
    originNeighborhood: "Tegalsari · Basuki Rahmat",
  },
  {
    id: "RM-2604",
    name: "Rina Kusuma",
    age: 31,
    gender: "P",
    nikMasked: "3578••••••••0733",
    bloodType: "O-",
    hospitalId: "ramelan",
    triage: "Merah",
    priorityRank: 1,
    stage: "ICU",
    bedCode: "ICU-01",
    complaint: "Perdarahan pasca persalinan",
    diagnosis: "Postpartum Hemorrhage (Butuh Transfusi O-)",
    vitals: { bp: "92/60", hr: 114, spo2: 94, temp: 36.8 },
    doctorName: "dr. Letkol Bagus, Sp.OG",
    needsBlood: true,
    dischargeEligible: false,
    prescription: ["Transfusi PRC O- 2 Kantong", "Oksitosin Drip", "Asam Traneksamat IV"],
    carePathway: ["Berangkat Ambulans 112", "IGD Kebidanan", "Masuk ICU-01"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "ambulance",
    originNeighborhood: "Jagir · Wonokromo",
  },
  {
    id: "RM-2605",
    name: "Deni Kurniawan",
    age: 22,
    gender: "L",
    nikMasked: "3578••••••••0912",
    bloodType: "O+",
    hospitalId: "rsua",
    triage: "Kuning",
    priorityRank: 2,
    stage: "IGD",
    complaint: "Demam tinggi & mual muntah hari ke-3",
    diagnosis: "Observasi Febris (Suspek DBD)",
    vitals: { bp: "110/72", hr: 94, spo2: 98, temp: 38.7 },
    doctorName: "dr. Farah Nabila, Sp.PD",
    needsBlood: false,
    dischargeEligible: false,
    prescription: ["Infus Asering 500ml", "Ondansetron IV 4mg", "Paracetamol 500mg"],
    carePathway: ["Berangkat Motor", "Registrasi IGD", "Triase Kuning"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "motor",
    originNeighborhood: "Kalisari · Mulyorejo",
  },
  {
    id: "RM-2606",
    name: "Agus Setiyono",
    age: 53,
    gender: "L",
    nikMasked: "3578••••••••1188",
    bloodType: "O-",
    hospitalId: "premier",
    triage: "Merah",
    priorityRank: 1,
    stage: "ICU",
    bedCode: "ICU-01",
    complaint: "Kecelakaan lalu lintas Jl. MERR",
    diagnosis: "Trauma Abdomen Tertutup (Butuh O-)",
    vitals: { bp: "94/62", hr: 112, spo2: 94, temp: 36.8 },
    doctorName: "dr. Kevin Tan, Sp.B",
    needsBlood: true,
    dischargeEligible: false,
    prescription: ["Transfusi PRC O- 2 Kantong", "Ceftriaxone IV 1g", "Ketorolac IV"],
    carePathway: ["Berangkat Ambulans 112", "IGD Trauma", "Masuk ICU-01"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "ambulance",
    originNeighborhood: "Rungkut Asri · MERR",
  },
  {
    id: "RM-2607",
    name: "Kartini Wulandari",
    age: 51,
    gender: "P",
    nikMasked: "3578••••••••0518",
    bloodType: "B+",
    hospitalId: "national",
    triage: "Kuning",
    priorityRank: 2,
    stage: "ICU",
    bedCode: "ICU-01",
    complaint: "Observasi stabil pasca krisis hipertensi",
    diagnosis: "Hipertensi Urgensi (Membaik & Stabil)",
    vitals: { bp: "128/80", hr: 78, spo2: 98, temp: 36.5 },
    doctorName: "dr. Reza Mahendra, Sp.JP",
    needsBlood: false,
    dischargeEligible: true,
    prescription: ["Amlodipine 10mg (1x1)", "Candesartan 8mg (1x1)"],
    carePathway: ["Berangkat Mobil Pribadi", "Masuk ICU-01", "Stabilisasi Vital"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "car",
    originNeighborhood: "Graha Famili · Pakuwon",
  },
  {
    id: "RM-2608",
    name: "Hendra Gunawan",
    age: 41,
    gender: "L",
    nikMasked: "3578••••••••1322",
    bloodType: "B+",
    hospitalId: "soewandhie",
    triage: "Kuning",
    priorityRank: 2,
    stage: "IGD",
    complaint: "Nyeri pinggang kanan hebat (kolik)",
    diagnosis: "Suspek Nefrolitiasis (Batu Ginjal)",
    vitals: { bp: "132/82", hr: 90, spo2: 98, temp: 36.8 },
    doctorName: "dr. Maya Sari, Sp.U",
    needsBlood: false,
    dischargeEligible: false,
    prescription: ["Ketorolac IV 30mg", "Tamsulosin 0.4mg", "USG Abdomen"],
    carePathway: ["Berangkat Motor", "Registrasi IGD", "Triase Kuning"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "motor",
    originNeighborhood: "Kapasan · Simokerto",
  },
  {
    id: "RM-2609",
    name: "Nadia Putri",
    age: 29,
    gender: "P",
    nikMasked: "3578••••••••1209",
    bloodType: "A+",
    hospitalId: "haji",
    triage: "Hijau",
    priorityRank: 3,
    stage: "Farmasi",
    complaint: "Asma bronkial ringan (sudah membaik)",
    diagnosis: "Asma Intermiten Terkontrol",
    vitals: { bp: "116/74", hr: 78, spo2: 99, temp: 36.5 },
    doctorName: "dr. Rahmat Hidayat",
    needsBlood: false,
    dischargeEligible: true,
    prescription: ["Salbutamol Inhaler", "Cetirizine 10mg (1x1)"],
    carePathway: ["Berangkat Motor", "Nebulisasi", "Antrean Farmasi"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "motor",
    originNeighborhood: "Keputih · ITS Sukolilo",
  },
  {
    id: "RM-2610",
    name: "Wahyu Saputra",
    age: 38,
    gender: "L",
    nikMasked: "3578••••••••1490",
    bloodType: "O+",
    hospitalId: "bdh",
    triage: "Kuning",
    priorityRank: 2,
    stage: "IGD",
    complaint: "Cedera pergelangan kaki & luka lecet",
    diagnosis: "Sprain Ankle & Observasi Ortopedi",
    vitals: { bp: "124/80", hr: 88, spo2: 98, temp: 36.7 },
    doctorName: "dr. Bayu Aji, Sp.OT",
    needsBlood: false,
    dischargeEligible: false,
    prescription: ["Kompres Dingin & Bebat Elastis", "Natrium Diklofenak 50mg"],
    carePathway: ["Berangkat Mobil Pribadi", "Registrasi IGD", "Triase Kuning"],
    admittedAt: "Demo Seed",
    arrivalVehicle: "car",
    originNeighborhood: "Sememi · Benowo",
  },
];

// --- SYNTHETIC SURABAYA CITIZEN NPC GENERATOR ---
const FIRST_NAMES_M = [
  "Fajar", "Hendra", "Bagus", "Rizky", "Agus", "Deni", "Eko", "Yusuf",
  "Rendra", "Dimas", "Wahyu", "Arif", "Bambang", "Ilham", "Gilang", "Teguh",
];
const FIRST_NAMES_F = [
  "Dewi", "Putri", "Siti", "Rina", "Nadia", "Lestari", "Kartini", "Ayu",
  "Sari", "Fitri", "Intan", "Maya", "Wulan", "Niken", "Ratna", "Anisa",
];
const LAST_NAMES = [
  "Nugroho", "Pratama", "Wijaya", "Santoso", "Kusuma", "Hidayat", "Saputra",
  "Rahmawati", "Handayani", "Mahendra", "Setiawan", "Wibowo", "Utami", "Kurniawan",
];
const DOCTORS = [
  "dr. Hendra Wijaya, Sp.PD",
  "dr. Nadia Kusuma",
  "dr. Arif Rahman, Sp.An-KIC",
  "dr. Farah Nabila, Sp.PD",
  "dr. Kevin Tan, Sp.B",
  "dr. Maya Sari, Sp.U",
];

interface ClinicalTemplate {
  triage: TriageLevel;
  priorityRank: 1 | 2 | 3;
  vehicle: Exclude<VehicleMode, "pmi">;
  complaint: string;
  diagnosis: string;
  needsBlood: boolean;
  bp: string;
  hr: number;
  spo2: number;
  temp: number;
  prescription: string[];
}

const CLINICAL_TEMPLATES: ClinicalTemplate[] = [
  {
    triage: "Hijau",
    priorityRank: 3,
    vehicle: "motor",
    complaint: "Demam ringan, batuk & radang tenggorokan 2 hari",
    diagnosis: "ISPA Akut (Rawat Jalan)",
    needsBlood: false,
    bp: "118/76",
    hr: 80,
    spo2: 99,
    temp: 37.6,
    prescription: ["Paracetamol 500mg (3x1)", "OBH Sirup", "Vitamin C 500mg"],
  },
  {
    triage: "Hijau",
    priorityRank: 3,
    vehicle: "motor",
    complaint: "Nyeri ulu hati & mual sehabis makan pedas",
    diagnosis: "Dispepsia / Gastritis Akut",
    needsBlood: false,
    bp: "120/78",
    hr: 78,
    spo2: 99,
    temp: 36.6,
    prescription: ["Omeprazole 20mg (2x1)", "Antasida Doen", "Domperidone 10mg"],
  },
  {
    triage: "Hijau",
    priorityRank: 3,
    vehicle: "motor",
    complaint: "Luka lecet & keseleo ringan saat berkendara",
    diagnosis: "Vulnus Excoriatum & Sprain Ringan",
    needsBlood: false,
    bp: "122/78",
    hr: 84,
    spo2: 99,
    temp: 36.5,
    prescription: ["Asam Mefenamat 500mg", "Salep Antibiotik", "Kasa Steril"],
  },
  {
    triage: "Kuning",
    priorityRank: 2,
    vehicle: "car",
    complaint: "Demam tinggi 3 hari, nyeri sendi & bintik merah",
    diagnosis: "Suspek DBD Grade II (Observasi Trombosit)",
    needsBlood: false,
    bp: "106/70",
    hr: 96,
    spo2: 97,
    temp: 38.9,
    prescription: ["Infus Asering 500ml", "Paracetamol IV 1g", "Cek Darah Lengkap/8 Jam"],
  },
  {
    triage: "Kuning",
    priorityRank: 2,
    vehicle: "car",
    complaint: "Sesak napas & mengi sejak subuh",
    diagnosis: "Eksaserbasi Asma Bronkial Sedang",
    needsBlood: false,
    bp: "134/84",
    hr: 102,
    spo2: 93,
    temp: 36.9,
    prescription: ["Nebulisasi Combivent", "Oksigen Nasal 3 Lpm", "Metilprednisolon IV"],
  },
  {
    triage: "Kuning",
    priorityRank: 2,
    vehicle: "car",
    complaint: "Pusing berputar & tekanan darah melonjak tinggi",
    diagnosis: "Hipertensi Urgensi (Observasi Ketat)",
    needsBlood: false,
    bp: "172/102",
    hr: 94,
    spo2: 97,
    temp: 36.7,
    prescription: ["Captopril 25mg Sublingual", "Amlodipine 10mg", "Monitor TTV"],
  },
  {
    triage: "Merah",
    priorityRank: 1,
    vehicle: "ambulance",
    complaint: "Syok demam berdarah & perdarahan spontan",
    diagnosis: "DBD Grade III / DSS (Butuh Transfusi Segera)",
    needsBlood: true,
    bp: "86/54",
    hr: 120,
    spo2: 91,
    temp: 39.3,
    prescription: ["Loading RL 1000ml", "Transfusi PRC/TC 2 Kantong", "Monitor ICU"],
  },
  {
    triage: "Merah",
    priorityRank: 1,
    vehicle: "ambulance",
    complaint: "Nyeri dada berat menjalar ke lengan & keringat dingin",
    diagnosis: "Sindrom Koroner Akut (STEMI / NSTEMI)",
    needsBlood: false,
    bp: "156/96",
    hr: 112,
    spo2: 92,
    temp: 36.8,
    prescription: ["Aspilet 160mg", "Clopidogrel 300mg", "Oksigen NRM & EKG 12-Lead"],
  },
  {
    triage: "Merah",
    priorityRank: 1,
    vehicle: "ambulance",
    complaint: "Kecelakaan lalu lintas & perdarahan aktif",
    diagnosis: "Multitrauma Akut (Butuh Transfusi Darah)",
    needsBlood: true,
    bp: "90/58",
    hr: 116,
    spo2: 92,
    temp: 36.6,
    prescription: ["Resusitasi Cairan RL", "Transfusi Darah 2 Kantong", "Stabilisasi Bedah"],
  },
];

let npcSeqCounter = 3100;

export function createRandomSurabayaNpcPatient(
  hospitalId: string,
  originNeighborhood: string,
  forceEmergency = false
): { patient: PatientRecord; vehicle: Exclude<VehicleMode, "pmi"> } {
  npcSeqCounter += 1;
  const gender: "L" | "P" = Math.random() > 0.48 ? "L" : "P";
  const firstPool = gender === "L" ? FIRST_NAMES_M : FIRST_NAMES_F;
  const name = `${firstPool[Math.floor(Math.random() * firstPool.length)]} ${
    LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]
  }`;

  // Realistic Surabaya distribution: ~42% Motor (Hijau), ~36% Mobil (Kuning), ~22% Ambulans (Merah)
  let tpl: ClinicalTemplate;
  if (forceEmergency) {
    const redPool = CLINICAL_TEMPLATES.filter((t) => t.triage === "Merah");
    tpl = redPool[Math.floor(Math.random() * redPool.length)];
  } else {
    const r = Math.random();
    if (r < 0.42) {
      const greenPool = CLINICAL_TEMPLATES.filter((t) => t.triage === "Hijau");
      tpl = greenPool[Math.floor(Math.random() * greenPool.length)];
    } else if (r < 0.78) {
      const yellowPool = CLINICAL_TEMPLATES.filter((t) => t.triage === "Kuning");
      tpl = yellowPool[Math.floor(Math.random() * yellowPool.length)];
    } else {
      const redPool = CLINICAL_TEMPLATES.filter((t) => t.triage === "Merah");
      tpl = redPool[Math.floor(Math.random() * redPool.length)];
    }
  }

  const bloodGroups: BloodGroup[] = ["O+", "A+", "B+", "O-", "AB+"];
  const bloodType: BloodGroup = tpl.needsBlood
    ? Math.random() < 0.55
      ? "O-"
      : bloodGroups[Math.floor(Math.random() * bloodGroups.length)]
    : bloodGroups[Math.floor(Math.random() * bloodGroups.length)];

  const vehicleLabel =
    tpl.vehicle === "motor"
      ? "Berangkat Motor"
      : tpl.vehicle === "car"
        ? "Berangkat Mobil"
        : "Berangkat Ambulans 112";

  const nowStr = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const patient: PatientRecord = {
    id: `RM-${npcSeqCounter}`,
    name,
    age: Math.floor(18 + Math.random() * 54),
    gender,
    nikMasked: `3578••••••••${Math.floor(1000 + Math.random() * 8999)}`,
    bloodType,
    hospitalId,
    triage: tpl.triage,
    priorityRank: tpl.priorityRank,
    stage: "IGD",
    complaint: tpl.complaint,
    diagnosis: tpl.diagnosis,
    vitals: { bp: tpl.bp, hr: tpl.hr, spo2: tpl.spo2, temp: tpl.temp },
    doctorName: DOCTORS[Math.floor(Math.random() * DOCTORS.length)],
    needsBlood: tpl.needsBlood,
    dischargeEligible: tpl.triage === "Hijau",
    prescription: tpl.prescription,
    carePathway: [`${vehicleLabel} (${originNeighborhood})`, "Tiba di IGD", `Triase ${tpl.triage}`],
    admittedAt: `${nowStr} WIB`,
    arrivalVehicle: tpl.vehicle,
    originNeighborhood,
  };

  return { patient, vehicle: tpl.vehicle };
}

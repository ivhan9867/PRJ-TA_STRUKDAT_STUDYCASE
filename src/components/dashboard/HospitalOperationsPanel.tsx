"use client";

import { memo, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bed,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Droplets,
  FileText,
  HeartPulse,
  Map as MapIcon,
  MapPin,
  Pill,
  Plus,
  Search,
  Thermometer,
  X,
} from "lucide-react";

function Spo2Icon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      <path d="M9.5 14.5a2.5 2.5 0 0 0 5 0" />
    </svg>
  );
}
import { CustomPriorityQueue, CustomQueue } from "@/core/structures";
import {
  BloodStockItem,
  DEFAULT_RS_FACILITIES,
  HospitalFacility,
  SurabayaRegion,
} from "@/data/surabayaSeed";
import { BloodGroup, PatientRecord, TriageLevel } from "@/data/patientRecords";
import { MedicalLetterType } from "./MedicalLetterModal";

export interface NewHospitalPayload {
  name: string;
  shortName: string;
  region: SurabayaRegion;
  district: string;
  icuTotal: number;
  igdCapacity: number;
  bloodStockBags: number;
  facilitiesList: string[];
}

const PRESET_FACILITY_TAGS = [
  "IGD 24 Jam",
  "ICU",
  "NICU / PICU",
  "Bank Darah",
  "Farmasi",
  "Ambulans 112",
  "CT-Scan",
  "Hemodialisis",
  "Bedah Saraf",
  "Ruang Isolasi",
  "Lab 24 Jam",
];

const REGION_FILTERS: Array<"Semua" | SurabayaRegion> = [
  "Semua",
  "Pusat",
  "Timur",
  "Selatan",
  "Barat",
  "Utara",
];

export interface NewPatientPayload {
  name: string;
  age: number;
  gender: "L" | "P";
  bloodType: BloodGroup;
  triage: TriageLevel;
  complaint: string;
  diagnosis: string;
  bp: string;
  spo2: number;
  needsBlood: boolean;
}

interface HospitalOperationsPanelProps {
  facilities: HospitalFacility[];
  selectedHospital: HospitalFacility;
  patients: PatientRecord[];
  searchTerm?: string;
  canOperateHospital: boolean;
  canOperatePmi: boolean;
  canManageFacilities?: boolean;
  onSelectHospital: (id: string) => void;
  onAdmitToIcu: (patientId: string) => void;
  onMoveToPharmacy: (patientId: string) => void;
  onToggleDischargeEligibility: (patientId: string) => void;
  onCompleteDischarge: (patientId: string) => void;
  onReferPatient: (patientId: string) => void;
  onRequestBloodForPatient: (
    patient: PatientRecord,
    bloodType: BloodStockItem["type"],
    bags?: number
  ) => void;
  onAddHospitalBloodCustom: (
    hospitalId: string,
    bloodType: BloodStockItem["type"],
    bags: number
  ) => void;
  onRequestHospitalBloodCustom: (
    hospitalId: string,
    bloodType: BloodStockItem["type"],
    bags: number
  ) => void;
  onUpdateHospitalCapacity?: (
    hospitalId: string,
    updates: { icuTotal?: number; igdCapacity?: number; facilitiesList?: string[] }
  ) => void;
  onAddNewHospital?: (payload: NewHospitalPayload) => void;
  onAddCarePathwayStep: (patientId: string, stepText: string) => void;
  onRemoveCarePathwayStep: (patientId: string, stepIndex: number) => void;
  onOpenLetter: (patient: PatientRecord, type: MedicalLetterType) => void;
  onGoTo3DMap: () => void;
}

const BLOOD_TYPES: Array<BloodStockItem["type"]> = ["O+", "O-", "A+", "B+", "AB+"];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "P") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export const HospitalOperationsPanel = memo(function HospitalOperationsPanel({
  facilities,
  selectedHospital,
  patients,
  searchTerm = "",
  canOperateHospital,
  canOperatePmi,
  canManageFacilities = false,
  onSelectHospital,
  onAdmitToIcu,
  onMoveToPharmacy,
  onToggleDischargeEligibility,
  onCompleteDischarge,
  onReferPatient,
  onRequestBloodForPatient,
  onAddHospitalBloodCustom,
  onRequestHospitalBloodCustom,
  onUpdateHospitalCapacity,
  onAddNewHospital,
  onAddCarePathwayStep,
  onRemoveCarePathwayStep,
  onOpenLetter,
  onGoTo3DMap,
}: HospitalOperationsPanelProps) {
  const [subTab, setSubTab] = useState<"igd" | "icu" | "pharmacy">("icu");
  const [regionFilter, setRegionFilter] = useState<"Semua" | SurabayaRegion>("Semua");
  const [pathwayDrafts, setPathwayDrafts] = useState<Record<string, string>>({});
  const [customBloodType, setCustomBloodType] = useState<BloodStockItem["type"]>("O+");
  const [customBloodBags, setCustomBloodBags] = useState<string>("2");
  const [patientBloodBags, setPatientBloodBags] = useState<Record<string, string>>({});
  const [showAdminFacilityMgr, setShowAdminFacilityMgr] = useState(false);
  const [newFacilityTag, setNewFacilityTag] = useState("");
  const [showAddRsForm, setShowAddRsForm] = useState(false);
  const [newRsName, setNewRsName] = useState("");
  const [newRsShortName, setNewRsShortName] = useState("");
  const [newRsRegion, setNewRsRegion] = useState<SurabayaRegion>("Timur");
  const [newRsDistrict, setNewRsDistrict] = useState("");
  const [newRsIcu, setNewRsIcu] = useState("6");
  const [newRsIgd, setNewRsIgd] = useState("10");
  const [newRsBlood, setNewRsBlood] = useState("8");
  const [patientQuery, setPatientQuery] = useState("");

  const parsedCustomBags = Math.min(50, Math.max(1, Number(customBloodBags) || 1));
  const currentFacilitiesList = selectedHospital.facilitiesList ?? DEFAULT_RS_FACILITIES;
  const currentIgdCap = selectedHospital.igdCapacity ?? 10;

  const hospitalsOnly = useMemo(
    () => facilities.filter((f) => f.type === "RS"),
    [facilities]
  );

  const visibleHospitals = useMemo(() => {
    const byRegion =
      regionFilter === "Semua"
        ? hospitalsOnly
        : hospitalsOnly.filter((h) => h.region === regionFilter);
    const q = searchTerm.trim().toLowerCase();
    if (!q) return byRegion;
    return byRegion.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.shortName.toLowerCase().includes(q) ||
        h.district.toLowerCase().includes(q) ||
        h.region.toLowerCase().includes(q)
    );
  }, [hospitalsOnly, regionFilter, searchTerm]);

  const hospitalPatients = useMemo(() => {
    const byHospital = patients.filter((p) => p.hospitalId === selectedHospital.id);
    const q = patientQuery.trim().toLowerCase();
    if (!q) return byHospital;
    return byHospital.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.diagnosis.toLowerCase().includes(q) ||
        p.bloodType.toLowerCase().includes(q)
    );
  }, [patients, selectedHospital.id, patientQuery]);

  // Ordered directly via manual CustomPriorityQueue (Binary Min-Heap: Merah P1 > Kuning P2 > Hijau P3)
  const igdQueue = useMemo(() => {
    const pq = new CustomPriorityQueue<{ priority: number; seq: number; rec: PatientRecord }>();
    hospitalPatients.forEach((p, idx) => {
      if (p.stage === "IGD") {
        pq.enqueue({ priority: p.priorityRank, seq: idx, rec: p });
      }
    });
    const ordered: PatientRecord[] = [];
    while (pq.size() > 0) {
      const next = pq.dequeue();
      if (next) ordered.push(next.rec);
    }
    return ordered;
  }, [hospitalPatients]);

  const icuPatients = useMemo(
    () => hospitalPatients.filter((p) => p.stage === "ICU"),
    [hospitalPatients]
  );

  // Ordered directly via manual CustomQueue (FIFO)
  const pharmacyQueue = useMemo(() => {
    const q = new CustomQueue<PatientRecord>();
    hospitalPatients.forEach((p) => {
      if (p.stage === "Farmasi") q.enqueue(p);
    });
    return q.toArray();
  }, [hospitalPatients]);

  const archivedPatients = useMemo(
    () => hospitalPatients.filter((p) => p.stage === "Dipulangkan" || p.stage === "Dirujuk"),
    [hospitalPatients]
  );

  // Hospitals that currently have active IGD or ICU patients (for quick jump helper)
  const busyHospital = useMemo(() => {
    return hospitalsOnly.find(
      (h) =>
        h.id !== selectedHospital.id &&
        patients.some((p) => p.hospitalId === h.id && (p.stage === "IGD" || p.stage === "ICU"))
    );
  }, [hospitalsOnly, patients, selectedHospital.id]);

  const freeBedsCount = Math.max(0, selectedHospital.icuTotal - icuPatients.length);
  const bedAvailable = freeBedsCount > 0;
  const rsBloodLow = selectedHospital.bloodStockBags < 6;
  const availableBedCodes = useMemo(() => {
    const codes: string[] = [];
    for (let i = icuPatients.length; i < selectedHospital.icuTotal; i++) {
      codes.push(`ICU-${String(i + 1).padStart(2, "0")}`);
    }
    return codes;
  }, [icuPatients.length, selectedHospital.icuTotal]);

  return (
    <div className="space-y-5">
      {/* CLINICAL FACILITY COMMAND HEADER */}
      <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-200/70 space-y-4">
        {/* Top Row: Selected Hospital Identity + Live Telemetry Pills + Map Shortcut */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0F4C81] to-[#1B84F2] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate">
                  {selectedHospital.name}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[10.5px] font-semibold text-slate-600">
                  <MapPin className="w-3 h-3 text-[#1B84F2]" />
                  {selectedHospital.district}
                </span>
              </div>

              {/* Compact Clinical Status Chips */}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    bedAvailable
                      ? "bg-emerald-50/80 text-emerald-700 border-emerald-200/80"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  <Bed className="w-3.5 h-3.5" />
                  {bedAvailable
                    ? `Bed ICU Tersedia: ${freeBedsCount} dari ${selectedHospital.icuTotal}`
                    : "Bed ICU Penuh (Rujuk Alternatif)"}
                </span>

                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border bg-slate-50 text-slate-700 border-slate-200/80">
                  <Activity className="w-3.5 h-3.5 text-[#1B84F2]" />
                  Kapasitas IGD: {igdQueue.length}/{currentIgdCap} slot
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    rsBloodLow
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-sky-50/90 text-[#0F4C81] border-sky-200/80"
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                  Stok Darah RS: {selectedHospital.bloodStockBags} kantong (
                  {rsBloodLow ? "Menipis" : "Aman"})
                </span>
              </div>

              {/* Active Hospital Service & Facility Tags */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {currentFacilitiesList.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-[#F4F8FD] border border-slate-200/75 text-[10.5px] font-semibold text-slate-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
            {canManageFacilities && (
              <button
                type="button"
                onClick={() => setShowAdminFacilityMgr((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  showAdminFacilityMgr
                    ? "bg-[#0F2942] text-white border-[#0F2942]"
                    : "bg-white text-[#0F4C81] border-sky-200 hover:bg-[#EEF6FF]"
                }`}
              >
                <Plus className="w-4 h-4" />
                Kelola Fasilitas RS
              </button>
            )}

            <button
              type="button"
              onClick={onGoTo3DMap}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#EEF6FF] text-[#0F4C81] hover:bg-[#DCEEFF] border border-sky-200/70 transition cursor-pointer"
            >
              <MapIcon className="w-4 h-4 text-[#1B84F2]" />
              Pantau di Peta 3D
            </button>
          </div>
        </div>

        {/* SUPER ADMIN: KELOLA FASILITAS, KAPASITAS ICU/IGD, & TAMBAH RS BARU */}
        {canManageFacilities && showAdminFacilityMgr && onUpdateHospitalCapacity && (
          <div className="rounded-2xl bg-[#F8FBFF] border border-sky-200/80 p-4 space-y-4 animate-tab-enter">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-100">
              <div>
                <h3 className="text-xs sm:text-sm font-extrabold text-[#0B3960]">
                  Manajemen Fasilitas &amp; Kapasitas · {selectedHospital.shortName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Khusus Super Admin: atur jumlah bed ICU, slot IGD, layanan RS, atau tambah RS baru.
                </p>
              </div>
              {onAddNewHospital && (
                <button
                  type="button"
                  onClick={() => setShowAddRsForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#0F4C81] hover:bg-[#0B3960] text-white transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showAddRsForm ? "Tutup Form RS Baru" : "Tambah RS Baru"}
                </button>
              )}
            </div>

            {/* Capacity Steppers (ICU & IGD) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white rounded-xl p-3 border border-slate-200/80 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold text-slate-900">Kapasitas Bed ICU</p>
                  <p className="text-[10.5px] text-slate-500">
                    Terpakai {icuPatients.length} · Tersedia {freeBedsCount}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHospitalCapacity(selectedHospital.id, {
                        icuTotal: Math.max(Math.max(1, icuPatients.length), selectedHospital.icuTotal - 1),
                      })
                    }
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 font-extrabold text-slate-700 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-extrabold text-[#0B3960] tabular-nums">
                    {selectedHospital.icuTotal}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHospitalCapacity(selectedHospital.id, {
                        icuTotal: Math.min(30, selectedHospital.icuTotal + 1),
                      })
                    }
                    className="w-7 h-7 rounded-lg bg-[#EEF6FF] hover:bg-sky-100 font-extrabold text-[#0F4C81] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl p-3 border border-slate-200/80 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold text-slate-900">Kapasitas Ruang IGD</p>
                  <p className="text-[10.5px] text-slate-500">
                    Antrean aktif {igdQueue.length} · Maksimal {currentIgdCap} slot
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHospitalCapacity(selectedHospital.id, {
                        igdCapacity: Math.max(2, currentIgdCap - 1),
                      })
                    }
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 font-extrabold text-slate-700 cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-extrabold text-[#0B3960] tabular-nums">
                    {currentIgdCap}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateHospitalCapacity(selectedHospital.id, {
                        igdCapacity: Math.min(40, currentIgdCap + 1),
                      })
                    }
                    className="w-7 h-7 rounded-lg bg-[#EEF6FF] hover:bg-sky-100 font-extrabold text-[#0F4C81] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Facility Tags Editor */}
            <div className="bg-white rounded-xl p-3.5 border border-slate-200/80 space-y-2.5">
              <p className="text-xs font-extrabold text-slate-800">
                Fasilitas &amp; Layanan Aktif ({currentFacilitiesList.length})
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                {currentFacilitiesList.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF6FF] border border-sky-200 text-[11px] font-bold text-[#0F4C81]"
                  >
                    {tag}
                    {currentFacilitiesList.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHospitalCapacity(selectedHospital.id, {
                            facilitiesList: currentFacilitiesList.filter((t) => t !== tag),
                          })
                        }
                        aria-label={`Hapus fasilitas ${tag}`}
                        className="text-sky-600 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              {/* Quick Preset Facility Pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {PRESET_FACILITY_TAGS.filter((t) => !currentFacilitiesList.includes(t)).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onUpdateHospitalCapacity(selectedHospital.id, {
                          facilitiesList: [...currentFacilitiesList, preset],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 hover:bg-sky-50 border border-dashed border-slate-300 text-[10.5px] font-semibold text-slate-600 hover:text-[#0F4C81] transition cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                      {preset}
                    </button>
                  )
                )}
              </div>

              {/* Custom Facility Input */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  value={newFacilityTag}
                  onChange={(e) => setNewFacilityTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const clean = newFacilityTag.trim();
                      if (!clean || currentFacilitiesList.includes(clean)) return;
                      onUpdateHospitalCapacity(selectedHospital.id, {
                        facilitiesList: [...currentFacilitiesList, clean],
                      });
                      setNewFacilityTag("");
                    }
                  }}
                  placeholder="Tambah fasilitas kustom (misal: Cath Lab Jantung, MRI 3T)..."
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newFacilityTag.trim();
                    if (!clean || currentFacilitiesList.includes(clean)) return;
                    onUpdateHospitalCapacity(selectedHospital.id, {
                      facilitiesList: [...currentFacilitiesList, clean],
                    });
                    setNewFacilityTag("");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F2942] hover:bg-[#1B4973] text-white text-[11px] font-bold transition cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah
                </button>
              </div>
            </div>

            {/* Add New Hospital Form (Optional Toggle) */}
            {showAddRsForm && onAddNewHospital && (
              <div className="bg-white rounded-xl p-4 border border-sky-200 space-y-3">
                <p className="text-xs font-extrabold text-[#0B3960]">
                  Tambah Rumah Sakit Baru ke Jaringan Surabaya
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <input
                    value={newRsName}
                    onChange={(e) => setNewRsName(e.target.value)}
                    placeholder="Nama Lengkap RS (mis: RS Gotong Royong)"
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                  />
                  <input
                    value={newRsShortName}
                    onChange={(e) => setNewRsShortName(e.target.value)}
                    placeholder="Nama Singkat (mis: RS Gotong Royong)"
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                  />
                  <select
                    value={newRsRegion}
                    onChange={(e) => setNewRsRegion(e.target.value as SurabayaRegion)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    {(["Pusat", "Timur", "Selatan", "Barat", "Utara"] as SurabayaRegion[]).map(
                      (r) => (
                        <option key={r} value={r}>
                          Surabaya {r}
                        </option>
                      )
                    )}
                  </select>
                  <input
                    value={newRsDistrict}
                    onChange={(e) => setNewRsDistrict(e.target.value)}
                    placeholder="Kecamatan (mis: Sukolilo)"
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                  />
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-[11px] font-semibold text-slate-500">Bed ICU</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={newRsIcu}
                      onChange={(e) => setNewRsIcu(e.target.value)}
                      className="w-12 text-right font-extrabold text-slate-900 bg-transparent focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-[11px] font-semibold text-slate-500">Slot IGD</span>
                    <input
                      type="number"
                      min={2}
                      max={40}
                      value={newRsIgd}
                      onChange={(e) => setNewRsIgd(e.target.value)}
                      className="w-12 text-right font-extrabold text-slate-900 bg-transparent focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50">
                    <span className="text-[11px] font-semibold text-slate-500">Darah (ktg)</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={newRsBlood}
                      onChange={(e) => setNewRsBlood(e.target.value)}
                      className="w-12 text-right font-extrabold text-slate-900 bg-transparent focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!newRsName.trim()) return;
                      onAddNewHospital({
                        name: newRsName.trim(),
                        shortName: newRsShortName.trim() || newRsName.trim().slice(0, 18),
                        region: newRsRegion,
                        district: `${newRsDistrict.trim() || "Kota"}, Surabaya ${newRsRegion}`,
                        icuTotal: Math.min(30, Math.max(1, Number(newRsIcu) || 5)),
                        igdCapacity: Math.min(40, Math.max(2, Number(newRsIgd) || 10)),
                        bloodStockBags: Math.min(50, Math.max(0, Number(newRsBlood) || 6)),
                        facilitiesList: [...DEFAULT_RS_FACILITIES],
                      });
                      setNewRsName("");
                      setNewRsShortName("");
                      setNewRsDistrict("");
                      setShowAddRsForm(false);
                    }}
                    disabled={!newRsName.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-40"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Simpan Rumah Sakit Baru
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Compact Region Filter + Horizontal Scrollable Hospital Ribbon (Zero bulky 3-row wall!) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {REGION_FILTERS.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                    regionFilter === reg
                      ? "bg-[#0F4C81] text-white shadow-xs"
                      : "bg-slate-100/90 text-slate-600 hover:bg-sky-50 hover:text-[#0F4C81]"
                  }`}
                >
                  {reg === "Semua" ? `Semua (${hospitalsOnly.length} RS)` : `Surabaya ${reg}`}
                </button>
              ))}
            </div>
            <span className="hidden sm:inline text-[11px] font-medium text-slate-400">
              Geser untuk memilih rumah sakit rujukan
            </span>
          </div>

          <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {visibleHospitals.map((rs) => {
              const active = rs.id === selectedHospital.id;
              const rsIgdCount = patients.filter(
                (p) => p.hospitalId === rs.id && p.stage === "IGD"
              ).length;
              const rsIcuUsed = patients.filter(
                (p) => p.hospitalId === rs.id && p.stage === "ICU"
              ).length;
              const hasActivePatients = rsIgdCount > 0 || rsIcuUsed > 0;
              const loadPct = Math.round((rsIcuUsed / Math.max(1, rs.icuTotal)) * 100);

              return (
                <button
                  key={rs.id}
                  type="button"
                  onClick={() => onSelectHospital(rs.id)}
                  className={`group min-w-[168px] max-w-[195px] p-3 rounded-xl text-left border transition-all duration-200 cursor-pointer shrink-0 flex flex-col justify-between gap-2 ${
                    active
                      ? "bg-[#0F2942] text-white border-[#0F2942] shadow-md shadow-sky-950/15"
                      : "bg-[#F8FBFF] text-slate-700 border-slate-200/80 hover:border-[#1B84F2]/50 hover:bg-white hover:-translate-y-0.5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-extrabold leading-snug truncate">
                      {rs.shortName}
                    </span>
                    <span
                      title={hasActivePatients ? "Ada pasien aktif" : "Kondisi lengang"}
                      className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                        rsIcuUsed >= rs.icuTotal
                          ? "bg-rose-500"
                          : hasActivePatients
                            ? "bg-sky-400 animate-pulse"
                            : active
                              ? "bg-emerald-400"
                              : "bg-emerald-500/70"
                      }`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div
                      className={`flex items-center justify-between text-[10.5px] font-semibold ${
                        active ? "text-sky-100/90" : "text-slate-500"
                      }`}
                    >
                      <span>IGD {rsIgdCount}</span>
                      <span>
                        ICU {rsIcuUsed}/{rs.icuTotal}
                      </span>
                    </div>
                    <div
                      className={`h-1 w-full rounded-full overflow-hidden ${
                        active ? "bg-white/15" : "bg-slate-200/80"
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          loadPct >= 80
                            ? "bg-rose-400"
                            : active
                              ? "bg-cyan-300"
                              : "bg-[#1B84F2]"
                        }`}
                        style={{ width: `${Math.max(loadPct > 0 ? 14 : 0, loadPct)}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Elevated Clinical Stage Stepper */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#F3F7FC] border border-slate-200/70">
          <button
            type="button"
            onClick={() => setSubTab("igd")}
            className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
              subTab === "igd"
                ? "bg-white text-[#0F2942] shadow-sm ring-1 ring-slate-200/80"
                : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Activity
                className={`w-4 h-4 ${subTab === "igd" ? "text-[#1B84F2]" : "text-slate-400"}`}
              />
              <span>Antrean IGD &amp; Triase</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                subTab === "igd"
                  ? "bg-[#EEF6FF] text-[#0F4C81]"
                  : "bg-slate-200/70 text-slate-600"
              }`}
            >
              {igdQueue.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("icu")}
            className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
              subTab === "icu"
                ? "bg-white text-[#0F2942] shadow-sm ring-1 ring-slate-200/80"
                : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <HeartPulse
                className={`w-4 h-4 ${subTab === "icu" ? "text-[#1B84F2]" : "text-slate-400"}`}
              />
              <span>Monitoring ICU &amp; Darah</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                subTab === "icu"
                  ? "bg-[#EEF6FF] text-[#0F4C81]"
                  : "bg-slate-200/70 text-slate-600"
              }`}
            >
              {icuPatients.length}/{selectedHospital.icuTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("pharmacy")}
            className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
              subTab === "pharmacy"
                ? "bg-white text-[#0F2942] shadow-sm ring-1 ring-slate-200/80"
                : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Pill
                className={`w-4 h-4 ${subTab === "pharmacy" ? "text-[#1B84F2]" : "text-slate-400"}`}
              />
              <span>Farmasi &amp; Surat Medis</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                subTab === "pharmacy"
                  ? "bg-[#EEF6FF] text-[#0F4C81]"
                  : "bg-slate-200/70 text-slate-600"
              }`}
            >
              {pharmacyQueue.length}
            </span>
          </button>
        </div>

        {/* Real-Time Patient Search Filter (Name / RM / Diagnosis / Blood Type) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={patientQuery}
              onChange={(e) => setPatientQuery(e.target.value)}
              placeholder="Cari pasien di RS ini (nama, No. RM, diagnosa, gol. darah)..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F8FBFF] border border-slate-200/80 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
            />
            {patientQuery && (
              <button
                type="button"
                onClick={() => setPatientQuery("")}
                aria-label="Hapus pencarian pasien"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {patientQuery.trim() && (
            <span className="text-[11px] font-bold text-[#0F4C81] bg-[#EEF6FF] px-2.5 py-1 rounded-full">
              Ditemukan {hospitalPatients.length} pasien
            </span>
          )}
        </div>
      </section>

      {/* STEP 1: ANTREAN IGD, TRIASE & KEPUTUSAN BED */}
      {subTab === "igd" && (
        <section key="tab-igd" className="space-y-3.5 animate-tab-enter">
          {igdQueue.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 sm:p-10 text-center border border-slate-200/70 shadow-soft space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EEF6FF] text-[#1B84F2] flex items-center justify-center mx-auto">
                <Activity className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Antrean IGD {selectedHospital.shortName} Sedang Lengang
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Belum ada pasien menunggu di ruang triase IGD saat ini. Pasien baru akan muncul
                  otomatis dari pendaftaran warga atau aktivitas peta Surabaya.
                </p>
              </div>
              {busyHospital && (
                <button
                  type="button"
                  onClick={() => onSelectHospital(busyHospital.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EEF6FF] hover:bg-sky-100 text-xs font-bold text-[#0F4C81] transition cursor-pointer"
                >
                  Lihat Pasien Aktif di {busyHospital.shortName}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            igdQueue.map((patient, index) => {
              const triageAccent =
                patient.triage === "Merah"
                  ? {
                      bar: "bg-rose-500",
                      pill: "bg-rose-50 text-rose-700 border-rose-200",
                      avatar: "bg-rose-100 text-rose-700",
                    }
                  : patient.triage === "Kuning"
                    ? {
                        bar: "bg-amber-400",
                        pill: "bg-amber-50 text-amber-800 border-amber-200",
                        avatar: "bg-amber-100 text-amber-800",
                      }
                    : {
                        bar: "bg-emerald-500",
                        pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
                        avatar: "bg-emerald-100 text-emerald-700",
                      };

              return (
                <article
                  key={patient.id}
                  className="relative bg-white rounded-2xl shadow-soft border border-slate-200/75 hover:border-[#1B84F2]/40 transition-all duration-200 overflow-hidden"
                >
                  {/* Clinical Triage Left Accent Rail */}
                  <div className={`absolute inset-y-0 left-0 w-1.5 ${triageAccent.bar}`} />

                  <div className="pl-5 pr-4 py-4 sm:pl-6 sm:pr-5 sm:py-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-11 h-11 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5 ${triageAccent.avatar}`}
                      >
                        {getInitials(patient.name)}
                      </div>

                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-extrabold">
                            Antrean #{index + 1}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${triageAccent.pill}`}
                          >
                            Triase {patient.triage} (P{patient.priorityRank})
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[11px] font-bold">
                            Gol. {patient.bloodType}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                              bedAvailable
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {bedAvailable
                              ? `Bed Tersedia (${freeBedsCount})`
                              : "Bed Penuh, Perlu Rujukan"}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">{patient.id}</span>
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                            {patient.name}
                            <span className="text-xs font-medium text-slate-500 ml-2">
                              {patient.age} th · {patient.gender === "L" ? "Laki-laki" : "Perempuan"}{" "}
                              · {patient.nikMasked}
                            </span>
                          </h3>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            <span className="font-bold text-slate-800">{patient.diagnosis}</span>
                            <span className="text-slate-400 mx-1.5">·</span>
                            <span className="text-slate-500">{patient.complaint}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600 pt-0.5">
                          <span className="inline-flex items-center gap-1.5 bg-[#F8FBFF] px-2.5 py-1 rounded-lg border border-slate-200/70">
                            <Activity className="w-3.5 h-3.5 text-[#1B84F2]" />
                            TD {patient.vitals.bp} mmHg
                          </span>
                          <span className="inline-flex items-center gap-1.5 bg-[#F8FBFF] px-2.5 py-1 rounded-lg border border-slate-200/70">
                            <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                            Nadi {patient.vitals.hr} bpm
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                              patient.vitals.spo2 < 95
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-[#F8FBFF] border-slate-200/70"
                            }`}
                          >
                            <Spo2Icon className="w-3.5 h-3.5" />
                            SpO2 {patient.vitals.spo2}%
                          </span>
                          <span className="inline-flex items-center gap-1.5 bg-[#F8FBFF] px-2.5 py-1 rounded-lg border border-slate-200/70">
                            <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                            {patient.vitals.temp}°C
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-100">
                      {bedAvailable && (
                        <button
                          type="button"
                          onClick={() => onAdmitToIcu(patient.id)}
                          disabled={!canOperateHospital}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1B84F2] text-white hover:bg-[#136FD3] shadow-xs transition cursor-pointer disabled:opacity-40"
                        >
                          <Bed className="w-3.5 h-3.5" />
                          Tempatkan di ICU
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onReferPatient(patient.id)}
                        disabled={!canOperateHospital}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-40 ${
                          bedAvailable
                            ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                            : "bg-rose-600 text-white border-rose-600 hover:bg-rose-700"
                        }`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        {bedAvailable ? "Rujuk RS Lain" : "Penuh, Rujuk RS Lain"}
                      </button>

                      <button
                        type="button"
                        onClick={() => onMoveToPharmacy(patient.id)}
                        disabled={!canOperateHospital}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-40"
                      >
                        <Pill className="w-3.5 h-3.5" />
                        Rawat Jalan
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* STEP 2: MONITORING ICU & KEBUTUHAN DARAH (Structured Clinical Cards + Custom Blood Panel + Ready Beds) */}
      {subTab === "icu" && (
        <div key="tab-icu" className="space-y-5 animate-tab-enter">
          {/* CUSTOM HOSPITAL BLOOD MANAGEMENT BAR FOR NAKES */}
          {canOperateHospital && (
            <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/75 shadow-soft space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200/70 flex items-center justify-center shrink-0">
                    <Droplets className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      Kelola &amp; Tambah Darah RS (Custom)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Tambah stok bank darah internal {selectedHospital.shortName} atau minta kirim
                      jumlah custom dari UDD PMI.
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200/70 text-[11px] font-extrabold text-rose-700 tabular-nums">
                  Stok Saat Ini: {selectedHospital.bloodStockBags} kantong
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {/* Blood Type Pills */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70">
                  {BLOOD_TYPES.map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setCustomBloodType(bt)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                        customBloodType === bt
                          ? "bg-[#0F2942] text-white shadow-2xs"
                          : "text-slate-600 hover:bg-white hover:text-slate-900"
                      }`}
                    >
                      {bt}
                    </button>
                  ))}
                </div>

                {/* Custom Bag Count Input + Quick Presets */}
                <div className="flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F8FBFF] border border-slate-200 text-xs font-bold text-slate-700">
                    <span className="text-[11px] text-slate-500">Jumlah:</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={customBloodBags}
                      onChange={(e) => setCustomBloodBags(e.target.value)}
                      aria-label="Jumlah kantong darah custom"
                      className="w-12 text-center font-extrabold text-slate-900 bg-white border border-slate-200 rounded-md py-0.5 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/30"
                    />
                    <span className="text-[11px] text-slate-500">ktg</span>
                  </label>
                  <div className="hidden sm:flex items-center gap-1">
                    {[1, 2, 5, 10].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCustomBloodBags(String(preset))}
                        className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                          parsedCustomBags === preset
                            ? "bg-sky-50 border-sky-300 text-[#0F4C81]"
                            : "bg-white border-slate-200 text-slate-500 hover:border-slate-300"
                        }`}
                      >
                        +{preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                  <button
                    type="button"
                    onClick={() =>
                      onAddHospitalBloodCustom(
                        selectedHospital.id,
                        customBloodType,
                        parsedCustomBags
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0F4C81] hover:bg-[#0B3960] text-white shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah {parsedCustomBags} Ktg ({customBloodType}) ke RS
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onRequestHospitalBloodCustom(
                        selectedHospital.id,
                        customBloodType,
                        parsedCustomBags
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    Minta Kirim PMI
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ACTIVE MONITORED ICU PATIENT CARDS (Full-width when 1 patient, 2-column grid when 2+) */}
          {icuPatients.length > 0 ? (
            <section
              className={
                icuPatients.length === 1
                  ? "grid grid-cols-1 gap-4 items-start"
                  : "grid grid-cols-1 xl:grid-cols-2 gap-4 items-start"
              }
            >
              {icuPatients.map((occupant, idx) => {
                const bedCode = occupant.bedCode ?? `ICU-${String(idx + 1).padStart(2, "0")}`;
                const bloodInsufficient = occupant.needsBlood || rsBloodLow;
                const lowSpo2 = occupant.vitals.spo2 < 95;
                const highTemp = occupant.vitals.temp >= 38;
                const highHr = occupant.vitals.hr >= 110;
                const isCritical = bloodInsufficient || lowSpo2;

                return (
                  <article
                    key={occupant.id}
                    className={`relative bg-white rounded-2xl shadow-soft border transition-all duration-200 hover:shadow-md overflow-hidden ${
                      isCritical ? "border-rose-200/90" : "border-slate-200/80"
                    }`}
                  >
                    {/* Clinical Priority Left Accent Strip */}
                    <div
                      className={`absolute inset-y-0 left-0 w-1.5 ${
                        isCritical
                          ? "bg-gradient-to-b from-rose-500 to-rose-400"
                          : occupant.dischargeEligible
                            ? "bg-gradient-to-b from-emerald-500 to-teal-400"
                            : "bg-gradient-to-b from-[#0F4C81] to-[#1B84F2]"
                      }`}
                    />

                    <div className="pl-5 pr-4 py-5 sm:pl-6 sm:pr-5 space-y-4">
                      {/* Patient Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                              isCritical
                                ? "bg-rose-100 text-rose-700"
                                : occupant.dischargeEligible
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-[#EEF6FF] text-[#0F4C81]"
                            }`}
                          >
                            {getInitials(occupant.name)}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-[#0F2942] text-white text-[10.5px] font-extrabold tracking-wide">
                                {bedCode}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/70 text-[10.5px] font-bold">
                                Gol. {occupant.bloodType}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400">
                                {occupant.id}
                              </span>
                            </div>

                            <h3 className="text-base font-extrabold text-slate-900 mt-1.5 leading-snug">
                              {occupant.name}{" "}
                              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                                ({occupant.age} th · {occupant.gender === "L" ? "L" : "P"})
                              </span>
                            </h3>
                            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                              {occupant.diagnosis}
                            </p>
                          </div>
                        </div>

                        {/* Live Pulsing Clinical Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                            occupant.dischargeEligible
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                              : isCritical
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-[#EEF6FF] text-[#0F4C81] border border-sky-200/80"
                          }`}
                        >
                          <span className="relative flex h-2 w-2">
                            <span
                              className={`animate-pulse-ring absolute inline-flex h-full w-full rounded-full ${
                                occupant.dischargeEligible
                                  ? "bg-emerald-400"
                                  : isCritical
                                    ? "bg-rose-400"
                                    : "bg-sky-400"
                              }`}
                            />
                            <span
                              className={`relative inline-flex rounded-full h-2 w-2 ${
                                occupant.dischargeEligible
                                  ? "bg-emerald-500"
                                  : isCritical
                                    ? "bg-rose-500"
                                    : "bg-[#1B84F2]"
                              }`}
                            />
                          </span>
                          {occupant.dischargeEligible
                            ? "Stabil"
                            : isCritical
                              ? "Perlu Perhatian"
                              : "Monitoring Aktif"}
                        </span>
                      </div>

                      {/* Medical Telemetry Vitals Grid (4 Individual Crisp Cards) */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="rounded-xl bg-[#F8FBFF] border border-slate-200/75 p-2.5 space-y-1">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span>Tensi</span>
                            <Activity className="w-3.5 h-3.5 text-[#1B84F2]" />
                          </div>
                          <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                            {occupant.vitals.bp}
                          </p>
                          <span className="text-[10px] text-slate-400 font-medium block">mmHg</span>
                        </div>

                        <div
                          className={`rounded-xl border p-2.5 space-y-1 ${
                            highHr
                              ? "bg-amber-50/60 border-amber-200/80"
                              : "bg-[#F8FBFF] border-slate-200/75"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span>Nadi</span>
                            <HeartPulse
                              className={`w-3.5 h-3.5 ${highHr ? "text-amber-600" : "text-rose-500"}`}
                            />
                          </div>
                          <p
                            className={`text-sm font-extrabold tabular-nums ${
                              highHr ? "text-amber-700" : "text-slate-900"
                            }`}
                          >
                            {occupant.vitals.hr}
                          </p>
                          <span className="text-[10px] text-slate-400 font-medium block">bpm</span>
                        </div>

                        <div
                          className={`rounded-xl border p-2.5 space-y-1 ${
                            lowSpo2
                              ? "bg-rose-50/80 border-rose-200"
                              : "bg-[#F8FBFF] border-slate-200/75"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span>SpO2</span>
                            <Spo2Icon
                              className={`w-3.5 h-3.5 ${lowSpo2 ? "text-rose-600" : "text-emerald-500"}`}
                            />
                          </div>
                          <p
                            className={`text-sm font-extrabold tabular-nums ${
                              lowSpo2 ? "text-rose-600" : "text-emerald-700"
                            }`}
                          >
                            {occupant.vitals.spo2}%
                          </p>
                          <span
                            className={`text-[10px] font-semibold block ${
                              lowSpo2 ? "text-rose-600" : "text-slate-400"
                            }`}
                          >
                            {lowSpo2 ? "Rendah" : "Normal"}
                          </span>
                        </div>

                        <div
                          className={`rounded-xl border p-2.5 space-y-1 ${
                            highTemp
                              ? "bg-amber-50/60 border-amber-200/80"
                              : "bg-[#F8FBFF] border-slate-200/75"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <span>Suhu</span>
                            <Thermometer
                              className={`w-3.5 h-3.5 ${highTemp ? "text-amber-600" : "text-sky-500"}`}
                            />
                          </div>
                          <p
                            className={`text-sm font-extrabold tabular-nums ${
                              highTemp ? "text-amber-700" : "text-slate-900"
                            }`}
                          >
                            {occupant.vitals.temp}°C
                          </p>
                          <span
                            className={`text-[10px] font-semibold block ${
                              highTemp ? "text-amber-600" : "text-slate-400"
                            }`}
                          >
                            {highTemp ? "Demam" : "Normal"}
                          </span>
                        </div>
                      </div>

                      {/* Blood Supply & PMI Dispatch Callout */}
                      {bloodInsufficient ? (
                        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl bg-rose-50/90 border border-rose-200">
                          <div className="flex items-center gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                            <div className="text-xs leading-snug">
                              <p className="font-bold text-rose-800">
                                Kebutuhan Transfusi Gol. {occupant.bloodType}
                              </p>
                              <p className="text-[11px] text-rose-600/90">
                                Segera ajukan pengiriman dari UDD PMI Embong Ploso
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <input
                              type="number"
                              min={1}
                              max={20}
                              value={patientBloodBags[occupant.id] ?? "2"}
                              onChange={(e) =>
                                setPatientBloodBags((prev) => ({
                                  ...prev,
                                  [occupant.id]: e.target.value,
                                }))
                              }
                              aria-label="Jumlah kantong permintaan PMI"
                              className="w-12 px-1.5 py-1.5 rounded-lg bg-white border border-rose-200 text-center text-xs font-extrabold text-rose-800 focus:outline-none focus:ring-2 focus:ring-rose-300"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const reqBags = Math.min(
                                  20,
                                  Math.max(1, Number(patientBloodBags[occupant.id]) || 2)
                                );
                                onRequestBloodForPatient(occupant, occupant.bloodType, reqBags);
                                onGoTo3DMap();
                              }}
                              disabled={!canOperateHospital && !canOperatePmi}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold shadow-xs transition cursor-pointer disabled:opacity-40 shrink-0"
                            >
                              <Droplets className="w-3.5 h-3.5" />
                              Minta {Math.min(20, Math.max(1, Number(patientBloodBags[occupant.id]) || 2))} Ktg ke PMI
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50/75 border border-emerald-200/80 text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            Cadangan darah rumah sakit mencukupi untuk perawatan lanjutan
                          </span>
                        </div>
                      )}

                      {/* Clinical Care Pathway Timeline (Clean Clinical Language, Real DLL Underneath) */}
                      <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold text-slate-700">
                            Riwayat Tindakan Klinis
                          </span>
                          <span className="text-[10.5px] font-semibold text-slate-400">
                            {occupant.carePathway.length} tahap tercatat
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {occupant.carePathway.map((step, sIdx) => (
                            <div key={`${step}-${sIdx}`} className="inline-flex items-center gap-1">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200/90 text-[11px] font-semibold text-slate-700 shadow-2xs">
                                <span className="w-4 h-4 rounded-full bg-[#EEF6FF] text-[#0F4C81] text-[9.5px] font-extrabold flex items-center justify-center shrink-0">
                                  {sIdx + 1}
                                </span>
                                <span>{step}</span>
                                {canOperateHospital && occupant.carePathway.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveCarePathwayStep(occupant.id, sIdx)}
                                    title="Hapus tahap tindakan"
                                    aria-label={`Hapus tahap ${step}`}
                                    className="text-slate-400 hover:text-rose-500 transition cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </span>
                              {sIdx < occupant.carePathway.length - 1 && (
                                <ChevronRight className="w-3 h-3 text-slate-300 shrink-0" />
                              )}
                            </div>
                          ))}
                        </div>

                        {canOperateHospital && (
                          <div className="flex items-center gap-2 pt-0.5">
                            <input
                              value={pathwayDrafts[occupant.id] ?? ""}
                              onChange={(e) =>
                                setPathwayDrafts((prev) => ({
                                  ...prev,
                                  [occupant.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  const txt = (pathwayDrafts[occupant.id] ?? "").trim();
                                  if (!txt) return;
                                  onAddCarePathwayStep(occupant.id, txt);
                                  setPathwayDrafts((prev) => ({ ...prev, [occupant.id]: "" }));
                                }
                              }}
                              placeholder="Catat tindakan baru (misal: Cek Lab Darah)..."
                              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/25 focus:border-[#1B84F2] transition"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const txt = (pathwayDrafts[occupant.id] ?? "").trim();
                                if (!txt) return;
                                onAddCarePathwayStep(occupant.id, txt);
                                setPathwayDrafts((prev) => ({ ...prev, [occupant.id]: "" }));
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F2942] hover:bg-[#1B4973] text-white text-[11px] font-bold transition cursor-pointer shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Catat
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Clinical Action Footer */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleDischargeEligibility(occupant.id)}
                            disabled={!canOperateHospital}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer disabled:opacity-40 ${
                              occupant.dischargeEligible
                                ? "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                            }`}
                          >
                            {occupant.dischargeEligible ? "Batalkan Status Stabil" : "Tandai Stabil"}
                          </button>

                          <button
                            type="button"
                            onClick={() => onMoveToPharmacy(occupant.id)}
                            disabled={!canOperateHospital}
                            className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#EEF6FF] text-[#0F4C81] border border-sky-200/80 hover:bg-sky-100 transition cursor-pointer disabled:opacity-40"
                          >
                            Kirim ke Farmasi
                          </button>

                          <button
                            type="button"
                            onClick={() => onReferPatient(occupant.id)}
                            disabled={!canOperateHospital}
                            className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition cursor-pointer disabled:opacity-40"
                          >
                            Rujuk RS Lain
                          </button>
                        </div>

                        {occupant.dischargeEligible && (
                          <button
                            type="button"
                            onClick={() => {
                              onCompleteDischarge(occupant.id);
                              onOpenLetter(occupant, "discharge");
                            }}
                            disabled={!canOperateHospital}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer disabled:opacity-40"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Pulangkan &amp; Surat
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <section className="bg-white rounded-2xl p-8 text-center border border-slate-200/70 shadow-soft space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Bed className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Seluruh {selectedHospital.icuTotal} Bed ICU di {selectedHospital.shortName} Tersedia
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Belum ada pasien rawat intensif saat ini. Tempatkan pasien dari tab Antrean IGD
                  atau pantau rumah sakit lain yang sedang menerima pasien.
                </p>
              </div>
              {busyHospital && (
                <button
                  type="button"
                  onClick={() => onSelectHospital(busyHospital.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EEF6FF] hover:bg-sky-100 text-xs font-bold text-[#0F4C81] transition cursor-pointer"
                >
                  Lihat Monitoring di {busyHospital.shortName}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </section>
          )}

          {/* COMPACT READY-TO-USE BED SLOTS BAR (Eliminates awkward giant stretched dashed boxes!) */}
          {availableBedCodes.length > 0 && (
            <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-soft space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                    Unit Bed ICU Siap Pakai ({availableBedCodes.length} Bed)
                  </h3>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  Siap menerima pasien IGD atau rujukan antar-RS
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {availableBedCodes.map((code) => (
                  <div
                    key={code}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/45 px-3.5 py-3 flex items-center justify-between gap-2 transition hover:bg-emerald-50/80"
                  >
                    <div>
                      <span className="text-xs font-extrabold text-slate-900 block">{code}</span>
                      <span className="text-[10.5px] font-semibold text-emerald-700">
                        Siap Ditempati
                      </span>
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-white border border-emerald-200/70 text-emerald-600 flex items-center justify-center shrink-0">
                      <Bed className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* STEP 3: FARMASI & ARSIP SURAT MEDIS */}
      {subTab === "pharmacy" && (
        <div key="tab-pharmacy" className="grid grid-cols-1 xl:grid-cols-12 gap-5 animate-tab-enter">
          <section className="xl:col-span-7 bg-white rounded-2xl p-5 shadow-soft border border-slate-200/70 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Pill className="w-4 h-4 text-[#1B84F2]" />
                  Antrean Resep Farmasi ({pharmacyQueue.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Urutan layanan FIFO. Serahkan obat pasien lalu terbitkan surat izin pulang resmi.
                </p>
              </div>
            </div>

            {pharmacyQueue.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#F8FBFF] border border-slate-100 text-center space-y-1.5">
                <p className="text-xs font-bold text-slate-700">
                  Belum ada resep menunggu di {selectedHospital.shortName}
                </p>
                <p className="text-[11px] text-slate-400">
                  Pasien dari IGD atau ICU yang dialihkan ke farmasi akan muncul di sini.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pharmacyQueue.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl bg-[#F8FBFF] border border-sky-100 space-y-3 transition hover:border-sky-200"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#1B84F2] text-white text-[10px] font-extrabold">
                            Urutan #{idx + 1}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900">
                            {p.name}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">{p.id}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{p.diagnosis}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLetter(p, "prescription")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:border-sky-300 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Lihat Resep
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {p.prescription.map((med, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200/80 text-[11px] font-semibold text-slate-700"
                        >
                          {med}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onCompleteDischarge(p.id);
                        onOpenLetter(p, "discharge");
                      }}
                      disabled={!canOperateHospital}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Serahkan Obat &amp; Terbitkan Surat Pulang
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="xl:col-span-5 bg-white rounded-2xl p-5 shadow-soft border border-slate-200/70 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#1B84F2]" />
                Arsip Surat Pulang &amp; Rujukan ({archivedPatients.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih dokumen pasien untuk pratinjau resmi atau cetak PDF.
              </p>
            </div>

            {archivedPatients.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#F8FAFC] border border-slate-100 text-center space-y-1.5">
                <p className="text-xs font-bold text-slate-700">Arsip dokumen masih kosong</p>
                <p className="text-[11px] text-slate-400">
                  Surat izin pulang atau rujukan yang diterbitkan akan tersimpan otomatis di sini.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {archivedPatients.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 flex items-center justify-between gap-3 transition hover:border-sky-200"
                  >
                    <div className="min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                          p.stage === "Dipulangkan"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.stage}
                      </span>
                      <p className="text-xs font-extrabold text-slate-900 truncate mt-1">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {p.stage === "Dirujuk" && p.referredToHospitalName
                          ? `Dirujuk ke ${p.referredToHospitalName}`
                          : p.diagnosis}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenLetter(p, p.stage === "Dirujuk" ? "referral" : "discharge")
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-[#0F4C81] hover:bg-sky-50 shrink-0 transition cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Buka Surat
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
});

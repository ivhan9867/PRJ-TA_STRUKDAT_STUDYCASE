"use client";

import { memo, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bed,
  CheckCircle2,
  ClipboardList,
  Droplets,
  FileText,
  Map as MapIcon,
  Pill,
  Plus,
  Thermometer,
  X,
} from "lucide-react";
import { CustomPriorityQueue, CustomQueue } from "@/core/structures";
import { BloodStockItem, HospitalFacility, SurabayaRegion } from "@/data/surabayaSeed";
import { BloodGroup, PatientRecord, TriageLevel } from "@/data/patientRecords";
import { MedicalLetterType } from "./MedicalLetterModal";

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
  onSelectHospital: (id: string) => void;
  onAdmitToIcu: (patientId: string) => void;
  onMoveToPharmacy: (patientId: string) => void;
  onToggleDischargeEligibility: (patientId: string) => void;
  onCompleteDischarge: (patientId: string) => void;
  onReferPatient: (patientId: string) => void;
  onRequestBloodForPatient: (patient: PatientRecord, bloodType: BloodStockItem["type"]) => void;
  onAddCarePathwayStep: (patientId: string, stepText: string) => void;
  onRemoveCarePathwayStep: (patientId: string, stepIndex: number) => void;
  onOpenLetter: (patient: PatientRecord, type: MedicalLetterType) => void;
  onGoTo3DMap: () => void;
}

export const HospitalOperationsPanel = memo(function HospitalOperationsPanel({
  facilities,
  selectedHospital,
  patients,
  searchTerm = "",
  canOperateHospital,
  canOperatePmi,
  onSelectHospital,
  onAdmitToIcu,
  onMoveToPharmacy,
  onToggleDischargeEligibility,
  onCompleteDischarge,
  onReferPatient,
  onRequestBloodForPatient,
  onAddCarePathwayStep,
  onRemoveCarePathwayStep,
  onOpenLetter,
  onGoTo3DMap,
}: HospitalOperationsPanelProps) {
  const [subTab, setSubTab] = useState<"igd" | "icu" | "pharmacy">("igd");
  const [regionFilter, setRegionFilter] = useState<"Semua" | SurabayaRegion>("Semua");
  const [pathwayDrafts, setPathwayDrafts] = useState<Record<string, string>>({});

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

  const hospitalPatients = useMemo(
    () => patients.filter((p) => p.hospitalId === selectedHospital.id),
    [patients, selectedHospital.id]
  );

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

  const freeBedsCount = Math.max(0, selectedHospital.icuTotal - icuPatients.length);
  const bedAvailable = freeBedsCount > 0;
  const rsBloodLow = selectedHospital.bloodStockBags < 6;

  return (
    <div className="space-y-5">
      {/* Hospital Selector & Live Clinical Status Bar */}
      <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Dashboard Nakes — {selectedHospital.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedHospital.district} · Cek Bed:{" "}
              <strong className={bedAvailable ? "text-emerald-600" : "text-rose-600"}>
                {bedAvailable ? `Tersedia (${freeBedsCount}/${selectedHospital.icuTotal})` : "PENUH (Cari RS Alternatif)"}
              </strong>{" "}
              · Cek Stok Darah RS:{" "}
              <strong className={rsBloodLow ? "text-rose-600" : "text-sky-700"}>
                {selectedHospital.bloodStockBags} kantong ({rsBloodLow ? "Kurang" : "Cukup"})
              </strong>
            </p>
          </div>

          <button
            onClick={onGoTo3DMap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#EAF6FE] text-[#1A84BC] hover:bg-sky-100 transition cursor-pointer"
          >
            <MapIcon className="w-4 h-4" />
            Lihat Distribusi di Peta 3D
          </button>
        </div>

        {/* Surabaya 5-Region Filter + Compact Responsive Hospital Strip */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {REGION_FILTERS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                  regionFilter === reg
                    ? "bg-[#2B9FD9] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
                }`}
              >
                {reg === "Semua" ? `Semua (${hospitalsOnly.length} RS)` : `SBY ${reg}`}
              </button>
            ))}
          </div>

          <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            {visibleHospitals.map((rs) => {
              const active = rs.id === selectedHospital.id;
              const rsIgdCount = patients.filter(
                (p) => p.hospitalId === rs.id && p.stage === "IGD"
              ).length;
              const rsIcuUsed = patients.filter(
                (p) => p.hospitalId === rs.id && p.stage === "ICU"
              ).length;
              return (
                <button
                  key={rs.id}
                  onClick={() => onSelectHospital(rs.id)}
                  className={`min-w-[145px] sm:min-w-0 px-3 py-2 rounded-xl text-left border transition cursor-pointer shrink-0 sm:shrink ${
                    active
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-[#F4F8FD] text-slate-700 border-slate-200/80 hover:border-sky-300"
                  }`}
                >
                  <span className="block text-xs font-extrabold truncate">{rs.shortName}</span>
                  <span
                    className={`block text-[10px] font-semibold mt-0.5 ${
                      active ? "text-sky-200" : "text-slate-500"
                    }`}
                  >
                    IGD {rsIgdCount} · Bed {rsIcuUsed}/{rs.icuTotal}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Flowchart Guided Stepper Sub-Tabs (Responsive Stack on Mobile!) */}
        <div className="grid grid-cols-1 sm:inline-flex sm:flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[#F4F8FD] border border-slate-200/80">
          <button
            type="button"
            onClick={() => setSubTab("igd")}
            style={
              subTab === "igd"
                ? { backgroundColor: "#0F172A", color: "#FFFFFF" }
                : { backgroundColor: "transparent", color: "#334155" }
            }
            className="inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
          >
            <Activity className="w-4 h-4 shrink-0" />
            1. Antrean &amp; Cek Bed ({igdQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("icu")}
            style={
              subTab === "icu"
                ? { backgroundColor: "#0F172A", color: "#FFFFFF" }
                : { backgroundColor: "transparent", color: "#334155" }
            }
            className="inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
          >
            <Bed className="w-4 h-4 shrink-0" />
            2. Monitoring &amp; Darah ({icuPatients.length}/{selectedHospital.icuTotal})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("pharmacy")}
            style={
              subTab === "pharmacy"
                ? { backgroundColor: "#0F172A", color: "#FFFFFF" }
                : { backgroundColor: "transparent", color: "#334155" }
            }
            className="inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
          >
            <Pill className="w-4 h-4 shrink-0" />
            3. Farmasi &amp; Surat ({pharmacyQueue.length})
          </button>
        </div>
      </section>

      {/* STEP 1: ANTREAN NAKES, TRIASE & CEK KETERSEDIAAN BED */}
      {subTab === "igd" && (
        <section className="space-y-3">
          {igdQueue.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 text-sm text-slate-500">
              Antrean IGD di {selectedHospital.shortName} kosong. Silakan daftarkan pasien melalui
              menu <strong>Registrasi Pasien</strong>.
            </div>
          ) : (
            igdQueue.map((patient, index) => {
              const triageStyle =
                patient.triage === "Merah"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : patient.triage === "Kuning"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200";
              return (
                <div
                  key={patient.id}
                  className="bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-100 hover:border-sky-200 transition flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white text-[11px] font-extrabold">
                        Antrean #{index + 1}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold ${triageStyle}`}
                      >
                        Triase {patient.triage} (P{patient.priorityRank})
                      </span>
                      <span className="text-xs font-mono text-slate-400">{patient.id}</span>
                      <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[11px] font-bold">
                        Gol. {patient.bloodType}
                      </span>
                      {/* Explicit Bed Check Decision Badge */}
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                          bedAvailable
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {bedAvailable
                          ? `Cek Bed: Tersedia (${freeBedsCount})`
                          : "Cek Bed: PENUH → Cari RS Alternatif"}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {patient.name}{" "}
                        <span className="text-xs font-semibold text-slate-500">
                          ({patient.age} th · {patient.gender === "L" ? "L" : "P"} ·{" "}
                          {patient.nikMasked})
                        </span>
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        <strong>Pemeriksaan:</strong> {patient.diagnosis} —{" "}
                        <span className="text-slate-500">{patient.complaint}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                        <Activity className="w-3.5 h-3.5 text-sky-600" />
                        TD {patient.vitals.bp} · Nadi {patient.vitals.hr} · SpO2{" "}
                        {patient.vitals.spo2}%
                      </span>
                      <span className="inline-flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                        <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                        {patient.vitals.temp}°C
                      </span>
                    </div>
                  </div>

                  {/* Branching Flowchart Actions: Tersedia -> Tempatkan vs Penuh -> Rujukan */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {bedAvailable ? (
                      <button
                        onClick={() => onAdmitToIcu(patient.id)}
                        disabled={!canOperateHospital}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2B9FD9] text-white hover:brightness-105 transition cursor-pointer disabled:opacity-40"
                      >
                        <Bed className="w-3.5 h-3.5" />
                        Tempatkan Pasien (Bed ICU)
                      </button>
                    ) : null}

                    <button
                      onClick={() => onReferPatient(patient.id)}
                      disabled={!canOperateHospital}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-40 ${
                        bedAvailable
                          ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                          : "bg-rose-600 text-white border-rose-600 hover:bg-rose-700"
                      }`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      {bedAvailable ? "Cari RS Alternatif / Rujuk" : "Penuh · Rujuk RS Alternatif"}
                    </button>

                    <button
                      onClick={() => onMoveToPharmacy(patient.id)}
                      disabled={!canOperateHospital}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-40"
                    >
                      <Pill className="w-3.5 h-3.5" />
                      Rawat Jalan (Farmasi)
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* STEP 2: MONITORING PASIEN & CEK STOK DARAH (Cukup -> Lanjut Rawat | Kurang -> PMI 3D) */}
      {subTab === "icu" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: selectedHospital.icuTotal }).map((_, idx) => {
            const bedCode = `ICU-${String(idx + 1).padStart(2, "0")}`;
            const occupant = icuPatients[idx];
            if (!occupant) {
              return (
                <div
                  key={bedCode}
                  className="rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-5 flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
                      {bedCode} · TERSEDIA
                    </span>
                    <p className="text-xs text-slate-500 mt-2">
                      Bed monitor ICU siap ditempati pasien dari IGD atau rujukan antar-RS.
                    </p>
                  </div>
                  <Bed className="w-7 h-7 text-emerald-400 shrink-0" />
                </div>
              );
            }

            const bloodInsufficient = occupant.needsBlood || rsBloodLow;

            return (
              <div
                key={bedCode}
                className={`bg-white rounded-2xl p-5 shadow-soft border space-y-3.5 ${
                  bloodInsufficient ? "border-rose-300" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white text-[11px] font-extrabold">
                        {occupant.bedCode ?? bedCode}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[11px] font-bold">
                        Gol. {occupant.bloodType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          occupant.dischargeEligible
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-sky-50 text-sky-700"
                        }`}
                      >
                        {occupant.dischargeEligible ? "Stabil · Layak Pulang" : "Monitoring Aktif"}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mt-2">
                      {occupant.name}{" "}
                      <span className="text-xs font-medium text-slate-500">
                        ({occupant.age} th · {occupant.id})
                      </span>
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{occupant.diagnosis}</p>
                  </div>
                </div>

                {/* Vitals Monitor */}
                <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-[#F4F8FD] border border-sky-100 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">TD</span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {occupant.vitals.bp}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">NADI</span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {occupant.vitals.hr}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">SpO2</span>
                    <span
                      className={`text-xs font-extrabold ${
                        occupant.vitals.spo2 < 95 ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      {occupant.vitals.spo2}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">SUHU</span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {occupant.vitals.temp}°C
                    </span>
                  </div>
                </div>

                {/* Explicit Flowchart Branch: CEK STOK DARAH -> Cukup (Lanjut Rawat) vs Kurang (Simulasi Permintaan PMI -> Distribusi) */}
                {bloodInsufficient ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-rose-700">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Cek Stok Darah: Kurang ({occupant.bloodType})
                    </span>
                    <button
                      onClick={() => {
                        onRequestBloodForPatient(occupant, occupant.bloodType);
                        onGoTo3DMap();
                      }}
                      disabled={!canOperatePmi}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer disabled:opacity-40"
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      Minta ke PMI &amp; Pantau Distribusi 3D
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Cek Stok Darah: Cukup → Lanjut Rawat
                    </span>
                  </div>
                )}

                {/* Interactive Doubly Linked List Care Pathway inside ICU Card */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500 block">
                    Care Pathway (Doubly Linked List · {occupant.carePathway.length} Tahap)
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {occupant.carePathway.map((step, sIdx) => (
                      <span
                        key={`${step}-${sIdx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10.5px] font-semibold text-slate-700"
                      >
                        {step}
                        {canOperateHospital && occupant.carePathway.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onRemoveCarePathwayStep(occupant.id, sIdx)}
                            title="Hapus tahap dari Doubly Linked List"
                            aria-label={`Hapus tahap ${step}`}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  {canOperateHospital && (
                    <div className="flex items-center gap-1.5">
                      <input
                        value={pathwayDrafts[occupant.id] ?? ""}
                        onChange={(e) =>
                          setPathwayDrafts((prev) => ({ ...prev, [occupant.id]: e.target.value }))
                        }
                        placeholder="Tambah tahap rawat (cth: Cek Lab)..."
                        className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const txt = (pathwayDrafts[occupant.id] ?? "").trim();
                          if (!txt) return;
                          onAddCarePathwayStep(occupant.id, txt);
                          setPathwayDrafts((prev) => ({ ...prev, [occupant.id]: "" }));
                        }}
                        className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10.5px] font-bold cursor-pointer shrink-0"
                      >
                        <Plus className="w-3 h-3" />
                        Tahap
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => onToggleDischargeEligibility(occupant.id)}
                    disabled={!canOperateHospital}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer disabled:opacity-40"
                  >
                    {occupant.dischargeEligible ? "Tandai Belum Stabil" : "✓ Tandai Stabil"}
                  </button>

                  <button
                    onClick={() => onMoveToPharmacy(occupant.id)}
                    disabled={!canOperateHospital}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 cursor-pointer disabled:opacity-40"
                  >
                    Pindah Farmasi
                  </button>

                  <button
                    onClick={() => onReferPatient(occupant.id)}
                    disabled={!canOperateHospital}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer disabled:opacity-40"
                  >
                    Surat Pindah / Rujuk
                  </button>

                  {occupant.dischargeEligible && (
                    <button
                      onClick={() => {
                        onCompleteDischarge(occupant.id);
                        onOpenLetter(occupant, "discharge");
                      }}
                      disabled={!canOperateHospital}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-40"
                    >
                      Pulangkan &amp; Surat
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* STEP 3: FARMASI FIFO & ARSIP SURAT MEDIS */}
      {subTab === "pharmacy" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <section className="xl:col-span-7 bg-white rounded-2xl p-5 shadow-soft border border-slate-100 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Pill className="w-4 h-4 text-[#2B9FD9]" />
                Antrean Resep Farmasi (FIFO Queue · {pharmacyQueue.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Serahkan obat pasien lalu terbitkan Surat Izin Pulang resmi.
              </p>
            </div>

            {pharmacyQueue.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#F4F8FD] text-center text-xs text-slate-500">
                Antrean resep obat di {selectedHospital.shortName} kosong.
              </div>
            ) : (
              <div className="space-y-3">
                {pharmacyQueue.map((p, idx) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#2B9FD9] text-white text-[10px] font-extrabold">
                            FIFO #{idx + 1}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900">
                            {p.name} ({p.id})
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{p.diagnosis}</p>
                      </div>
                      <button
                        onClick={() => onOpenLetter(p, "prescription")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:border-sky-300 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Resep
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
                      onClick={() => {
                        onCompleteDischarge(p.id);
                        onOpenLetter(p, "discharge");
                      }}
                      disabled={!canOperateHospital}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Serahkan Obat &amp; Terbitkan Surat Izin Pulang
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="xl:col-span-5 bg-white rounded-2xl p-5 shadow-soft border border-slate-100 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#2B9FD9]" />
                Arsip Surat Pulang &amp; Rujukan ({archivedPatients.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik untuk pratinjau resmi &amp; cetak PDF.
              </p>
            </div>

            {archivedPatients.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-500">
                Belum ada surat yang diterbitkan di {selectedHospital.shortName}.
              </div>
            ) : (
              <div className="space-y-2.5">
                {archivedPatients.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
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
                      onClick={() =>
                        onOpenLetter(p, p.stage === "Dirujuk" ? "referral" : "discharge")
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-xs font-bold text-sky-700 hover:bg-sky-50 shrink-0 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Surat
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

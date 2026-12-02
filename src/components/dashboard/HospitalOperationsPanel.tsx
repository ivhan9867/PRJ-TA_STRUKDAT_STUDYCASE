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
  Pill,
  Plus,
  Thermometer,
  UserPlus,
  X,
} from "lucide-react";
import { BloodStockItem, HospitalFacility } from "@/data/surabayaSeed";
import {
  BloodGroup,
  PatientRecord,
  TriageLevel,
} from "@/data/patientRecords";
import { MedicalLetterType } from "./MedicalLetterModal";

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
  mode: "clinical" | "pharmacy";
  facilities: HospitalFacility[];
  selectedHospital: HospitalFacility;
  patients: PatientRecord[];
  canOperateHospital: boolean;
  canOperatePmi: boolean;
  onSelectHospital: (id: string) => void;
  onRegisterPatient: (hospitalId: string, payload: NewPatientPayload) => void;
  onAdmitToIcu: (patientId: string) => void;
  onMoveToPharmacy: (patientId: string) => void;
  onToggleDischargeEligibility: (patientId: string) => void;
  onCompleteDischarge: (patientId: string) => void;
  onReferPatient: (patientId: string) => void;
  onRequestBloodForPatient: (patient: PatientRecord, bloodType: BloodStockItem["type"]) => void;
  onOpenLetter: (patient: PatientRecord, type: MedicalLetterType) => void;
}

export const HospitalOperationsPanel = memo(function HospitalOperationsPanel({
  mode,
  facilities,
  selectedHospital,
  patients,
  canOperateHospital,
  canOperatePmi,
  onSelectHospital,
  onRegisterPatient,
  onAdmitToIcu,
  onMoveToPharmacy,
  onToggleDischargeEligibility,
  onCompleteDischarge,
  onReferPatient,
  onRequestBloodForPatient,
  onOpenLetter,
}: HospitalOperationsPanelProps) {
  const [subTab, setSubTab] = useState<"igd" | "icu">(mode === "clinical" ? "igd" : "igd");
  const [showRegisterForm, setShowRegisterForm] = useState(false);

  // Registration Form State
  const [formName, setFormName] = useState("");
  const [formAge, setFormAge] = useState("38");
  const [formGender, setFormGender] = useState<"L" | "P">("L");
  const [formBlood, setFormBlood] = useState<BloodGroup>("O-");
  const [formTriage, setFormTriage] = useState<TriageLevel>("Merah");
  const [formComplaint, setFormComplaint] = useState("Demam tinggi 3 hari, nyeri ulu hati");
  const [formDiagnosis, setFormDiagnosis] = useState("Suspek DBD Grade II");
  const [formBp, setFormBp] = useState("100/65");
  const [formSpo2, setFormSpo2] = useState("94");
  const [formNeedsBlood, setFormNeedsBlood] = useState(true);

  const hospitalsOnly = useMemo(
    () => facilities.filter((f) => f.type === "RS"),
    [facilities]
  );

  const hospitalPatients = useMemo(
    () => patients.filter((p) => p.hospitalId === selectedHospital.id),
    [patients, selectedHospital.id]
  );

  // Priority Queue Ordering for IGD (Merah=1 -> Kuning=2 -> Hijau=3)
  const igdQueue = useMemo(
    () =>
      hospitalPatients
        .filter((p) => p.stage === "IGD")
        .sort((a, b) => a.priorityRank - b.priorityRank),
    [hospitalPatients]
  );

  const icuPatients = useMemo(
    () => hospitalPatients.filter((p) => p.stage === "ICU"),
    [hospitalPatients]
  );

  const pharmacyQueue = useMemo(
    () => hospitalPatients.filter((p) => p.stage === "Farmasi"),
    [hospitalPatients]
  );

  const archivedPatients = useMemo(
    () => hospitalPatients.filter((p) => p.stage === "Dipulangkan" || p.stage === "Dirujuk"),
    [hospitalPatients]
  );

  const handleCreatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    onRegisterPatient(selectedHospital.id, {
      name: formName.trim(),
      age: Math.max(1, Number(formAge) || 30),
      gender: formGender,
      bloodType: formBlood,
      triage: formTriage,
      complaint: formComplaint.trim() || "Keluhan darurat",
      diagnosis: formDiagnosis.trim() || "Observasi IGD",
      bp: formBp.trim() || "120/80",
      spo2: Math.min(100, Math.max(60, Number(formSpo2) || 96)),
      needsBlood: formNeedsBlood,
    });
    setFormName("");
    setShowRegisterForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Hospital Selector Strip */}
      <section className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {mode === "clinical"
                ? `Kontrol Pasien IGD & Ruang ICU — ${selectedHospital.name}`
                : `Instalasi Farmasi & Penerbitan Surat Medis — ${selectedHospital.name}`}
            </h2>
            <p className="text-xs text-slate-500">
              Wilayah Surabaya {selectedHospital.region} · Kec. {selectedHospital.district} · Bed ICU
              Kosong:{" "}
              <strong className="text-sky-700">
                {Math.max(0, selectedHospital.icuTotal - icuPatients.length)} /{" "}
                {selectedHospital.icuTotal}
              </strong>{" "}
              · Stok Darah RS: <strong>{selectedHospital.bloodStockBags} kantong</strong>
            </p>
          </div>

          {mode === "clinical" && (
            <button
              onClick={() => setShowRegisterForm((v) => !v)}
              disabled={!canOperateHospital}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4CC3E8] to-[#2B9FD9] text-white shadow-sm hover:brightness-105 transition cursor-pointer disabled:opacity-40"
            >
              {showRegisterForm ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {showRegisterForm ? "Tutup Form" : "Registrasi Pasien IGD"}
            </button>
          )}
        </div>

        {/* 6 Surabaya Hospital Responsive Grid (Zero Horizontal Clipping) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
          {hospitalsOnly.map((rs) => {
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
                className={`px-3 py-2 rounded-xl text-left border transition cursor-pointer ${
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
                  IGD {rsIgdCount} · ICU {rsIcuUsed}/{rs.icuTotal}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Inline Patient Registration Form */}
      {mode === "clinical" && showRegisterForm && (
        <form
          onSubmit={handleCreatePatient}
          className="bg-white rounded-2xl p-5 shadow-soft border border-sky-200 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">
              Form Registrasi &amp; Triase Pasien Baru (Enqueue ke Priority Queue IGD)
            </h3>
            <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
              Data Sintetis Aman (CPL-9)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Nama Pasien *</span>
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Contoh: Ahmad Fauzi"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Usia (Tahun)</span>
              <input
                type="number"
                value={formAge}
                onChange={(e) => setFormAge(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Gender &amp; Gol. Darah</span>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={formGender}
                  onChange={(e) => setFormGender(e.target.value as "L" | "P")}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
                <select
                  value={formBlood}
                  onChange={(e) => setFormBlood(e.target.value as BloodGroup)}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50"
                >
                  {["O-", "O+", "A+", "B+", "AB+"].map((bt) => (
                    <option key={bt} value={bt}>
                      Gol {bt}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Level Triase (Priority Queue)</span>
              <select
                value={formTriage}
                onChange={(e) => setFormTriage(e.target.value as TriageLevel)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
              >
                <option value="Merah">🔴 Merah — Kritis (Prioritas 1)</option>
                <option value="Kuning">🟡 Kuning — Sedang (Prioritas 2)</option>
                <option value="Hijau">🟢 Hijau — Ringan (Prioritas 3)</option>
              </select>
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="font-bold text-slate-700">Keluhan Utama</span>
              <input
                value={formComplaint}
                onChange={(e) => setFormComplaint(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Diagnosa Awal</span>
              <input
                value={formDiagnosis}
                onChange={(e) => setFormDiagnosis(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
              />
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="space-y-1">
                <span className="font-bold text-slate-700">Tekanan Darah</span>
                <input
                  value={formBp}
                  onChange={(e) => setFormBp(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">SpO2 (%)</span>
                <input
                  type="number"
                  value={formSpo2}
                  onChange={(e) => setFormSpo2(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formNeedsBlood}
                onChange={(e) => setFormNeedsBlood(e.target.checked)}
                className="rounded accent-rose-500"
              />
              Tandai pasien membutuhkan dukungan transfusi darah PMI
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Masukkan ke Antrean IGD
            </button>
          </div>
        </form>
      )}

      {/* CLINICAL MODE: IGD & ICU TABS */}
      {mode === "clinical" && (
        <div className="space-y-4">
          {/* Sub-Tab Toggle */}
          <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-white border border-slate-200/90 shadow-sm">
            <button
              type="button"
              onClick={() => setSubTab("igd")}
              style={
                subTab === "igd"
                  ? { backgroundColor: "#0F172A", color: "#FFFFFF" }
                  : { backgroundColor: "transparent", color: "#334155" }
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
            >
              <Activity className="w-4 h-4" />
              Antrean IGD &amp; Triase ({igdQueue.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("icu")}
              style={
                subTab === "icu"
                  ? { backgroundColor: "#0F172A", color: "#FFFFFF" }
                  : { backgroundColor: "transparent", color: "#334155" }
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
            >
              <Bed className="w-4 h-4" />
              Ruang ICU &amp; Bed Monitor ({icuPatients.length}/{selectedHospital.icuTotal})
            </button>
          </div>

          {/* SUB-TAB 1: IGD PRIORITY QUEUE */}
          {subTab === "igd" && (
            <section className="space-y-3">
              {igdQueue.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 text-sm text-slate-500">
                  Tidak ada pasien menunggu di IGD {selectedHospital.shortName}. Klik{" "}
                  <strong>Registrasi Pasien IGD</strong> untuk menambah pasien baru.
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
                          {patient.needsBlood && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500 text-white text-[11px] font-bold">
                              <Droplets className="w-3 h-3" /> Butuh Darah
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="text-base font-extrabold text-slate-900">
                            {patient.name}{" "}
                            <span className="text-xs font-semibold text-slate-500">
                              ({patient.age} th · {patient.gender === "L" ? "Laki-laki" : "Perempuan"} ·{" "}
                              {patient.nikMasked})
                            </span>
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            <strong>Diagnosa:</strong> {patient.diagnosis} —{" "}
                            <span className="text-slate-500">{patient.complaint}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500">
                          <span className="inline-flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                            <Activity className="w-3.5 h-3.5 text-sky-600" />
                            TD {patient.vitals.bp} · Nadi {patient.vitals.hr} bpm · SpO2{" "}
                            {patient.vitals.spo2}%
                          </span>
                          <span className="inline-flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                            <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                            {patient.vitals.temp}°C
                          </span>
                          <span>DPJP: {patient.doctorName}</span>
                        </div>
                      </div>

                      {/* Real-Life IGD Clinical Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => onAdmitToIcu(patient.id)}
                          disabled={!canOperateHospital}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2B9FD9] text-white hover:brightness-105 transition cursor-pointer disabled:opacity-40"
                        >
                          <Bed className="w-3.5 h-3.5" />
                          Masuk ICU
                        </button>
                        <button
                          onClick={() => onMoveToPharmacy(patient.id)}
                          disabled={!canOperateHospital}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-40"
                        >
                          <Pill className="w-3.5 h-3.5" />
                          Ke Farmasi
                        </button>
                        <button
                          onClick={() => onReferPatient(patient.id)}
                          disabled={!canOperateHospital}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition cursor-pointer disabled:opacity-40"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          Rujuk RS Lain
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          )}

          {/* SUB-TAB 2: ICU BED MONITOR & CLINICAL DISCHARGE / TRANSFER CONTROL */}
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
                          Bed ventilator &amp; monitor ICU siap menerima pasien dari IGD atau rujukan.
                        </p>
                      </div>
                      <Bed className="w-7 h-7 text-emerald-400 shrink-0" />
                    </div>
                  );
                }

                return (
                  <div
                    key={bedCode}
                    className={`bg-white rounded-2xl p-5 shadow-soft border space-y-3.5 ${
                      occupant.needsBlood ? "border-rose-300" : "border-slate-200"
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
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {occupant.dischargeEligible ? "Stabil · Layak Pulang" : "Observasi Ketat"}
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

                    {/* Vitals Monitor Bar */}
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

                    {occupant.needsBlood && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-rose-700">
                          <AlertTriangle className="w-4 h-4" />
                          Butuh Transfusi Darah Gol. {occupant.bloodType}
                        </span>
                        <button
                          onClick={() => onRequestBloodForPatient(occupant, occupant.bloodType)}
                          disabled={!canOperatePmi}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer disabled:opacity-40"
                        >
                          Kirim PMI 3D
                        </button>
                      </div>
                    )}

                    {/* ICU Operator Controls (Discharge Eligibility, Transfer Letter, Pharmacy) */}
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
                        Pindah ke Farmasi
                      </button>

                      <button
                        onClick={() => onReferPatient(occupant.id)}
                        disabled={!canOperateHospital}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer disabled:opacity-40"
                      >
                        Surat Izin Pindah / Rujuk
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
                          Pulangkan &amp; Cetak Surat
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}

      {/* PHARMACY & MEDICAL LETTERS MODE */}
      {mode === "pharmacy" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: FIFO Pharmacy Prescription Queue */}
          <section className="xl:col-span-7 bg-white rounded-2xl p-5 shadow-soft border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Pill className="w-4 h-4 text-[#2B9FD9]" />
                  Antrean Resep Farmasi (FIFO Queue · {pharmacyQueue.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verifikasi resep obat pasien lalu terbitkan Surat Izin Pulang resmi.
                </p>
              </div>
            </div>

            {pharmacyQueue.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#F4F8FD] text-center text-xs text-slate-500">
                Antrean resep obat di {selectedHospital.shortName} kosong. Pindahkan pasien dari IGD
                atau ICU ke Farmasi.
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
                        <p className="text-xs text-slate-600 mt-0.5">
                          {p.diagnosis} · DPJP: {p.doctorName}
                        </p>
                      </div>
                      <button
                        onClick={() => onOpenLetter(p, "prescription")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:border-sky-300 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Lihat Resep
                      </button>
                    </div>

                    {/* Prescription Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {p.prescription.map((med, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200/80 text-[11px] font-semibold text-slate-700"
                        >
                          💊 {med}
                        </span>
                      ))}
                    </div>

                    {/* Doubly Linked List Care Pathway */}
                    <div className="text-[11px] text-slate-500">
                      <span className="font-bold text-slate-700">Care Pathway (Doubly LL): </span>
                      {p.carePathway.join(" ↔ ")}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-sky-200/60">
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
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right: Arsip Surat Izin Pulang & Surat Pindah / Rujukan */}
          <section className="xl:col-span-5 bg-white rounded-2xl p-5 shadow-soft border border-slate-100 space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#2B9FD9]" />
                Arsip Surat Izin Pulang &amp; Rujukan ({archivedPatients.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik dokumen untuk pratinjau resmi &amp; cetak PDF.
              </p>
            </div>

            {archivedPatients.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-500">
                Belum ada surat pulang atau rujukan yang diterbitkan di {selectedHospital.shortName}.
                Proses pasien di IGD/ICU/Farmasi untuk menerbitkan surat.
              </div>
            ) : (
              <div className="space-y-2.5">
                {archivedPatients.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                            p.stage === "Dipulangkan"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {p.stage}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900 truncate">
                          {p.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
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

"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Printer,
  Ticket,
  UserPlus,
} from "lucide-react";
import { HospitalFacility } from "@/data/surabayaSeed";
import { BloodGroup, PatientRecord, TriageLevel } from "@/data/patientRecords";
import type { NewPatientPayload } from "./HospitalOperationsPanel";

interface RegistrationPanelProps {
  facilities: HospitalFacility[];
  patients: PatientRecord[];
  selectedRsId: string;
  searchTerm?: string;
  canOperateHospital?: boolean;
  onSelectHospital: (id: string) => void;
  onRegisterPatient: (hospitalId: string, payload: NewPatientPayload) => PatientRecord;
  onGoToNakesDashboard: (hospitalId: string) => void;
  onGoTo3DMap?: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printReceiptPdfOnly(ticket: {
  patient: PatientRecord;
  queueNumber: string;
  hospital: HospitalFacility;
  estimatedWaitMin: number;
}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const printedAt = new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const triageBadgeBg =
    ticket.patient.triage === "Merah"
      ? "#FEE2E2"
      : ticket.patient.triage === "Kuning"
        ? "#FEF3C7"
        : "#DCFCE7";
  const triageBadgeFg =
    ticket.patient.triage === "Merah"
      ? "#B91C1C"
      : ticket.patient.triage === "Kuning"
        ? "#B45309"
        : "#15803D";

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Struk Antrean ${escapeHtml(ticket.queueNumber)} - SuraMed</title>
  <style>
    @page { size: 105mm 148mm; margin: 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      display: flex;
      justify-content: center;
    }
    .receipt {
      width: 100%;
      max-width: 340px;
      border: 1.5px dashed #7dd3fc;
      border-radius: 16px;
      padding: 18px;
      background: #f8fbff;
    }
    .header {
      text-align: center;
      border-bottom: 1.5px dashed #cbd5e1;
      padding-bottom: 14px;
      margin-bottom: 14px;
    }
    .brand {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: #0369a1;
      text-transform: uppercase;
      margin: 0;
    }
    .hospital {
      font-size: 15px;
      font-weight: 800;
      color: #0f172a;
      margin: 4px 0 2px;
    }
    .district {
      font-size: 11px;
      color: #64748b;
      margin: 0;
    }
    .queue-box {
      margin: 12px auto 0;
      display: inline-block;
      background: #0f172a;
      color: #ffffff;
      padding: 10px 24px;
      border-radius: 12px;
    }
    .queue-label {
      display: block;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.14em;
      color: #7dd3fc;
    }
    .queue-number {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: 0.08em;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      line-height: 1.15;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 12px;
      font-size: 11px;
      margin-bottom: 12px;
    }
    .label {
      display: block;
      font-size: 10px;
      color: #64748b;
      margin-bottom: 2px;
    }
    .val {
      font-weight: 700;
      color: #0f172a;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 800;
      background: ${triageBadgeBg};
      color: ${triageBadgeFg};
    }
    .complaint {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px;
      font-size: 11px;
      color: #334155;
      line-height: 1.45;
      margin-bottom: 12px;
    }
    .footer {
      border-top: 1px dashed #cbd5e1;
      padding-top: 10px;
      text-align: center;
      font-size: 10px;
      color: #64748b;
      line-height: 1.45;
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <p class="brand">STRUK ANTREAN IGD · SURAMED SURABAYA</p>
      <p class="hospital">${escapeHtml(ticket.hospital.name)}</p>
      <p class="district">${escapeHtml(ticket.hospital.district)} · Surabaya ${escapeHtml(ticket.hospital.region)}</p>
      <div class="queue-box">
        <span class="queue-label">Nomor Antrean</span>
        <span class="queue-number">${escapeHtml(ticket.queueNumber)}</span>
      </div>
    </div>

    <div class="grid">
      <div>
        <span class="label">Nama Pasien</span>
        <span class="val">${escapeHtml(ticket.patient.name)}</span>
      </div>
      <div>
        <span class="label">No. Rekam Medis</span>
        <span class="val mono">${escapeHtml(ticket.patient.id)}</span>
      </div>
      <div>
        <span class="label">NIK (Tersamar)</span>
        <span class="val mono">${escapeHtml(ticket.patient.nikMasked)}</span>
      </div>
      <div>
        <span class="label">Usia / Gender</span>
        <span class="val">${ticket.patient.age} Th / ${ticket.patient.gender === "L" ? "Laki-laki" : "Perempuan"}</span>
      </div>
      <div>
        <span class="label">Prioritas Triase</span>
        <span class="pill">${escapeHtml(ticket.patient.triage)} (P${ticket.patient.priorityRank})</span>
      </div>
      <div>
        <span class="label">Gol. Darah &amp; Estimasi</span>
        <span class="val">Gol. ${escapeHtml(ticket.patient.bloodType)} · ± ${ticket.estimatedWaitMin} mnt</span>
      </div>
    </div>

    <div class="complaint">
      <strong>Keluhan Utama:</strong> ${escapeHtml(ticket.patient.complaint)}
    </div>

    <div class="footer">
      Dicetak: ${escapeHtml(printedAt)} WIB<br />
      Tunjukkan struk ini kepada petugas loket IGD rumah sakit tujuan.
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1000);
    }
  }, 150);
}

interface IssuedTicketItem {
  patient: PatientRecord;
  queueNumber: string;
  hospital: HospitalFacility;
  estimatedWaitMin: number;
  issuedAt: string;
}

const TICKET_HISTORY_STORAGE_KEY = "suramed_ticket_history_v1";

export const RegistrationPanel = memo(function RegistrationPanel({
  facilities,
  patients,
  selectedRsId,
  searchTerm = "",
  canOperateHospital = false,
  onSelectHospital,
  onRegisterPatient,
  onGoToNakesDashboard,
  onGoTo3DMap,
}: RegistrationPanelProps) {
  const ticketRef = useRef<HTMLElement | null>(null);
  const hospitals = useMemo(() => {
    const rsList = facilities.filter((f) => f.type === "RS");
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rsList;
    const filtered = rsList.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.shortName.toLowerCase().includes(q) ||
        f.district.toLowerCase().includes(q) ||
        f.region.toLowerCase().includes(q)
    );
    return filtered.length > 0 ? filtered : rsList;
  }, [facilities, searchTerm]);

  const [hospitalId, setHospitalId] = useState(
    hospitals.some((h) => h.id === selectedRsId) ? selectedRsId : "soetomo"
  );
  const [name, setName] = useState("");
  const [age, setAge] = useState("36");
  const [gender, setGender] = useState<"L" | "P">("L");
  const [bloodType, setBloodType] = useState<BloodGroup>("O-");
  const [triage, setTriage] = useState<TriageLevel>("Kuning");
  const [complaint, setComplaint] = useState("Demam tinggi 3 hari, nyeri kepala & mual");
  const [diagnosis, setDiagnosis] = useState("Observasi Febris / Suspek DBD");
  const [bp, setBp] = useState("110/70");
  const [spo2, setSpo2] = useState("96");
  const [needsBlood, setNeedsBlood] = useState(false);

  const [issuedTicket, setIssuedTicket] = useState<IssuedTicketItem | null>(null);
  const [ticketHistory, setTicketHistory] = useState<IssuedTicketItem[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(TICKET_HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as IssuedTicketItem[];
        if (Array.isArray(parsed)) {
          setTicketHistory(parsed.slice(0, 10));
        }
      }
    } catch {
      // ignore malformed storage
    }
  }, []);

  const selectedHospital = useMemo(
    () => hospitals.find((h) => h.id === hospitalId) ?? hospitals[0],
    [hospitals, hospitalId]
  );

  const currentHospitalIgdCount = useMemo(
    () => patients.filter((p) => p.hospitalId === hospitalId && p.stage === "IGD").length,
    [patients, hospitalId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const created = onRegisterPatient(hospitalId, {
      name: name.trim(),
      age: Math.max(1, Number(age) || 30),
      gender,
      bloodType,
      triage,
      complaint: complaint.trim() || "Keluhan darurat medis",
      diagnosis: diagnosis.trim() || "Menunggu Pemeriksaan Nakes",
      bp: bp.trim() || "120/80",
      spo2: Math.min(100, Math.max(60, Number(spo2) || 97)),
      needsBlood,
    });

    const prefix = triage === "Merah" ? "A" : triage === "Kuning" ? "B" : "C";
    const queueSeq = String(currentHospitalIgdCount + 1).padStart(3, "0");
    const estimatedWaitMin = triage === "Merah" ? 2 : (currentHospitalIgdCount + 1) * 6;
    const issuedAt = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const newTicket: IssuedTicketItem = {
      patient: created,
      queueNumber: `${prefix}-${queueSeq}`,
      hospital: selectedHospital,
      estimatedWaitMin,
      issuedAt,
    };

    setIssuedTicket(newTicket);
    setTicketHistory((prev) => {
      const next = [newTicket, ...prev.filter((t) => t.patient.id !== created.id)].slice(0, 10);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(TICKET_HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore quota error
        }
      }
      return next;
    });
    onSelectHospital(hospitalId);
    setName("");
    setTimeout(() => {
      ticketRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  };

  return (
    <div className="space-y-5">
      {/* Workflow Progress Strip (Matches Flowchart Steps 1–6) */}
      <div className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px] sm:text-xs font-bold text-slate-600">
          <span className="px-2.5 py-1 rounded-lg bg-[#EAF6FE] text-[#1A84BC] whitespace-nowrap shrink-0">
            1. Isi Data &amp; Keluhan
          </span>
          <span className="text-slate-300 shrink-0">→</span>
          <span className="px-2.5 py-1 rounded-lg bg-[#EAF6FE] text-[#1A84BC] whitespace-nowrap shrink-0">
            2. Pilih RS Surabaya
          </span>
          <span className="text-slate-300 shrink-0">→</span>
          <span
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 ${
              issuedTicket ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
            }`}
          >
            3. Nomor Antrean + Struk
          </span>
          <span className="text-slate-300 shrink-0">→</span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 whitespace-nowrap shrink-0">
            4. Dashboard Nakes
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white rounded-2xl p-5 sm:p-6 shadow-soft border border-slate-100 space-y-5"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#EAF6FE] text-[#2B9FD9] flex items-center justify-center">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Formulir Registrasi Pasien
                </h2>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke antrean prioritas IGD dan tersinkronisasi secara real-time.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5 sm:col-span-2">
              <span className="font-bold text-slate-700">Pilih Rumah Sakit Tujuan *</span>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-300 font-semibold text-slate-800"
                >
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.region} · ICU Kosong: {h.icuFree}/{h.icuTotal})
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="space-y-1.5">
              <span className="font-bold text-slate-700">Nama Lengkap Pasien *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Rian Saputra"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1.5">
                <span className="font-bold text-slate-700">Usia (Th)</span>
                <input
                  type="number"
                  min={1}
                  max={110}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-700">Gender</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "L" | "P")}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </label>
            </div>

            <label className="space-y-1.5">
              <span className="font-bold text-slate-700">Golongan Darah</span>
              <select
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value as BloodGroup)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
              >
                {["O-", "O+", "A+", "B+", "AB+"].map((bt) => (
                  <option key={bt} value={bt}>
                    Golongan Darah {bt}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="font-bold text-slate-700">Prioritas Keluhan Awal</span>
              <select
                value={triage}
                onChange={(e) => setTriage(e.target.value as TriageLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
              >
                <option value="Merah">Merah: Gawat Darurat (Prioritas 1)</option>
                <option value="Kuning">Kuning: Mendesak (Prioritas 2)</option>
                <option value="Hijau">Hijau: Non-Darurat (Prioritas 3)</option>
              </select>
            </label>

            <label className="space-y-1.5 sm:col-span-2">
              <span className="font-bold text-slate-700">Keluhan Utama Pasien *</span>
              <textarea
                rows={2}
                required
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-bold text-slate-700">Dugaan Klinis Awal</span>
              <input
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1.5">
                <span className="font-bold text-slate-700">Tekanan Darah</span>
                <input
                  value={bp}
                  onChange={(e) => setBp(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-700">SpO2 (%)</span>
                <input
                  type="number"
                  value={spo2}
                  onChange={(e) => setSpo2(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={needsBlood}
                onChange={(e) => setNeedsBlood(e.target.checked)}
                className="rounded accent-rose-500"
              />
              Indikasi membutuhkan transfusi darah PMI
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4CC3E8] to-[#2B9FD9] text-white shadow-card-sky hover:brightness-105 transition cursor-pointer"
            >
              <ClipboardList className="w-4 h-4" />
              Simpan Registrasi &amp; Cetak Struk
            </button>
          </div>
        </form>

        {/* RIGHT: Issued Queue Number + Printable Receipt Ticket (Struk Antrean) */}
        <section
          ref={ticketRef}
          className="xl:col-span-5 bg-white rounded-2xl p-5 sm:p-6 shadow-soft border border-slate-100"
        >
          {issuedTicket ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                  <CheckCircle2 className="w-4 h-4" />
                  Registrasi Berhasil Disimpan
                </span>
                <button
                  type="button"
                  onClick={() => printReceiptPdfOnly(issuedTicket)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F4C81] hover:bg-[#0B3960] text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak Struk PDF
                </button>
              </div>

              {/* Ticket Receipt Design */}
              <div className="rounded-2xl border-2 border-dashed border-sky-200 bg-[#F8FBFF] p-5 space-y-4">
                <div className="text-center border-b border-dashed border-slate-300 pb-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                    STRUK ANTREAN IGD · SURAMED SURABAYA
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {issuedTicket.hospital.name}
                  </p>
                  <p className="text-[11px] text-slate-500">{issuedTicket.hospital.district}</p>

                  <div className="mt-4 inline-block px-6 py-3 rounded-2xl bg-slate-900 text-white">
                    <span className="text-[10px] uppercase tracking-widest text-sky-300 block">
                      Nomor Antrean
                    </span>
                    <span className="text-3xl font-extrabold tracking-wider font-mono">
                      {issuedTicket.queueNumber}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Nama Pasien</span>
                    <span className="font-bold text-slate-900">{issuedTicket.patient.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">No. Rekam Medis</span>
                    <span className="font-mono font-bold text-slate-800">
                      {issuedTicket.patient.id}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Triase &amp; Gol. Darah</span>
                    <span className="font-bold text-slate-900">
                      {issuedTicket.patient.triage} · Gol. {issuedTicket.patient.bloodType}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Estimasi Panggilan</span>
                    <span className="font-bold text-sky-700">
                      ± {issuedTicket.estimatedWaitMin} menit
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 bg-white rounded-xl p-3 border border-slate-200/80">
                  <strong className="text-slate-700">Keluhan:</strong>{" "}
                  {issuedTicket.patient.complaint}
                </div>
              </div>

              {canOperateHospital ? (
                <button
                  type="button"
                  onClick={() => onGoToNakesDashboard(issuedTicket.hospital.id)}
                  className="w-full py-3 rounded-xl text-xs font-extrabold bg-slate-900 text-white hover:bg-slate-800 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  Lanjut ke Dashboard Nakes (Pemeriksaan &amp; Cek Bed)
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                onGoTo3DMap && (
                  <button
                    type="button"
                    onClick={onGoTo3DMap}
                    className="w-full py-3 rounded-xl text-xs font-extrabold bg-[#0F4C81] text-white hover:bg-[#0B3960] flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    Pantau Lokasi RS Tujuan di Peta 3D
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#EAF6FE] text-[#2B9FD9] flex items-center justify-center mx-auto">
                <Ticket className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Struk &amp; Nomor Antrean Otomatis
              </h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                Setelah formulir registrasi di sebelah kiri disimpan, nomor antrean &amp; struk
                resmi pasien akan muncul di sini dan langsung masuk ke antrean{" "}
                <strong>Dashboard Nakes</strong>.
              </p>
            </div>
          )}

          {/* Printable Ticket History (Reprint PDF Anytime!) */}
          {ticketHistory.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#1B84F2]" />
                  Riwayat Tiket Terbit ({ticketHistory.length})
                </h4>
                <span className="text-[10.5px] font-medium text-slate-400">
                  Klik untuk pratinjau / cetak ulang
                </span>
              </div>

              <div className="max-h-52 overflow-y-auto custom-scrollbar pr-1 space-y-2">
                {ticketHistory.map((item) => {
                  const isCurrent = issuedTicket?.patient.id === item.patient.id;
                  return (
                    <div
                      key={`${item.patient.id}-${item.queueNumber}`}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                        isCurrent
                          ? "bg-[#EEF6FF] border-sky-200"
                          : "bg-[#F8FBFF] border-slate-200/75 hover:border-sky-200"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setIssuedTicket(item)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className="px-2 py-1 rounded-lg bg-slate-900 text-white text-[10.5px] font-mono font-extrabold shrink-0">
                          {item.queueNumber}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {item.patient.name}
                          </p>
                          <p className="text-[10.5px] text-slate-500 truncate">
                            {item.hospital.shortName} · {item.issuedAt} WIB
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => printReceiptPdfOnly(item)}
                        title="Cetak ulang struk PDF"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#0F4C81] text-[#0F4C81] hover:text-white border border-sky-200 text-[10.5px] font-bold transition cursor-pointer shrink-0"
                      >
                        <Printer className="w-3 h-3" />
                        PDF
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
});

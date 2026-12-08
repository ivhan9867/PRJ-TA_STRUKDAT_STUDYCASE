"use client";

import { memo, useRef } from "react";
import { CheckCircle2, FileText, Printer, X } from "lucide-react";
import { HospitalFacility } from "@/data/surabayaSeed";
import { PatientRecord } from "@/data/patientRecords";

export type MedicalLetterType = "discharge" | "referral" | "prescription";

interface MedicalLetterModalProps {
  patient: PatientRecord | null;
  letterType: MedicalLetterType;
  hospital: HospitalFacility;
  onClose: () => void;
}

export const MedicalLetterModal = memo(function MedicalLetterModal({
  patient,
  letterType,
  hospital,
  onClose,
}: MedicalLetterModalProps) {
  const docBodyRef = useRef<HTMLDivElement | null>(null);
  if (!patient) return null;

  const titleMap: Record<MedicalLetterType, string> = {
    discharge: "SURAT IZIN PULANG (RESUME MEDIS)",
    referral: "SURAT IZIN PINDAH & RUJUKAN ANTAR-RS",
    prescription: "RESEP OBAT INSTALASI FARMASI",
  };

  const docCode =
    patient.letterNumber ??
    `${letterType === "discharge" ? "SIP" : letterType === "referral" ? "SRJ" : "RSP"}/${hospital.id.toUpperCase()}/2026/${patient.id.replace("RM-", "")}`;

  const handlePrintLetterOnly = () => {
    if (typeof window === "undefined" || !docBodyRef.current) return;
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      document.body.removeChild(iframe);
      return;
    }

    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join("\n");

    doc.open();
    doc.write(`<!doctype html><html lang="id"><head><meta charset="utf-8" /><title>${docCode}</title>${styles}<style>@page{size:A4 portrait;margin:14mm;}body{background:#fff;padding:0;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}</style></head><body><div style="max-width:720px;margin:0 auto;">${docBodyRef.current.innerHTML}</div></body></html>`);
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
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Top Modal Bar */}
        <div className="px-6 py-4 bg-[#F4F8FD] border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">{titleMap[letterType]}</p>
              <p className="text-[11px] text-slate-500">Nomor Dokumen: {docCode}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintLetterOnly}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2B9FD9] text-white hover:brightness-105 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak / PDF
            </button>
            <button
              onClick={onClose}
              aria-label="Tutup pratinjau surat"
              className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Body */}
        <div ref={docBodyRef} className="p-6 sm:p-8 overflow-y-auto space-y-5 text-slate-800">
          {/* Hospital Letterhead */}
          <div className="border-b-2 border-slate-900 pb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-sky-700 uppercase">
                Jaringan Kesehatan Terpadu Kota Surabaya · SuraMed-Flow
              </p>
              <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">{hospital.name}</h2>
              <p className="text-xs text-slate-500">
                Wilayah Surabaya {hospital.region} · Kec. {hospital.district}, Jawa Timur
              </p>
            </div>
            <div className="text-right text-[11px] font-mono text-slate-500">
              <p className="font-bold text-slate-800">{docCode}</p>
              <p>Tanggal: 02 Des 2026</p>
              <p className="text-emerald-600 font-semibold">Data Sintetis (CPL-9)</p>
            </div>
          </div>

          <div className="text-center">
            <h3 className="text-sm font-extrabold tracking-wide underline underline-offset-4">
              {titleMap[letterType]}
            </h3>
          </div>

          {/* Patient Identity Grid */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
            <div>
              <span className="text-slate-400 block">Nama Pasien / No. RM</span>
              <span className="font-bold text-slate-900">
                {patient.name} ({patient.id})
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">NIK (Privasi Tersamar)</span>
              <span className="font-mono font-semibold text-slate-700">{patient.nikMasked}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Usia / Jenis Kelamin / Gol. Darah</span>
              <span className="font-bold text-slate-900">
                {patient.age} Tahun / {patient.gender === "L" ? "Laki-laki" : "Perempuan"} / Gol.{" "}
                {patient.bloodType}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Tanda Vital Terakhir</span>
              <span className="font-semibold text-slate-800">
                TD {patient.vitals.bp} · Nadi {patient.vitals.hr} · SpO2 {patient.vitals.spo2}% ·{" "}
                {patient.vitals.temp}°C
              </span>
            </div>
          </div>

          {/* Clinical Diagnosis & Letter Specific Content */}
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="p-3.5 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-500 uppercase text-[10px]">
                Diagnosa &amp; Ringkasan Klinis
              </span>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{patient.diagnosis}</p>
              <p className="text-slate-600 mt-1">Keluhan utama: {patient.complaint}</p>
            </div>

            {letterType === "referral" && (
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 space-y-1">
                <p className="font-extrabold text-sky-900">Detail Rujukan &amp; Izin Pindah RS</p>
                <p className="text-sky-800">
                  RS Tujuan:{" "}
                  <strong>{patient.referredToHospitalName ?? "RS Rujukan Terdekat Surabaya"}</strong>
                </p>
                <p className="text-sky-700 font-mono text-[11px]">
                  Rute Optimal (Graph Dijkstra): {patient.referralRoute ?? "Jalur Tercepat Aktif"}
                </p>
                <p className="text-sky-700">
                  Alasan pindah: Membutuhkan ketersediaan bed ICU / penanganan subspesialis segera.
                </p>
              </div>
            )}

            {letterType === "discharge" && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-emerald-900">
                    Pasien Dinyatakan Layak Pulang (Rawat Jalan)
                  </p>
                  <p className="text-emerald-800 mt-0.5">
                    Kondisi tanda vital stabil. Pasien diizinkan meninggalkan rumah sakit setelah
                    menerima obat di Instalasi Farmasi dan dianjurkan kontrol ulang dalam 7 hari.
                  </p>
                </div>
              </div>
            )}

            {/* Prescription List */}
            <div className="p-4 rounded-xl border border-slate-200 space-y-2">
              <p className="font-extrabold text-slate-800">
                Daftar Terapi &amp; Resep Obat (R/)
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 font-medium">
                {patient.prescription.map((med, i) => (
                  <li key={i}>{med}</li>
                ))}
              </ul>
            </div>

            {/* Care Pathway (Doubly Linked List Trace) */}
            <div className="text-[11px] text-slate-500">
              <span className="font-bold text-slate-700">Riwayat Care Pathway (Doubly LL): </span>
              {patient.carePathway.join(" ↔ ")}
            </div>
          </div>

          {/* Signature Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-end justify-between text-xs">
            <div className="text-slate-400 text-[11px]">
              <p>Dicetak otomatis oleh SuraMed-Flow</p>
              <p>Terverifikasi sistem multi-role RBAC</p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Surabaya, 02 Desember 2026</p>
              <p className="text-slate-500">Dokter Penanggung Jawab (DPJP)</p>
              <p className="mt-8 font-extrabold text-slate-900 underline underline-offset-4">
                {patient.doctorName}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

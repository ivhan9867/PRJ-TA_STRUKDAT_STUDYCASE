"use client";

import { memo, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bed,
  Building2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  HeartPulse,
  Map as MapIcon,
  Pill,
  Sparkles,
} from "lucide-react";
import { assetPath } from "@/lib/assetPath";
import { RecursiveAggregationResult } from "@/core/structures";
import { BloodStockItem, HospitalFacility, SurabayaRegion } from "@/data/surabayaSeed";
import { DashboardTab } from "./types";

interface OverviewPanelProps {
  treeStats: RecursiveAggregationResult;
  totalPmiBags: number;
  hospitalsOnly: HospitalFacility[];
  bloodStocks: BloodStockItem[];
  onSwitchTab: (tab: DashboardTab) => void;
  onSelectHospital: (id: string) => void;
}

const REGION_FILTERS: Array<"Semua" | SurabayaRegion> = [
  "Semua",
  "Pusat",
  "Timur",
  "Selatan",
  "Barat",
  "Utara",
];

export const OverviewPanel = memo(function OverviewPanel({
  treeStats,
  totalPmiBags,
  hospitalsOnly,
  bloodStocks,
  onSwitchTab,
  onSelectHospital,
}: OverviewPanelProps) {
  const [regionFilter, setRegionFilter] = useState<"Semua" | SurabayaRegion>("Semua");
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPausedHover, setIsPausedHover] = useState(false);

  const filteredHospitals = useMemo(
    () =>
      regionFilter === "Semua"
        ? hospitalsOnly
        : hospitalsOnly.filter((h) => h.region === regionFilter),
    [hospitalsOnly, regionFilter]
  );

  // Reset slide index when filter changes
  useEffect(() => {
    setSlideIdx(0);
  }, [regionFilter, filteredHospitals.length]);

  // Smooth Auto-Slide Loop per single hospital (Real-time synced with 3D Map!)
  useEffect(() => {
    if (isPausedHover || filteredHospitals.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((curr) => (curr + 1) % filteredHospitals.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [isPausedHover, filteredHospitals.length]);

  const currentRs = filteredHospitals[slideIdx] ?? filteredHospitals[0] ?? hospitalsOnly[0];

  const donutSegments = useMemo(() => {
    const total = Math.max(1, totalPmiBags);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return bloodStocks.map((item) => {
      const frac = item.bags / total;
      const dash = frac * circumference;
      const seg = {
        ...item,
        pct: Math.round(frac * 100),
        dasharray: `${Math.max(4, dash - 3)} ${circumference}`,
        dashoffset: -offset,
      };
      offset += dash;
      return seg;
    });
  }, [bloodStocks, totalPmiBags]);

  const rsIcuUsed = currentRs ? Math.max(0, currentRs.icuTotal - currentRs.icuFree) : 0;
  const rsIcuPct = currentRs
    ? Math.round((rsIcuUsed / Math.max(1, currentRs.icuTotal)) * 100)
    : 0;
  const rsIgdPct = currentRs
    ? Math.min(100, Math.round((currentRs.igdQueueCount / 6) * 100))
    : 0;
  const rsBloodPct = currentRs
    ? Math.min(100, Math.round((currentRs.bloodStockBags / 15) * 100))
    : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Clean Modern Medical Command Banner (Zero noisy dashed circles!) */}
      <section className="relative rounded-[24px] bg-gradient-to-r from-[#0B3E70] via-[#1365B0] to-[#009CC4] text-white overflow-hidden shadow-card-sky">
        <div className="pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full bg-cyan-300/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-8 w-72 h-72 rounded-full bg-sky-200/15 blur-3xl" />

        <div className="grid grid-cols-1 md:grid-cols-12 items-center px-5 sm:px-8 pt-6 md:py-0">
          <div className="md:col-span-7 md:py-7 space-y-3 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[11px] font-semibold text-cyan-50">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-cyan-200" />
              <span>Pantauan Real-Time · 13 RS &amp; UDD PMI Surabaya</span>
            </div>

            <h2 className="text-lg sm:text-2xl font-extrabold leading-snug max-w-md tracking-tight">
              Layanan Rumah Sakit &amp; Ketersediaan Darah Kota Surabaya
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => onSwitchTab("map")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0B3E70] font-bold text-xs hover:bg-sky-50 shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-4 h-4 text-[#1B84F2]" />
                Buka Live Mapping RS
              </button>

              <button
                onClick={() => onSwitchTab("register")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/14 border border-white/30 text-white font-semibold text-xs hover:bg-white/22 transition cursor-pointer whitespace-nowrap"
              >
                Registrasi Pasien
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center md:justify-end items-end pt-4 md:pt-4 relative z-10">
            <div className="relative w-56 sm:w-64 overflow-hidden">
              <img
                src={assetPath("/images/doctor-slide-2.jpg")}
                alt="Dokter Layanan SuraMed"
                width={260}
                height={208}
                decoding="async"
                fetchPriority="high"
                className="w-full h-44 sm:h-52 object-cover object-top"
                style={{
                  maskImage:
                    "linear-gradient(to right, transparent 0%, black 18%, black 86%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, black 18%, black 86%, transparent 100%)",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3 Metric KPI Cards with Interactive Lift & Crisp Telemetry */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center gap-3.5 border border-slate-200/70 hover:border-[#1B84F2]/40 hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-11 h-11 rounded-xl bg-[#EEF6FF] text-[#1B84F2] flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 font-semibold">Bed ICU Tersedia</p>
            <p className="text-lg font-extrabold text-[#0B3960] tabular-nums">
              {treeStats.freeBeds}{" "}
              <span className="text-xs font-semibold text-slate-400">
                / {treeStats.totalBeds} bed
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center gap-3.5 border border-slate-200/70 hover:border-[#1B84F2]/40 hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 font-semibold">Antrean IGD Aktif</p>
            <p className="text-lg font-extrabold text-[#0B3960] tabular-nums">
              {treeStats.igdWaiting}{" "}
              <span className="text-xs font-semibold text-slate-400">pasien</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center gap-3.5 border border-slate-200/70 hover:border-rose-200 hover:-translate-y-0.5 transition-all duration-200">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-slate-500 font-semibold">Stok Darah PMI</p>
            <p className="text-lg font-extrabold text-[#0B3960] tabular-nums">
              {totalPmiBags}{" "}
              <span className="text-xs font-semibold text-slate-400">kantong</span>
            </p>
          </div>
        </div>
      </section>

      {/* 2 Analytical Cards: LEFT = Auto-Sliding Per-Hospital Live Spotlight, RIGHT = PMI Blood Donut */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* AUTO-SLIDE REAL-TIME HOSPITAL OCCUPANCY SPOTLIGHT (1 RS Per Slide, Loops Cleanly!) */}
        <div
          onMouseEnter={() => setIsPausedHover(true)}
          onMouseLeave={() => setIsPausedHover(false)}
          className="xl:col-span-7 bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-100/80 flex flex-col justify-between min-w-0 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Okupansi Real-Time Rumah Sakit Surabaya
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tersinkron langsung dengan Live Mapping RS · berganti otomatis
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
                {filteredHospitals.length > 0 ? `${slideIdx + 1} / ${filteredHospitals.length}` : "0"}
              </span>
              <button
                type="button"
                onClick={() =>
                  setSlideIdx((curr) =>
                    curr === 0 ? Math.max(0, filteredHospitals.length - 1) : curr - 1
                  )
                }
                aria-label="Rumah sakit sebelumnya"
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSlideIdx((curr) => (curr + 1) % Math.max(1, filteredHospitals.length))
                }
                aria-label="Rumah sakit berikutnya"
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Surabaya Region Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {REGION_FILTERS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap cursor-pointer ${
                  regionFilter === reg
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          {/* Single-Hospital Clear Visual Spotlight Card (Auto-Slides Smoothly) */}
          {currentRs && (
            <div
              key={currentRs.id}
              className="rounded-2xl bg-[#F4F9FE] border border-sky-100 p-4 space-y-4 animate-[fadeIn_0.35s_ease]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white text-[#2B9FD9] border border-sky-100 shadow-xs flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                      {currentRs.name}
                    </h4>
                    <p className="text-[11px] font-medium text-slate-500 truncate">
                      Surabaya {currentRs.region} · {currentRs.district}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                    currentRs.status === "kritis"
                      ? "bg-rose-100 text-rose-700"
                      : currentRs.status === "padat"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {currentRs.status === "kritis"
                    ? "Kritis / Penuh"
                    : currentRs.status === "padat"
                      ? "Mulai Padat"
                      : "Tersedia"}
                </span>
              </div>

              {/* Clean Horizontal Real-Time Metric Bars for this single RS */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                      <Bed className="w-3.5 h-3.5 text-[#5B6CE2]" />
                      Okupansi Bed ICU
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {rsIcuUsed} terisi ·{" "}
                      <span className="text-emerald-600">{currentRs.icuFree} kosong</span> /{" "}
                      {currentRs.icuTotal}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-white border border-slate-200/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5B6CE2] to-[#38BDF8] transition-all duration-500"
                      style={{ width: `${Math.max(4, rsIcuPct)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                        <Activity className="w-3.5 h-3.5 text-sky-500" />
                        Antrean IGD
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {currentRs.igdQueueCount} pasien
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white border border-slate-200/70 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#38BDF8] transition-all duration-500"
                        style={{ width: `${Math.max(6, rsIgdPct)}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                        <Droplets className="w-3.5 h-3.5 text-rose-500" />
                        Cadangan Darah RS
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {currentRs.bloodStockBags} kantong
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white border border-slate-200/70 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-400 transition-all duration-500"
                        style={{ width: `${Math.max(8, rsBloodPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-200/60">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <Pill className="w-3.5 h-3.5 text-emerald-500" />
                  Antrean Farmasi: <strong className="text-slate-800">{currentRs.pharmacyQueueCount}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectHospital(currentRs.id);
                    onSwitchTab("hospital");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-xs font-bold text-[#1A84BC] transition cursor-pointer"
                >
                  Lihat Layanan RS
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Smooth Progress Indicator Dots */}
          <div className="flex items-center justify-center gap-1.5">
            {filteredHospitals.map((rs, idx) => (
              <button
                key={rs.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                title={rs.shortName}
                aria-label={`Tampilkan ${rs.shortName}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === slideIdx
                    ? "w-6 bg-[#2B9FD9]"
                    : "w-1.5 bg-slate-200 hover:bg-sky-300"
                }`}
              />
            ))}
          </div>
        </div>

        {/* PMI Blood Stock Donut Chart */}
        <div className="xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-100/80 flex flex-col justify-between min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Komposisi Stok Darah PMI</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                UDD PMI Kota Surabaya · Embong Ploso
              </p>
            </div>
            <button
              onClick={() => onSwitchTab("pmi_ds")}
              className="text-xs font-semibold text-slate-500 hover:text-[#2B9FD9] bg-slate-50 hover:bg-sky-50 px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Detail
            </button>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative w-36 h-36 sm:w-40 sm:h-40">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle cx="70" cy="70" r="56" fill="none" stroke="#EDF2F9" strokeWidth="16" />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.type}
                    cx="70"
                    cy="70"
                    r="56"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeDasharray={seg.dasharray}
                    strokeDashoffset={seg.dashoffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-extrabold text-slate-900">{totalPmiBags}</span>
                <span className="text-[11px] font-medium text-slate-400">kantong</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5 pt-3 border-t border-slate-100 text-[11px] text-center">
            {donutSegments.map((seg) => (
              <div key={seg.type} className="min-w-0">
                <span className="inline-flex items-center justify-center gap-1 text-slate-500 font-semibold">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.type}
                </span>
                <p className="font-extrabold text-slate-900 mt-0.5">{seg.pct}%</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
});

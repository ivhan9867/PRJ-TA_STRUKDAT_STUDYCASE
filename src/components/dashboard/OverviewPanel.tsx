"use client";

import { memo, useMemo } from "react";
import { Activity, Droplets, HeartPulse, Map as MapIcon, Pause, Play, Sparkles } from "lucide-react";
import { assetPath } from "@/lib/assetPath";
import { RecursiveAggregationResult } from "@/core/structures";
import { BloodStockItem, HospitalFacility } from "@/data/surabayaSeed";
import { DashboardTab } from "./types";

interface OverviewPanelProps {
  simRunning: boolean;
  canControlSandbox: boolean;
  treeStats: RecursiveAggregationResult;
  totalPmiBags: number;
  hospitalsOnly: HospitalFacility[];
  bloodStocks: BloodStockItem[];
  onToggleSim: () => void;
  onSwitchTab: (tab: DashboardTab) => void;
  onSelectHospital: (id: string) => void;
}

const BAR_SHORT_LABELS: Record<string, string> = {
  soetomo: "Soetomo",
  rsua: "RSUA",
  ramelan: "Ramelan",
  jemursari: "Jemur",
  premier: "Premier",
  husada: "Husada",
  mojokerto: "Mojokerto",
  nganjuk: "Nganjuk",
  malang: "Malang",
};

export const OverviewPanel = memo(function OverviewPanel({
  simRunning,
  canControlSandbox,
  treeStats,
  totalPmiBags,
  hospitalsOnly,
  bloodStocks,
  onToggleSim,
  onSwitchTab,
  onSelectHospital,
}: OverviewPanelProps) {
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

  const occupiedOverallPct = Math.round(
    ((treeStats.totalBeds - treeStats.freeBeds) / Math.max(1, treeStats.totalBeds)) * 100
  );

  return (
    <div className="space-y-5">
      {/* Vibrant Sky-Cyan Welcome Banner */}
      <section className="relative rounded-[26px] bg-gradient-to-r from-[#56C6EC] via-[#3EB5E4] to-[#2B9FD9] text-white overflow-hidden shadow-card-sky">
        <div className="pointer-events-none absolute -top-16 left-1/3 w-64 h-64 rounded-full border border-white/15" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-80 h-80 rounded-full border border-white/15" />

        <div className="grid grid-cols-1 md:grid-cols-12 items-center px-6 sm:px-8 pt-6 md:py-0">
          <div className="md:col-span-7 md:py-7 space-y-3 z-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-50/95">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {simRunning
                  ? "Live Sandbox Aktif · Data Sintetis Berjalan"
                  : "Pengingat · Surabaya SDG 3 Command Center"}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold leading-snug max-w-md">
              {simRunning
                ? "Simulasi 3D RS & PMI Surabaya Sedang Berjalan Live!"
                : "Pantau & Simulasikan Layanan RS & PMI Surabaya Hari Ini?"}
            </h2>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => onSwitchTab("map")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#1E8CC5] font-bold text-xs hover:bg-sky-50 shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-4 h-4" />
                Buka 3D Sandbox
              </button>

              {canControlSandbox && (
                <button
                  onClick={onToggleSim}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 border border-white/40 text-white font-semibold text-xs hover:bg-white/25 transition cursor-pointer whitespace-nowrap"
                >
                  {simRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Play Simulasi
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-5 flex justify-center md:justify-end items-end pt-3 md:pt-4">
            <img
              src={assetPath("/images/doctor-dashboard.jpg")}
              alt="Dokter Koordinator Dashboard"
              width={260}
              height={208}
              decoding="async"
              fetchPriority="high"
              className="h-44 sm:h-52 w-auto object-cover object-top"
              style={{
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 16%, black 90%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 16%, black 90%, transparent 100%)",
              }}
            />
          </div>
        </div>
      </section>

      {/* 3 Metric KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center gap-3 border border-slate-100/80">
          <div className="w-10 h-10 rounded-full bg-[#EAF6FE] text-[#32A4DF] flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400 font-medium">Bed ICU Kosong</p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900">
              {treeStats.freeBeds}{" "}
              <span className="text-xs font-semibold text-slate-400">
                / {treeStats.totalBeds} bed
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center gap-3 border border-slate-100/80">
          <div className="w-10 h-10 rounded-full bg-[#EAF6FE] text-[#32A4DF] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400 font-medium">Antrean IGD Aktif</p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900">
              {treeStats.igdWaiting}{" "}
              <span className="text-xs font-semibold text-slate-400">pasien</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center gap-3 border border-slate-100/80">
          <div className="w-10 h-10 rounded-full bg-[#EAF6FE] text-[#32A4DF] flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400 font-medium">Stok Darah PMI</p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900">
              {totalPmiBags}{" "}
              <span className="text-xs font-semibold text-slate-400">kantong</span>
            </p>
          </div>
        </div>
      </section>

      {/* 2 Analytical Chart Cards */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Capsule Bar Chart */}
        <div className="xl:col-span-6 bg-white rounded-2xl p-5 shadow-soft border border-slate-100/80 flex flex-col justify-between min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Okupansi ICU &amp; Beban RS Surabaya
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Klik bar RS untuk Denah Unit ({treeStats.recursiveCalls} calls rekursif)
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-500 bg-emerald-50 px-2.5 py-1 rounded-full shrink-0">
              Live
            </span>
          </div>

          <div className="my-6 grid grid-cols-6 gap-1.5 items-end h-40">
            {hospitalsOnly.slice(0, 6).map((rs) => {
              const occupiedPct = Math.round(
                ((rs.icuTotal - rs.icuFree) / Math.max(1, rs.icuTotal)) * 100
              );
              const igdPct = Math.min(95, Math.max(20, rs.igdQueueCount * 12));
              return (
                <button
                  key={rs.id}
                  onClick={() => {
                    onSelectHospital(rs.id);
                    onSwitchTab("hospital");
                  }}
                  className="flex flex-col items-center gap-2 group cursor-pointer min-w-0"
                  title={`${rs.name} — ICU terisi ${occupiedPct}%, IGD ${rs.igdQueueCount} pasien`}
                >
                  <div className="w-full flex items-end justify-center gap-1 h-32">
                    <div className="w-2 sm:w-2.5 h-full rounded-full bg-[#EDF2F9] flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-full bg-[#5B6CE2] transition-all duration-500 group-hover:brightness-110"
                        style={{ height: `${occupiedPct}%` }}
                      />
                    </div>
                    <div className="w-2 sm:w-2.5 h-full rounded-full bg-[#EDF2F9] flex items-end overflow-hidden">
                      <div
                        className="w-full rounded-full bg-[#4FC3F7] transition-all duration-500 group-hover:brightness-110"
                        style={{ height: `${igdPct}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 group-hover:text-[#2B9FD9] truncate w-full text-center">
                    {BAR_SHORT_LABELS[rs.id] ?? rs.shortName}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs">
            <div>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2 h-2 rounded-full bg-[#5B6CE2]" />
                ICU Terisi
              </span>
              <p className="font-extrabold text-slate-900 mt-0.5">{occupiedOverallPct}%</p>
            </div>
            <div>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2 h-2 rounded-full bg-[#4FC3F7]" />
                Beban IGD
              </span>
              <p className="font-extrabold text-slate-900 mt-0.5">{treeStats.igdWaiting} antre</p>
            </div>
            <div>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                ICU Kosong
              </span>
              <p className="font-extrabold text-slate-900 mt-0.5">{treeStats.freeBeds} bed</p>
            </div>
          </div>
        </div>

        {/* PMI Blood Stock Donut Chart */}
        <div className="xl:col-span-6 bg-white rounded-2xl p-5 shadow-soft border border-slate-100/80 flex flex-col justify-between min-w-0">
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
              Lihat Detail
            </button>
          </div>

          <div className="my-4 flex items-center justify-center">
            <div className="relative w-40 h-40">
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

          <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-xs">
            {donutSegments.slice(0, 4).map((seg) => (
              <div key={seg.type}>
                <span className="flex items-center gap-1.5 text-slate-400">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  Gol {seg.type}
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

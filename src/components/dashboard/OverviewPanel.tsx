"use client";

import { memo, useMemo, useState } from "react";
import {
  Activity,
  Ambulance,
  Bike,
  Car,
  Droplets,
  FastForward,
  HeartPulse,
  Map as MapIcon,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { assetPath } from "@/lib/assetPath";
import { RecursiveAggregationResult } from "@/core/structures";
import { BloodStockItem, HospitalFacility, SurabayaRegion } from "@/data/surabayaSeed";
import { DashboardTab, SimSpeedMultiplier } from "./types";

interface OverviewPanelProps {
  simRunning: boolean;
  simSpeed: SimSpeedMultiplier;
  activeVehicles: {
    motor: number;
    car: number;
    ambulance: number;
    pmi: number;
    total: number;
  };
  totalPatientsCount: number;
  canControlSandbox: boolean;
  treeStats: RecursiveAggregationResult;
  totalPmiBags: number;
  hospitalsOnly: HospitalFacility[];
  bloodStocks: BloodStockItem[];
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: SimSpeedMultiplier) => void;
  onResetEmptySim: () => void;
  onLoadDemoSeed: () => void;
  onSwitchTab: (tab: DashboardTab) => void;
  onSelectHospital: (id: string) => void;
}

const BAR_SHORT_LABELS: Record<string, string> = {
  soetomo: "Soetomo",
  husada: "Husada",
  siloam: "Siloam",
  adihusada: "AdiHsd",
  rsua: "RSUA",
  haji: "Haji",
  premier: "Premier",
  ramelan: "Ramelan",
  jemursari: "Jemur",
  national: "Natl",
  bdh: "BDH",
  soewandhie: "Swndh",
  mitrakenjeran: "Kenjr",
};

const REGION_FILTERS: Array<"Semua" | SurabayaRegion> = [
  "Semua",
  "Pusat",
  "Timur",
  "Selatan",
  "Barat",
  "Utara",
];

const SPEED_OPTIONS: SimSpeedMultiplier[] = [1, 3, 10, 30];

export const OverviewPanel = memo(function OverviewPanel({
  simRunning,
  simSpeed,
  activeVehicles,
  totalPatientsCount,
  canControlSandbox,
  treeStats,
  totalPmiBags,
  hospitalsOnly,
  bloodStocks,
  onToggleSim,
  onChangeSimSpeed,
  onResetEmptySim,
  onLoadDemoSeed,
  onSwitchTab,
  onSelectHospital,
}: OverviewPanelProps) {
  const [regionFilter, setRegionFilter] = useState<"Semua" | SurabayaRegion>("Semua");

  const filteredHospitals = useMemo(
    () =>
      regionFilter === "Semua"
        ? hospitalsOnly
        : hospitalsOnly.filter((h) => h.region === regionFilter),
    [hospitalsOnly, regionFilter]
  );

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
    <div className="space-y-4 sm:space-y-5">
      {/* Vibrant Sky-Cyan Welcome Banner */}
      <section className="relative rounded-[24px] bg-gradient-to-r from-[#56C6EC] via-[#3EB5E4] to-[#2B9FD9] text-white overflow-hidden shadow-card-sky">
        <div className="pointer-events-none absolute -top-16 left-1/3 w-64 h-64 rounded-full border border-white/15" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-80 h-80 rounded-full border border-white/15" />

        <div className="grid grid-cols-1 md:grid-cols-12 items-center px-5 sm:px-8 pt-6 md:py-0">
          <div className="md:col-span-7 md:py-7 space-y-3 z-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-50/95">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {simRunning
                  ? `Auto-NPC Aktif (${simSpeed}x Real-Time) · ${activeVehicles.total} Kendaraan di Jalan`
                  : "Simulasi Dijeda · 13 RS Rujukan Kota Surabaya"}
              </span>
            </div>

            <h2 className="text-lg sm:text-2xl font-extrabold leading-snug max-w-md">
              Simulasi 3D Kota Surabaya: 13 Rumah Sakit &amp; UDD PMI Terpadu
            </h2>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => onSwitchTab("map")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#1E8CC5] font-bold text-xs hover:bg-sky-50 shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-4 h-4" />
                Buka Peta 3D Surabaya
              </button>

              {canControlSandbox && (
                <button
                  onClick={onToggleSim}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 border border-white/40 text-white font-semibold text-xs hover:bg-white/25 transition cursor-pointer whitespace-nowrap"
                >
                  {simRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause NPC
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Play NPC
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
              className="h-36 sm:h-48 w-auto object-cover object-top"
              style={{
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 18%, black 88%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 18%, black 88%, transparent 100%)",
              }}
            />
          </div>
        </div>
      </section>

      {/* Live Synthetic NPC Telemetry & RBAC-Gated Control Strip */}
      <section className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-soft border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-extrabold text-slate-800 mr-1">Jalan SBY:</span>
          <span
            title="Warga naik Motor menuju RS"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold"
          >
            <Bike className="w-3.5 h-3.5" />
            <span>Motor {activeVehicles.motor}</span>
          </span>
          <span
            title="Warga naik Mobil Pribadi menuju RS"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold"
          >
            <Car className="w-3.5 h-3.5" />
            <span>Mobil {activeVehicles.car}</span>
          </span>
          <span
            title="Ambulans Darurat / Rujukan 112"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 text-red-600 font-bold"
          >
            <Ambulance className="w-3.5 h-3.5" />
            <span>Amb {activeVehicles.ambulance}</span>
          </span>
          <span
            title="Mobil Distribusi Darah UDD PMI"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>PMI {activeVehicles.pmi}</span>
          </span>
          <span className="text-[11px] font-semibold text-slate-400 pl-1">
            · Pasien RS: <strong className="text-slate-700">{totalPatientsCount}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {canControlSandbox ? (
            <>
              <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl">
                <FastForward className="w-3 h-3 text-slate-400 mx-1.5" />
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    onClick={() => onChangeSimSpeed(sp)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                      simSpeed === sp
                        ? "bg-[#2B9FD9] text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              <button
                onClick={onResetEmptySim}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Reset 0
              </button>
              <button
                onClick={onLoadDemoSeed}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#EAF6FE] hover:bg-sky-100 text-[#1A84BC] cursor-pointer"
              >
                + Demo 10
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Mode Pantau ({simRunning ? `Live ${simSpeed}x` : "Dijeda"})
            </span>
          )}
        </div>
      </section>

      {/* 3 Metric KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center gap-3 border border-slate-100/80">
          <div className="w-10 h-10 rounded-full bg-[#EAF6FE] text-[#32A4DF] flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400 font-medium">Bed ICU Kosong (13 RS)</p>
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
        {/* Capsule Bar Chart fitting all 13 RS cleanly without horizontal scrollbar on Desktop! */}
        <div className="xl:col-span-7 bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-100/80 flex flex-col justify-between min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Okupansi 13 RS Kota Surabaya
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Klik bar RS untuk buka Dashboard Nakes ({treeStats.recursiveCalls} calls DFS)
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full shrink-0">
              {filteredHospitals.length} RS
            </span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-3 pb-1">
            {REGION_FILTERS.map((reg) => (
              <button
                key={reg}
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

          <div className="my-4 overflow-x-auto no-scrollbar pb-1">
            <div
              className="grid gap-1 sm:gap-1.5 items-end h-40"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, filteredHospitals.length)}, minmax(28px, 1fr))`,
              }}
            >
              {filteredHospitals.map((rs) => {
                const occupiedPct = Math.round(
                  ((rs.icuTotal - rs.icuFree) / Math.max(1, rs.icuTotal)) * 100
                );
                const igdPct =
                  rs.igdQueueCount === 0 ? 6 : Math.min(96, Math.max(18, rs.igdQueueCount * 18));
                return (
                  <button
                    key={rs.id}
                    onClick={() => {
                      onSelectHospital(rs.id);
                      onSwitchTab("hospital");
                    }}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer min-w-0"
                    title={`${rs.name} (${rs.region}) — ICU terisi ${occupiedPct}%, IGD ${rs.igdQueueCount} pasien`}
                  >
                    <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-32">
                      <div className="w-2 h-full rounded-full bg-[#EDF2F9] flex items-end overflow-hidden">
                        <div
                          className="w-full rounded-full bg-[#5B6CE2] transition-all duration-500 group-hover:brightness-110"
                          style={{ height: `${Math.max(occupiedPct, 4)}%` }}
                        />
                      </div>
                      <div className="w-2 h-full rounded-full bg-[#EDF2F9] flex items-end overflow-hidden">
                        <div
                          className="w-full rounded-full bg-[#4FC3F7] transition-all duration-500 group-hover:brightness-110"
                          style={{ height: `${igdPct}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-[9.5px] font-semibold text-slate-500 group-hover:text-[#2B9FD9] truncate w-full text-center">
                      {BAR_SHORT_LABELS[rs.id] ?? rs.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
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

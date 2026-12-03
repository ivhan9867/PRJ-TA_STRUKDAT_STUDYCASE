"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Building2, Droplets, Ticket } from "lucide-react";

interface WaveStep {
  step: string;
  title: string;
  desc: string;
  icon: typeof Ticket;
  /** Desktop node position as % of the 1120x380 SVG stage */
  nodeLeftPct: number;
  nodeTopPct: number;
  /** Whether text sits above the wave trough or below the wave peak */
  textPosition: "top" | "bottom";
  colLeftPct: number;
}

const WORKFLOW_STEPS: WaveStep[] = [
  {
    step: "1",
    title: "Registrasi & Nomor Antrean",
    desc: "Pasien mengisi keluhan, memilih RS tujuan di Surabaya, lalu langsung menerima nomor antrean dan struk digital.",
    icon: Ticket,
    nodeLeftPct: 12.5,
    nodeTopPct: 68.4,
    textPosition: "top",
    colLeftPct: 0,
  },
  {
    step: "2",
    title: "Pemeriksaan & Cek Bed ICU",
    desc: "Tenaga kesehatan memeriksa kegawatan pasien, menempatkan ke bed tersedia, atau mencarikan RS alternatif bila penuh.",
    icon: Building2,
    nodeLeftPct: 37.5,
    nodeTopPct: 27.6,
    textPosition: "bottom",
    colLeftPct: 25,
  },
  {
    step: "3",
    title: "Pemantauan & Cek Stok Darah",
    desc: "Tanda vital pasien dipantau berkala; bila membutuhkan transfusi dan stok RS menipis, permintaan langsung diteruskan ke PMI.",
    icon: Activity,
    nodeLeftPct: 62.5,
    nodeTopPct: 67.1,
    textPosition: "top",
    colLeftPct: 50,
  },
  {
    step: "4",
    title: "Distribusi Darah & Surat Medis",
    desc: "Unit PMI mengirim darah lewat rute tercepat hingga diterima di RS, dilanjutkan obat serta penerbitan surat resmi.",
    icon: Droplets,
    nodeLeftPct: 87.5,
    nodeTopPct: 30.3,
    textPosition: "bottom",
    colLeftPct: 75,
  },
];

function HexagonBadge({
  Icon,
  active,
}: {
  Icon: typeof Ticket;
  active: boolean;
}) {
  return (
    <div
      className="relative w-16 h-16 flex items-center justify-center transition-transform duration-300"
      style={{
        transform: active ? "scale(1.12)" : "scale(1)",
        filter: active
          ? "drop-shadow(0 12px 22px rgba(14, 165, 233, 0.42))"
          : "drop-shadow(0 10px 18px rgba(15, 118, 210, 0.22))",
      }}
    >
      <svg
        viewBox="0 0 80 80"
        className="w-full h-full"
        aria-hidden="true"
      >
        <path
          d="M 40,4 C 43,4 46,5 48,6.5 L 68,18 C 71,20 73,23 73,27 L 73,53 C 73,57 71,60 68,62 L 48,73.5 C 46,75 43,76 40,76 C 37,76 34,75 32,73.5 L 12,62 C 9,60 7,57 7,53 L 7,27 C 7,23 9,20 12,18 L 32,6.5 C 34,5 37,4 40,4 Z"
          fill={active ? "#0B69C2" : "#FFFFFF"}
          stroke={active ? "#38BDF8" : "#E0F2FE"}
          strokeWidth="2"
        />
      </svg>
      <Icon
        className={`w-6 h-6 absolute transition-colors duration-300 ${
          active ? "text-white" : "text-[#0B69C2]"
        }`}
      />
    </div>
  );
}

export function WorkflowWaveSection() {
  const [activeStep, setActiveStep] = useState<number | null>(null);

  return (
    <section
      id="alur"
      className="relative overflow-hidden bg-gradient-to-b from-[#F5FAFF] via-[#FBFDFF] to-[#EEF6FD] py-16 sm:py-22 border-t border-slate-100"
    >
      {/* Subtle decorative giant watermark in top-right corner echoing reference editorial vibe */}
      <span
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute top-6 right-10 text-[96px] font-light tracking-tighter text-slate-200/55 select-none leading-none"
      >
        04
      </span>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        {/* Clean Centered Header */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <div className="inline-flex items-center gap-3 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-[#1B66B2]">
            <span className="w-7 h-px bg-[#0099D8]/60" />
            <span>Alur Pelayanan Pasien</span>
            <span className="w-7 h-px bg-[#0099D8]/60" />
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B3960] tracking-tight">
            Alur Layanan Terpadu<span className="text-[#0099D8]">.</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Empat tahapan jelas dari pendaftaran pasien hingga pemantauan ruang rawat, koordinasi
            rujukan rumah sakit, dan distribusi pasokan darah PMI.
          </p>
        </div>

        {/* DESKTOP WAVY FLOWING PROCESS TIMELINE */}
        <div className="hidden lg:block relative w-full h-[380px] mt-12">
          {/* Flowing Blue Sine-Wave Curve SVG with Soft Ambient Shadow */}
          <svg
            viewBox="0 0 1120 380"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="suramedWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="35%" stopColor="#0284C7" />
                <stop offset="70%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#0EA5E9" />
              </linearGradient>
              <filter id="suramedWaveShadow" x="-5%" y="-20%" width="110%" height="160%">
                <feDropShadow
                  dx="0"
                  dy="12"
                  stdDeviation="6"
                  floodColor="#0284C7"
                  floodOpacity="0.16"
                />
              </filter>
            </defs>

            {/* Soft echo underline curve for depth */}
            <path
              d="M 10,236 C 65,259 95,271 140,271 C 235,271 325,116 420,116 C 515,116 605,266 700,266 C 795,266 885,126 980,126 C 1045,126 1078,147 1110,163"
              fill="none"
              stroke="#BAE6FD"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.55"
            />

            {/* Primary crisp blue flowing wave */}
            <path
              d="M 10,225 C 65,248 95,260 140,260 C 235,260 325,105 420,105 C 515,105 605,255 700,255 C 795,255 885,115 980,115 C 1045,115 1078,136 1110,152"
              fill="none"
              stroke="url(#suramedWaveGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              filter="url(#suramedWaveShadow)"
            />
          </svg>

          {/* 4 Interactive Step Blocks + Floating Hexagon Nodes Placed Directly on the Wave */}
          {WORKFLOW_STEPS.map((item, idx) => {
            const isActive = activeStep === idx;
            const isTop = item.textPosition === "top";

            return (
              <div
                key={item.step}
                onMouseEnter={() => setActiveStep(idx)}
                onMouseLeave={() => setActiveStep(null)}
                className="contents"
              >
                {/* Text + Oversized Ghosted Step Number */}
                <div
                  tabIndex={0}
                  onFocus={() => setActiveStep(idx)}
                  onBlur={() => setActiveStep(null)}
                  className="absolute w-[24.5%] px-4 outline-none cursor-pointer transition-transform duration-300"
                  style={{
                    left: `${item.colLeftPct}%`,
                    top: isTop ? "8px" : "196px",
                    transform: isActive ? "translateY(-4px)" : "translateY(0px)",
                  }}
                >
                  <div className="relative pr-8">
                    {/* Oversized Soft Ghosted Numeral (1 - 4) */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-5 right-0 text-[84px] font-black leading-none select-none transition-colors duration-300"
                      style={{
                        color: isActive ? "rgba(14, 165, 233, 0.22)" : "rgba(148, 163, 184, 0.20)",
                      }}
                    >
                      {item.step}
                    </span>

                    <h3
                      className="relative z-10 text-[15px] font-extrabold leading-snug transition-colors duration-300"
                      style={{ color: isActive ? "#0284C7" : "#0B3960" }}
                    >
                      {item.title}
                    </h3>
                    <p className="relative z-10 text-xs text-slate-500 leading-relaxed mt-2">
                      {item.desc}
                    </p>
                  </div>
                </div>

                {/* Floating White Hexagon Icon Node Directly on the Wave Peak / Valley */}
                <button
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  aria-label={`Tahap ${item.step}: ${item.title}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer outline-none"
                  style={{
                    left: `${item.nodeLeftPct}%`,
                    top: `${item.nodeTopPct}%`,
                  }}
                >
                  <HexagonBadge Icon={item.icon} active={isActive} />
                </button>
              </div>
            );
          })}
        </div>

        {/* MOBILE & TABLET CLEAN VERTICAL TIMELINE (Zero crowding on small screens!) */}
        <div className="lg:hidden mt-10 relative space-y-5 pl-4 sm:pl-6">
          <div
            aria-hidden="true"
            className="absolute left-[31px] sm:left-[39px] top-6 bottom-6 w-[2.5px] bg-gradient-to-b from-[#06B6D4] via-[#0284C7] to-[#1D4ED8] rounded-full opacity-40"
          />

          {WORKFLOW_STEPS.map((item, idx) => {
            const isActive = activeStep === idx;
            return (
              <div
                key={`mob-${item.step}`}
                onClick={() => setActiveStep(idx)}
                className="relative flex items-start gap-4 bg-white/90 rounded-2xl p-4 sm:p-5 border border-sky-100 shadow-sm"
              >
                <div className="shrink-0 -ml-2">
                  <HexagonBadge Icon={item.icon} active={isActive} />
                </div>

                <div className="relative flex-1 min-w-0 pr-6">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 right-0 text-5xl font-black text-slate-200/70 leading-none select-none"
                  >
                    {item.step}
                  </span>
                  <h3 className="relative z-10 text-sm font-extrabold text-[#0B3960]">
                    {item.title}
                  </h3>
                  <p className="relative z-10 text-xs text-slate-500 leading-relaxed mt-1.5">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Clean Bottom CTA + Subtle Divider Line Echoing Reference */}
        <div className="mt-10 pt-8 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 font-medium text-center sm:text-left">
            <span className="font-extrabold text-[#0B69C2]">SuraMed</span> · Alur penanganan cepat
            untuk masyarakat &amp; tenaga medis Surabaya
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-7 py-3 rounded-full bg-[#0F4C81] hover:bg-[#0B3B66] text-white font-bold text-xs sm:text-sm shadow-md shadow-sky-900/15 transition"
          >
            Masuk ke SuraMed Sekarang
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

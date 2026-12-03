"use client";

import { useState } from "react";
import { Bed, Droplets, HeartPulse, Navigation } from "lucide-react";

interface ServiceCardItem {
  num: string;
  label: string;
  desc: string;
  icon: typeof HeartPulse;
  accent: string;
  accentDark: string;
  glowRgb: string;
  softBg: string;
}

const CORE_SERVICES: ServiceCardItem[] = [
  {
    num: "01",
    label: "TRIASE IGD CEPAT",
    desc: "Registrasi pasien dan penentuan prioritas gawat darurat secara cepat agar kondisi kritis segera tertangani.",
    icon: HeartPulse,
    accent: "#06B6D4",
    accentDark: "#0891B2",
    glowRgb: "6, 182, 212",
    softBg: "#ECFEFF",
  },
  {
    num: "02",
    label: "KETERSEDIAAN BED ICU",
    desc: "Pantau ketersediaan ruang rawat intensif secara langsung di 13 rumah sakit rujukan Kota Surabaya.",
    icon: Bed,
    accent: "#0EA5E9",
    accentDark: "#0284C7",
    glowRgb: "14, 165, 233",
    softBg: "#F0F9FF",
  },
  {
    num: "03",
    label: "RUJUKAN ANTAR-RS",
    desc: "Bantu tenaga medis menemukan RS alternatif terdekat lengkap dengan rute perjalanan tercepat saat penuh.",
    icon: Navigation,
    accent: "#2563EB",
    accentDark: "#1D4ED8",
    glowRgb: "37, 99, 235",
    softBg: "#EFF6FF",
  },
  {
    num: "04",
    label: "STOK & DONOR PMI",
    desc: "Terhubung dengan UDD PMI Surabaya untuk memantau stok golongan darah, transfusi, dan jadwal donor.",
    icon: Droplets,
    accent: "#3B5BDB",
    accentDark: "#1E40AF",
    glowRgb: "59, 91, 219",
    softBg: "#EEF2FF",
  },
];

export function CoreServicesSection() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <section
      id="layanan"
      className="relative overflow-hidden bg-gradient-to-b from-[#F4F9FF] via-white to-[#F7FBFF] border-y border-slate-100 py-16 sm:py-22"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Clean Editorial Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <div className="inline-flex items-center gap-3 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-[#1B66B2]">
            <span className="w-6 h-px bg-[#1B66B2]/50" />
            <span>Pilar Layanan Kesehatan</span>
            <span className="w-6 h-px bg-[#1B66B2]/50" />
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B3960] tracking-tight">
            Layanan Utama <span className="font-light text-[#1B66B2]">SuraMed</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Empat pilar layanan untuk membantu masyarakat memperoleh penanganan tepat waktu
            sekaligus mendukung koordinasi tenaga kesehatan di seluruh Kota Surabaya.
          </p>
        </div>

        {/* 4 Infographic Folder-Tab Cards with Interactive Blue Focus Glow */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 sm:gap-8 items-stretch">
          {CORE_SERVICES.map((item, idx) => {
            const Icon = item.icon;
            const isActive = hoveredIdx === idx;

            return (
              <div
                key={item.num}
                tabIndex={0}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                className="group relative flex flex-col outline-none cursor-pointer transition-transform duration-300 ease-out"
                style={{
                  transform: isActive ? "translateY(-8px)" : "translateY(0px)",
                }}
              >
                {/* Signature Colored Blue Ambient Glow Behind Card (Intensifies on Hover/Focus!) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-1 top-10 -bottom-4 rounded-[28px] transition-all duration-300 ease-out"
                  style={{
                    background: `radial-gradient(ellipse at 65% 70%, rgba(${item.glowRgb}, ${
                      isActive ? 0.36 : 0.14
                    }) 0%, rgba(${item.glowRgb}, ${isActive ? 0.14 : 0.03}) 55%, transparent 78%)`,
                    filter: isActive ? "blur(18px)" : "blur(14px)",
                    transform: isActive ? "scale(1.06)" : "scale(1)",
                  }}
                />

                {/* Main Folder-Tab Card Shell */}
                <div className="relative z-10 flex flex-col flex-1">
                  {/* Curved Folder-Tab Top Silhouette SVG */}
                  <div className="relative w-full h-[64px] shrink-0">
                    <svg
                      viewBox="0 0 280 64"
                      preserveAspectRatio="none"
                      className="w-full h-full block overflow-visible"
                      aria-hidden="true"
                    >
                      {/* Colored Outer Folder Rim */}
                      <path
                        d="M 0,64 L 0,34 C 0,10 18,0 44,0 L 58,0 C 86,0 96,12 108,24 C 118,34 128,36 146,36 L 264,36 C 274,36 280,42 280,52 L 280,64 Z"
                        fill={item.accent}
                      />
                      {/* White Inner Folder Body Cutout */}
                      <path
                        d="M 0,64 L 0,38 C 0,16 17,7 43,7 L 57,7 C 82,7 92,18 104,30 C 114,40 125,43 144,43 L 264,43 C 273,43 280,49 280,58 L 280,64 Z"
                        fill="#FFFFFF"
                      />
                    </svg>

                    {/* Circular Number Badge (01 - 04) Nestled Inside Left Tab Arch */}
                    <div
                      className="absolute top-[18px] left-[22px] w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-extrabold tracking-tight transition-transform duration-300"
                      style={{
                        background: `linear-gradient(135deg, ${item.accent} 0%, ${item.accentDark} 100%)`,
                        boxShadow: isActive
                          ? `0 10px 24px rgba(${item.glowRgb}, 0.55)`
                          : `0 6px 16px rgba(${item.glowRgb}, 0.35)`,
                        transform: isActive ? "scale(1.08)" : "scale(1)",
                      }}
                    >
                      {item.num}
                    </div>
                  </div>

                  {/* Pure White Card Content Area */}
                  <div
                    className="relative flex-1 bg-white rounded-b-2xl px-6 pt-5 pb-8 text-center flex flex-col items-center transition-all duration-300"
                    style={{
                      boxShadow: isActive
                        ? `0 20px 38px -10px rgba(${item.glowRgb}, 0.28), 0 0 0 1.5px rgba(${item.glowRgb}, 0.35)`
                        : "0 12px 28px -12px rgba(15, 76, 129, 0.14), 0 0 0 1px rgba(226, 232, 240, 0.75)",
                    }}
                  >
                    {/* Crisp Centered Icon */}
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all duration-300"
                      style={{
                        backgroundColor: isActive ? item.softBg : "#F8FAFC",
                        color: isActive ? item.accentDark : "#1E293B",
                        transform: isActive ? "scale(1.1)" : "scale(1)",
                      }}
                    >
                      <Icon className="w-6 h-6 stroke-[1.9]" />
                    </div>

                    <h3
                      className="text-[13px] font-extrabold tracking-wide uppercase transition-colors duration-300"
                      style={{ color: isActive ? item.accentDark : "#0B3960" }}
                    >
                      {item.label}
                    </h3>

                    <p className="text-xs text-slate-500 leading-relaxed mt-2.5 flex-1">
                      {item.desc}
                    </p>
                  </div>

                  {/* Signature Protruding Bottom Accent Tab */}
                  <div
                    className="mx-auto h-2.5 rounded-b-lg transition-all duration-300"
                    style={{
                      width: isActive ? "78%" : "68%",
                      background: `linear-gradient(90deg, ${item.accent} 0%, ${item.accentDark} 100%)`,
                      boxShadow: isActive
                        ? `0 8px 18px rgba(${item.glowRgb}, 0.45)`
                        : `0 4px 10px rgba(${item.glowRgb}, 0.22)`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

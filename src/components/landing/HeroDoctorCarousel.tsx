"use client";

import { useEffect, useState } from "react";
import { Activity, Building2, Droplets, ShieldCheck } from "lucide-react";
import { assetPath } from "@/lib/assetPath";

interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  badgeTitle: string;
  badgeSub: string;
  secondaryTitle: string;
  secondarySub: string;
  accent: "cyan" | "rose" | "emerald";
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "slide-1",
    image: "/images/doctor-hero.jpg",
    alt: "Dokter Layanan IGD Surabaya",
    badgeTitle: "Cek Bed & IGD Real-Time",
    badgeSub: "13 RS Rujukan Kota Surabaya",
    secondaryTitle: "Respon Cepat 24/7",
    secondarySub: "Informasi antrean & ruang rawat",
    accent: "cyan",
  },
  {
    id: "slide-2",
    image: "/images/doctor-slide-2.jpg",
    alt: "Dokter Spesialis Koordinasi Rujukan",
    badgeTitle: "Rujukan Antar-RS Terarah",
    badgeSub: "Temukan RS terdekat yang tersedia",
    secondaryTitle: "Rekam Layanan Terpadu",
    secondarySub: "Struk antrean & surat medis resmi",
    accent: "emerald",
  },
  {
    id: "slide-3",
    image: "/images/doctor-slide-3.jpg",
    alt: "Tim Medis dan Perawat Surabaya",
    badgeTitle: "Ketersediaan Darah PMI",
    badgeSub: "Terhubung ke UDD PMI Surabaya",
    secondaryTitle: "Koordinasi Nakes Cepat",
    secondarySub: "Distribusi darah & jadwal donor",
    accent: "rose",
  },
];

export function HeroDoctorCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((curr) => (curr + 1) % HERO_SLIDES.length);
    }, 4400);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[activeIdx];

  return (
    <div className="relative w-full flex flex-col items-center lg:items-end justify-end pt-2 lg:pt-6 select-none">
      {/* Decorative Organic Glowing Halo & Architectural Rings Behind Doctor (Blends seamlessly!) */}
      <div className="pointer-events-none absolute -right-10 bottom-0 w-72 h-72 sm:w-88 sm:h-88 rounded-full bg-white/12 blur-2xl" />
      <div className="pointer-events-none absolute right-6 bottom-6 w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-white/20" />
      <div className="pointer-events-none absolute right-14 bottom-14 w-48 h-48 sm:w-64 sm:h-64 rounded-full border border-dashed border-white/25" />

      {/* Animated Contextual Floating Info Pills (Desktop) */}
      <div className="hidden lg:flex flex-col gap-3 absolute -left-6 top-10 z-20 max-w-[245px]">
        <div
          key={`top-${current.id}`}
          className="flex items-center gap-3 bg-white/96 backdrop-blur-md text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-xl border border-white/60 transition-all duration-500 animate-[fadeIn_0.5s_ease]"
        >
          <span
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              current.accent === "rose"
                ? "bg-rose-100 text-rose-600"
                : current.accent === "emerald"
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-cyan-100 text-[#009EB8]"
            }`}
          >
            {current.accent === "rose" ? (
              <Droplets className="w-4 h-4" />
            ) : current.accent === "emerald" ? (
              <Building2 className="w-4 h-4" />
            ) : (
              <Activity className="w-4 h-4" />
            )}
          </span>
          <div className="text-xs leading-snug">
            <p className="font-bold text-slate-900">{current.badgeTitle}</p>
            <p className="text-slate-500 text-[11px]">{current.badgeSub}</p>
          </div>
        </div>

        <div
          key={`bot-${current.id}`}
          className="flex items-center gap-3 bg-white/92 backdrop-blur-md text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg translate-x-5 border border-white/60 transition-all duration-500"
        >
          <span className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <div className="text-xs leading-snug">
            <p className="font-bold text-slate-900">{current.secondaryTitle}</p>
            <p className="text-slate-500 text-[11px]">{current.secondarySub}</p>
          </div>
        </div>
      </div>

      {/* Organic Curved Arch Portrait Stage with Smooth Horizontal Slide Track (Loops cleanly!) */}
      <div className="relative w-full max-w-[330px] sm:max-w-[385px] lg:max-w-[405px]">
        <div
          className="relative overflow-hidden rounded-t-[140px] rounded-b-2xl lg:rounded-b-none border-t border-x border-white/30 bg-gradient-to-b from-white/15 to-transparent shadow-2xl shadow-cyan-950/20"
          style={{
            maskImage:
              "linear-gradient(to bottom, black 0%, black 86%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 86%, transparent 100%)",
          }}
        >
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${activeIdx * 100}%)` }}
          >
            {HERO_SLIDES.map((slide, idx) => (
              <div key={slide.id} className="w-full shrink-0 relative">
                <img
                  src={assetPath(slide.image)}
                  alt={slide.alt}
                  decoding="async"
                  fetchPriority={idx === 0 ? "high" : "auto"}
                  className="w-full h-[290px] sm:h-[365px] lg:h-[385px] object-cover object-top"
                  style={{
                    maskImage:
                      "radial-gradient(ellipse 88% 92% at 50% 42%, black 66%, transparent 100%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 88% 92% at 50% 42%, black 66%, transparent 100%)",
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Clean Slide Indicator Dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/35 backdrop-blur-md border border-white/20">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Tampilkan slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeIdx === idx ? "w-6 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

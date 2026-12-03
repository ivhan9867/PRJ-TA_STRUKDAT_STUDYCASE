"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { assetPath } from "@/lib/assetPath";

interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  label: string;
  objectPosition: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "care-1",
    image: "/images/hero-care-1.jpg",
    alt: "Dokter Indonesia mendampingi pasien rawat inap dengan penuh perhatian",
    label: "Layanan Rawat & IGD Siaga",
    objectPosition: "object-[72%_22%] sm:object-[66%_20%] lg:object-[62%_20%]",
  },
  {
    id: "care-2",
    image: "/images/hero-care-2.jpg",
    alt: "Dokter spesialis dan perawat berkoordinasi di rumah sakit modern Surabaya",
    label: "Koordinasi Tim Medis 13 RS",
    objectPosition: "object-[72%_18%] sm:object-[66%_16%] lg:object-[62%_16%]",
  },
  {
    id: "care-3",
    image: "/images/hero-care-3.jpg",
    alt: "Dokter berkonsultasi hangat dengan pasien di ruang pemeriksaan modern",
    label: "Konsultasi & Rujukan Terpadu",
    objectPosition: "object-[74%_20%] sm:object-[66%_18%] lg:object-[62%_18%]",
  },
];

export function HeroDoctorCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((curr) => (curr + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goPrev = () =>
    setActiveIdx((curr) => (curr - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setActiveIdx((curr) => (curr + 1) % HERO_SLIDES.length);

  return (
    <section
      id="beranda"
      className="relative overflow-hidden bg-[#F5FAFF] select-none"
    >
      {/* Full-bleed looping real-hospital photography layer (Desktop & Tablet) */}
      <div className="hidden md:block absolute inset-0 z-0">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIdx;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            >
              <img
                src={assetPath(slide.image)}
                alt={slide.alt}
                decoding="async"
                fetchPriority={idx === 0 ? "high" : "auto"}
                className={`w-full h-full object-cover ${slide.objectPosition}`}
              />
            </div>
          );
        })}

        {/* Silky clinical left-to-right white-ice fade so headline reads effortlessly like the reference */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #F4F9FE 0%, rgba(246,251,255,0.97) 34%, rgba(248,252,255,0.82) 48%, rgba(255,255,255,0.18) 65%, rgba(255,255,255,0) 80%)",
          }}
        />
        {/* Subtle bottom soft veil so the floating white 4-pillar bar sits gracefully */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white/85 via-white/30 to-transparent" />
      </div>

      {/* Subtle organic pale-blue glow on far-left edge */}
      <div className="pointer-events-none absolute -left-24 bottom-4 w-80 h-80 rounded-full bg-sky-200/35 blur-3xl z-0" />

      {/* Main Hero Content Grid */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pt-14 sm:pb-24 lg:pt-20 lg:pb-32">
        <div className="max-w-xl space-y-5">
          <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.12] tracking-tight">
            <span className="block text-[#0B3960]">Layanan Cepat.</span>
            <span className="block text-[#0B3960]">Penanganan Tepat.</span>
            <span className="block text-[#1B66B2]">Surabaya Lebih Sehat.</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md">
            Kami menghubungkan masyarakat dan tenaga kesehatan dengan 13 rumah sakit rujukan serta
            UDD PMI Kota Surabaya melalui informasi layanan yang cepat dan akurat.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#jaringan"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0F4C81] hover:bg-[#0B3B66] text-white font-bold text-xs sm:text-sm shadow-md shadow-sky-900/20 transition"
            >
              <MapPin className="w-4 h-4" />
              Live Mapping RS
            </a>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white/90 hover:bg-white border border-[#0F4C81]/35 text-[#0F4C81] font-bold text-xs sm:text-sm shadow-xs transition"
            >
              Masuk Sistem
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Mobile Clean Stacked Hospital Carousel (Zero text-photo collision on small screens!) */}
        <div className="md:hidden mt-7 relative rounded-2xl overflow-hidden shadow-lg border border-white/80 h-[230px] sm:h-[280px] bg-sky-50">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIdx;
            return (
              <div
                key={`mob-${slide.id}`}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  isActive ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
              >
                <img
                  src={assetPath(slide.image)}
                  alt={slide.alt}
                  decoding="async"
                  className="w-full h-full object-cover object-[76%_20%]"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Subtle Glass Carousel Controls (Desktop: neatly seated top-right/bottom-right above floating bar) */}
      <div className="hidden md:flex items-center gap-2 absolute bottom-16 right-6 lg:right-10 z-20 px-3 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-slate-200/80 text-[#0B3960] shadow-md">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Slide sebelumnya"
          className="p-0.5 rounded-full hover:bg-sky-100 transition cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-1.5 px-1">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={`dot-${slide.id}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={slide.label}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeIdx === idx ? "w-5 bg-[#0F4C81]" : "w-1.5 bg-[#0F4C81]/30 hover:bg-[#0F4C81]/60"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Slide berikutnya"
          className="p-0.5 rounded-full hover:bg-sky-100 transition cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}

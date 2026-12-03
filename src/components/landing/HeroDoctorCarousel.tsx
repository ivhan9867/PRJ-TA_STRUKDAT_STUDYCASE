"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { assetPath } from "@/lib/assetPath";

interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  caption: string;
  objectPosition: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "slide-team",
    image: "/images/doctor-slide-3.jpg",
    alt: "Tim Dokter dan Perawat Layanan Kesehatan Surabaya",
    caption: "Tim Medis Siaga · 13 RS Surabaya",
    objectPosition: "object-[50%_14%]",
  },
  {
    id: "slide-female",
    image: "/images/doctor-slide-2.jpg",
    alt: "Dokter Spesialis Koordinasi Rujukan Pasien",
    caption: "Koordinasi Rujukan & Bed ICU",
    objectPosition: "object-[50%_12%]",
  },
  {
    id: "slide-male",
    image: "/images/doctor-hero.jpg",
    alt: "Dokter Layanan Gawat Darurat & Informasi Medis",
    caption: "Layanan Triase & Stok Darah PMI",
    objectPosition: "object-[50%_10%]",
  },
];

export function HeroDoctorCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((curr) => (curr + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const goPrev = () =>
    setActiveIdx((curr) => (curr - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setActiveIdx((curr) => (curr + 1) % HERO_SLIDES.length);

  return (
    <div className="relative w-full h-[320px] sm:h-[390px] lg:h-[445px] select-none overflow-hidden">
      {/* Soft radial backlight halo behind doctors so portraits feel naturally integrated */}
      <div className="pointer-events-none absolute inset-6 rounded-full bg-white/12 blur-3xl" />

      {/* Seamless Multi-Edge Blended Carousel — melts invisibly into the ocean-to-cyan Hero gradient */}
      <div
        className="relative w-full h-full"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 12%, black 28%, black 88%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 12%, black 28%, black 88%, transparent 100%)",
        }}
      >
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIdx;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                isActive
                  ? "opacity-100 translate-x-0 scale-100 z-10"
                  : "opacity-0 translate-x-5 scale-[1.015] pointer-events-none z-0"
              }`}
            >
              <img
                src={assetPath(slide.image)}
                alt={slide.alt}
                decoding="async"
                fetchPriority={idx === 0 ? "high" : "auto"}
                className={`w-full h-full object-cover ${slide.objectPosition}`}
                style={{
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, black 10%, black 96%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, black 10%, black 96%, transparent 100%)",
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Clean Slide Navigation Pill Seated Comfortably at Bottom-Right */}
      <div className="absolute bottom-4 right-4 sm:bottom-5 sm:right-5 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#063B5C]/70 backdrop-blur-md border border-white/25 text-white shadow-lg">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Slide dokter sebelumnya"
          className="p-0.5 rounded-full hover:bg-white/20 transition cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-1.5 px-1">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Tampilkan ${slide.caption}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeIdx === idx ? "w-5 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Slide dokter berikutnya"
          className="p-0.5 rounded-full hover:bg-white/20 transition cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

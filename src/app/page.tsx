import Link from "next/link";
import { assetPath } from "@/lib/assetPath";
import {
  ArrowRight,
  Clock,
  Droplets,
  HeartPulse,
  Layers,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { HeroDoctorCarousel } from "@/components/landing/HeroDoctorCarousel";
import { CoreServicesSection } from "@/components/landing/CoreServicesSection";
import { SurabayaLanding3DPreview } from "@/components/landing/SurabayaLanding3DPreview";
import { WorkflowWaveSection } from "@/components/landing/WorkflowWaveSection";

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

const HERO_PILLARS = [
  {
    icon: Users,
    title: "Pasien Utama",
    desc: "Prioritas pendaftaran dan triase IGD cepat demi penanganan tepat waktu.",
  },
  {
    icon: HeartPulse,
    title: "13 RS Terhubung",
    desc: "Pantau ketersediaan bed ICU dan layanan medis di 5 wilayah Surabaya.",
  },
  {
    icon: ShieldCheck,
    title: "Tim & Rujukan Siaga",
    desc: "Koordinasi tenaga medis untuk menentukan RS rujukan & rute tercepat.",
  },
  {
    icon: Droplets,
    title: "Siaga Darah PMI",
    desc: "Terhubung langsung ke stok darah, permintaan transfusi, & donor PMI.",
  },
];

const SURABAYA_HIGHLIGHTS = [
  {
    badge: "13 RS",
    isText: true,
    text: "Menghubungkan 13 rumah sakit utama di Surabaya Pusat, Timur, Selatan, Barat, dan Utara bersama UDD PMI Embong Ploso.",
  },
  {
    icon: Layers,
    isText: false,
    text: "Visualisasi pemetaan satelit dan 3D interaktif yang menampilkan posisi fasilitas kesehatan, rute rujukan, serta kondisi lalu lintas terkini.",
  },
  {
    icon: ShieldCheck,
    isText: false,
    text: "Mendukung akses terpisah bagi masyarakat, operator rumah sakit, dan petugas PMI dengan perlindungan privasi data pasien.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-800 overflow-x-hidden">
      {/* CRISP WHITE STICKY NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-[#00A8C8] to-[#0F4C81] text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-[#0B3960]">
                Sura<span className="text-[#1B66B2]">Med</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                Surabaya Medical
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-semibold text-slate-600">
            <a href="#beranda" className="hover:text-[#0F4C81] transition">
              Beranda
            </a>
            <a href="#tentang" className="hover:text-[#0F4C81] transition">
              Tentang Kami
            </a>
            <a href="#layanan" className="hover:text-[#0F4C81] transition">
              Layanan
            </a>
            <a href="#jaringan" className="hover:text-[#0F4C81] transition">
              Live Mapping RS
            </a>
            <a href="#alur" className="hover:text-[#0F4C81] transition">
              Alur Layanan
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-[13px] font-bold text-white bg-[#0F4C81] hover:bg-[#0B3B66] shadow-sm transition whitespace-nowrap"
            >
              Masuk Sistem
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: BRIGHT AIRY HOSPITAL HERO + 3-SCENE LOOPING CAROUSEL */}
        <HeroDoctorCarousel />

        {/* FLOATING CRISP WHITE 4-PILLAR BAR */}
        <section className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 -mt-8 sm:-mt-12 pb-6">
          <div className="bg-white rounded-2xl shadow-[0_14px_40px_rgba(11,57,96,0.10)] border border-slate-100/90 px-2 py-2 sm:px-4 sm:py-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-200/75">
              {HERO_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 p-4 sm:p-5"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#EEF6FD] text-[#155FA0] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-6 h-6 stroke-[1.6]" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[13.5px] font-extrabold text-[#0B3960] leading-snug">
                        {item.title}
                      </h2>
                      <p className="text-[11.5px] text-slate-500 leading-relaxed mt-1">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 2: WHITE SPLIT EDITORIAL */}
        <section id="tentang" className="bg-white py-14 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-[340px] sm:max-w-[380px]">
                  <img
                    src={assetPath("/images/nurse-feature.jpg")}
                    alt="Tenaga Kesehatan SuraMed Memantau Layanan Rumah Sakit"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-[340px] sm:h-[400px] object-contain object-bottom"
                    style={{
                      maskImage:
                        "linear-gradient(to bottom, black 0%, black 90%, transparent 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, black 0%, black 90%, transparent 100%)",
                    }}
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-[#1B66B2]">
                  Selamat Datang di SuraMed
                </p>

                <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B3960] leading-tight tracking-tight">
                  Solusi Layanan Kesehatan Terpadu dalam Satu Tempat
                </h2>

                <p className="text-xs sm:text-[15px] text-slate-600 leading-relaxed">
                  SuraMed menghubungkan masyarakat dan tenaga kesehatan dengan jaringan 13 rumah
                  sakit rujukan serta UDD PMI Kota Surabaya secara cepat, transparan, dan akurat.
                </p>

                <p className="text-xs sm:text-[15px] text-slate-600 leading-relaxed">
                  Melalui satu portal terpadu, warga dapat segera mengetahui ketersediaan layanan
                  dan mendaftar kunjungan, sementara petugas medis dapat mengelola triase IGD,
                  pemantauan bed ICU, rujukan antar rumah sakit, hingga pemenuhan stok darah tanpa
                  hambatan.
                </p>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#0B3960]">
                      Jaringan Layanan Kesehatan Surabaya
                    </p>
                    <p className="text-xs text-slate-400">
                      13 Rumah Sakit Rujukan · UDD PMI Embong Ploso
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1B66B2] hover:text-[#0B3960] transition"
                  >
                    Akses Portal Layanan
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: LAYANAN UTAMA SURAMED — FOLDER-TAB INFOGRAPHIC CARDS WITH BLUE FOCUS GLOW */}
        <CoreServicesSection />

        {/* SECTION 4: LIVE MAPPING RS — INTERACTIVE 3D SATELLITE & CITY VIEW SURABAYA */}
        <section
          id="jaringan"
          className="bg-gradient-to-b from-[#EDF6FD] via-[#F3F9FE] to-[#EAF4FC] py-16 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-[#1B66B2] mb-2">
                    Live Mapping RS Surabaya
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B3960] leading-tight tracking-tight">
                    Pemetaan Menyeluruh{" "}
                    <span className="text-[#1B66B2]">5 Wilayah Kota Surabaya</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-2.5 leading-relaxed">
                    Jelajahi sebaran rumah sakit rujukan dan UDD PMI Kota Surabaya dalam tampilan
                    satelit 3D interaktif. Anda dapat memutar peta, memperbesar area, atau
                    berpindah cepat antar wilayah Surabaya.
                  </p>
                </div>

                <div className="space-y-3">
                  {SURABAYA_HIGHLIGHTS.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-sky-100 shadow-xs"
                    >
                      <div className="w-11 h-11 rounded-full bg-[#EEF6FD] text-[#155FA0] flex items-center justify-center shrink-0 font-extrabold text-xs">
                        {item.isText ? (
                          item.badge
                        ) : item.icon ? (
                          <item.icon className="w-5 h-5" />
                        ) : null}
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <SurabayaLanding3DPreview />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: ALUR LAYANAN TERPADU — WAVY FLOWING PROCESS TIMELINE */}
        <WorkflowWaveSection />
      </main>

      {/* STRUCTURED MEDICAL FOOTER */}
      <footer className="bg-gradient-to-r from-[#072B4A] via-[#0B3E6B] to-[#0F5287] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-9 space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-white/15">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <HeartPulse className="w-5 h-5 text-cyan-200" />
              </div>
              <div>
                <p className="font-extrabold text-base tracking-tight">
                  Sura<span className="text-cyan-300">Med</span> · Surabaya Medical
                </p>
                <p className="text-xs text-sky-100/80">
                  Layanan Terpadu Rumah Sakit Rujukan &amp; UDD PMI Kota Surabaya
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-sky-100">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                Kota Surabaya · 13 RS Rujukan &amp; UDD PMI
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <PhoneIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                Darurat 112 · Layanan 24 Jam
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                Pemantauan Kapasitas &amp; Stok Darah Real-Time
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-sky-200/80">
            <p>© 2026 SuraMed · Surabaya Medical Network</p>
            <div className="flex items-center gap-5">
              <a href="#beranda" className="hover:text-white transition">
                Beranda
              </a>
              <a href="#layanan" className="hover:text-white transition">
                Layanan
              </a>
              <a href="#jaringan" className="hover:text-white transition">
                Live Mapping RS
              </a>
              <Link href="/login" className="hover:text-white transition font-semibold text-white">
                Masuk Sistem
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

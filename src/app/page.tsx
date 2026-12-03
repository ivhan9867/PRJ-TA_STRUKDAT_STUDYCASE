import Link from "next/link";
import { assetPath } from "@/lib/assetPath";
import {
  Activity,
  ArrowRight,
  Bed,
  Building2,
  Clock,
  Droplets,
  HeartPulse,
  Layers,
  MapPin,
  Navigation,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { HeroDoctorCarousel } from "@/components/landing/HeroDoctorCarousel";
import { SurabayaLanding3DPreview } from "@/components/landing/SurabayaLanding3DPreview";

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

const REGION_COVERAGE = [
  { area: "Surabaya Pusat", count: "4 RS + UDD PMI" },
  { area: "Surabaya Timur", count: "3 RS Rujukan" },
  { area: "Surabaya Selatan", count: "2 RS Rujukan" },
  { area: "Barat & Utara", count: "4 RS Rujukan" },
];

const CORE_SERVICES = [
  {
    icon: HeartPulse,
    label: "TRIASE IGD CEPAT",
    desc: "Registrasi pasien dan penentuan prioritas gawat darurat secara cepat agar kondisi kritis segera tertangani.",
  },
  {
    icon: Bed,
    label: "KETERSEDIAAN BED ICU",
    desc: "Pantau ketersediaan ruang rawat intensif secara langsung di 13 rumah sakit rujukan Kota Surabaya.",
  },
  {
    icon: Navigation,
    label: "RUJUKAN ANTAR-RS",
    desc: "Bantu tenaga medis menemukan RS alternatif terdekat lengkap dengan rute perjalanan tercepat saat penuh.",
  },
  {
    icon: Droplets,
    label: "STOK & DONOR PMI",
    desc: "Terhubung dengan UDD PMI Surabaya untuk memantau stok golongan darah, transfusi, dan jadwal donor.",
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

const WORKFLOW_STEPS = [
  {
    step: "1",
    icon: Ticket,
    title: "Registrasi & Nomor Antrean",
    desc: "Pasien mengisi data keluhan, memilih rumah sakit tujuan di Surabaya, lalu langsung menerima nomor antrean dan struk pendaftaran.",
  },
  {
    step: "2",
    icon: Building2,
    title: "Pemeriksaan & Cek Bed ICU",
    desc: "Tenaga kesehatan memeriksa tingkat kegawatan pasien, menempatkan ke bed tersedia, atau mencarikan RS alternatif bila kapasitas penuh.",
  },
  {
    step: "3",
    icon: Activity,
    title: "Pemantauan & Cek Stok Darah",
    desc: "Tanda vital pasien dipantau berkala; apabila pasien membutuhkan transfusi dan stok RS menipis, permintaan langsung diteruskan ke PMI.",
  },
  {
    step: "4",
    icon: Droplets,
    title: "Distribusi Darah & Surat Medis",
    desc: "Unit PMI mengirim pasokan darah melalui rute tercepat hingga diterima di RS, dilanjutkan pengambilan obat serta penerbitan surat resmi.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-800 overflow-x-hidden">
      {/* CRISP WHITE STICKY NAVBAR (Clean top edge — utility info moved to Footer!) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-[#00B4D0] to-[#0874B5] text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-[#0B4366]">
                Sura<span className="text-[#00A3C8]">Med</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                Surabaya Medical
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-semibold text-slate-600">
            <a href="#beranda" className="hover:text-[#00A3C8] transition">
              Beranda
            </a>
            <a href="#tentang" className="hover:text-[#00A3C8] transition">
              Tentang Kami
            </a>
            <a href="#layanan" className="hover:text-[#00A3C8] transition">
              Layanan
            </a>
            <a href="#jaringan" className="hover:text-[#00A3C8] transition">
              Live Mapping RS
            </a>
            <a href="#alur" className="hover:text-[#00A3C8] transition">
              Alur Layanan
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-md text-xs sm:text-[13px] font-bold text-white bg-gradient-to-r from-[#00A8C8] to-[#0B7CC0] hover:brightness-105 shadow-sm transition whitespace-nowrap"
            >
              Masuk Sistem
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: SEAMLESS OCEAN-TO-CYAN GRADIENT HERO (Matches doctor studio backdrop with zero offset!) */}
        <section
          id="beranda"
          className="relative overflow-hidden bg-gradient-to-r from-[#075D99] via-[#0D8DBB] to-[#34B5CB] text-white"
        >
          {/* Ambient luminous accents for depth and polish */}
          <div className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-1/3 w-80 h-80 rounded-full bg-sky-200/12 blur-3xl" />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center lg:items-end gap-4 lg:gap-4">
              {/* Left Hero Copy */}
              <div className="lg:col-span-6 pt-10 pb-6 sm:pt-14 sm:pb-10 lg:py-16 space-y-4 sm:space-y-5 z-10">
                <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-cyan-100">
                  Layanan Kesehatan Terpadu Kota Surabaya
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold uppercase leading-[1.1] tracking-tight text-white">
                  Akses Cepat Layanan RS &amp; PMI Surabaya
                </h1>

                <p className="text-xs sm:text-[15px] text-sky-50/92 leading-relaxed max-w-lg">
                  Bantu masyarakat menemukan layanan IGD, ruang rawat intensif, dan stok darah UDD
                  PMI dengan cepat, sekaligus mempermudah tenaga kesehatan mengoordinasikan
                  rujukan pasien di seluruh wilayah Kota Surabaya.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="#jaringan"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-white text-[#0863A2] hover:bg-sky-50 font-extrabold text-xs sm:text-sm shadow-lg shadow-sky-950/20 transition"
                  >
                    <MapPin className="w-4 h-4" />
                    Live Mapping RS
                  </a>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-white/14 hover:bg-white/22 border border-white/40 text-white font-bold text-xs sm:text-sm backdrop-blur-xs transition"
                  >
                    Mulai Layanan
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Right Looping Multi-Doctor Carousel — seamlessly blended into #34B5CB right backdrop */}
              <div className="lg:col-span-6 relative z-10">
                <HeroDoctorCarousel />
              </div>
            </div>
          </div>
        </section>

        {/* 4-COLUMN STEPPED-BLUE FEATURE BAR — Positioned cleanly BELOW Hero with breathing room! */}
        <section className="bg-gradient-to-b from-[#EAF6FC] via-[#F4FAFE] to-white pt-8 pb-6 sm:pt-10 sm:pb-8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-xl overflow-hidden shadow-xl shadow-sky-950/12">
              {/* Card 1: Cakupan Wilayah */}
              <div className="bg-gradient-to-br from-[#29B0F5] to-[#1D9BE5] text-white p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <h2 className="text-base font-bold tracking-tight mb-4">Cakupan Wilayah</h2>
                  <div className="divide-y divide-white/25 text-xs">
                    {REGION_COVERAGE.map((row) => (
                      <div
                        key={row.area}
                        className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                      >
                        <span className="text-sky-50">{row.area}</span>
                        <span className="font-bold whitespace-nowrap">{row.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card 2: Ketersediaan RS */}
              <div className="bg-gradient-to-br from-[#1794DD] to-[#1182C9] text-white p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div>
                  <h2 className="text-base font-bold tracking-tight mb-3">Ketersediaan RS</h2>
                  <p className="text-xs text-sky-50/95 leading-relaxed">
                    Pantau informasi ruang IGD, ketersediaan bed ICU, serta sebaran 13 rumah sakit
                    rujukan Kota Surabaya melalui pemetaan 3D interaktif.
                  </p>
                </div>
                <div>
                  <a
                    href="#jaringan"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-md border border-white/80 text-xs font-bold text-white hover:bg-white hover:text-[#1182C9] transition"
                  >
                    Live Mapping RS
                  </a>
                </div>
              </div>

              {/* Card 3: Registrasi Online */}
              <div className="bg-gradient-to-br from-[#0E7CC2] to-[#0A6BB0] text-white p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div>
                  <h2 className="text-base font-bold tracking-tight mb-3">Registrasi Online</h2>
                  <p className="text-xs text-sky-50/95 leading-relaxed">
                    Daftar layanan medis lebih mudah untuk memperoleh nomor antrean digital, struk
                    kunjungan, dan dukungan koordinasi rujukan cepat antar rumah sakit.
                  </p>
                </div>
                <div>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-md border border-white/80 text-xs font-bold text-white hover:bg-white hover:text-[#0A6BB0] transition"
                  >
                    Masuk Sistem
                  </Link>
                </div>
              </div>

              {/* Card 4: Layanan Darurat */}
              <div className="bg-gradient-to-br from-[#0964A6] to-[#064F88] text-white p-6 sm:p-7 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold tracking-tight mb-3">Layanan Darurat</h2>
                  <div className="flex items-center gap-2 text-lg sm:text-xl font-extrabold tracking-tight mb-2.5">
                    <PhoneIcon className="w-5 h-5 text-cyan-200 shrink-0" />
                    <span>112 · UDD PMI</span>
                  </div>
                  <p className="text-xs text-sky-50/95 leading-relaxed">
                    Koordinasi siaga 24 jam untuk ambulans kegawatdaruratan dan pengiriman pasokan
                    golongan darah dari UDD PMI Embong Ploso ke RS tujuan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: WHITE SPLIT EDITORIAL (Pure white canvas so nurse studio cutout blends cleanly) */}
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
                <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-[#00A3C8]">
                  Selamat Datang di SuraMed
                </p>

                <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B4366] leading-tight tracking-tight">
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
                    <p className="text-sm font-bold text-[#0B4366]">
                      Jaringan Layanan Kesehatan Surabaya
                    </p>
                    <p className="text-xs text-slate-400">
                      13 Rumah Sakit Rujukan · UDD PMI Embong Ploso
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#00A3C8] hover:text-[#0B4366] transition"
                  >
                    Akses Portal Layanan
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: LAYANAN UTAMA SURAMED — VIBRANT THEMATIC MEDICAL-BLUE GRADIENT BAND */}
        <section
          id="layanan"
          className="relative overflow-hidden bg-gradient-to-br from-[#075E9B] via-[#0B87BF] to-[#00AAC8] py-16 sm:py-22 text-white"
        >
          <div className="pointer-events-none absolute -top-24 right-10 w-80 h-80 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-sky-900/25 blur-3xl" />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-cyan-100">
                Pilar Layanan Kesehatan
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Layanan Utama SuraMed
              </h2>
              <p className="text-xs sm:text-sm text-sky-50/90 leading-relaxed">
                Empat pilar layanan untuk membantu masyarakat memperoleh penanganan tepat waktu
                sekaligus mendukung koordinasi tenaga kesehatan di seluruh Kota Surabaya.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
              {CORE_SERVICES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="bg-white text-slate-800 rounded-xl border border-white/70 px-6 py-8 text-center shadow-xl shadow-sky-950/15 hover:-translate-y-1 transition flex flex-col items-center"
                  >
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#00B8D4] to-[#0A77BA] text-white flex items-center justify-center shadow-lg shadow-cyan-700/25 mb-5 shrink-0">
                      <Icon className="w-9 h-9 stroke-[1.75]" />
                    </div>
                    <h3 className="text-[13px] font-extrabold tracking-wide text-[#0B4366] uppercase">
                      {item.label}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mt-2.5">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4: LIVE MAPPING RS — SOFT SKY GRADIENT BACKDROP FOR 3D SATELLITE MAP */}
        <section
          id="jaringan"
          className="bg-gradient-to-b from-[#F2F9FD] via-white to-[#EDF7FC] py-16 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-[#00A3C8] mb-2">
                    Live Mapping RS Surabaya
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B4366] leading-tight tracking-tight">
                    Pemetaan Menyeluruh{" "}
                    <span className="text-[#00A3C8]">5 Wilayah Kota Surabaya</span>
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
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#00B4D0]/15 to-[#0B7CC0]/15 text-[#008EB0] flex items-center justify-center shrink-0 font-extrabold text-xs">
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

        {/* SECTION 5: ALUR LAYANAN TERPADU (STEPPED OCEAN GRADIENT + PERFECTLY ALIGNED 4 CARDS) */}
        <section
          id="alur"
          className="relative overflow-hidden bg-gradient-to-r from-[#07558E] via-[#0B77BB] to-[#009FC4] py-16 sm:py-20 text-white"
        >
          <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-cyan-300/15 blur-3xl" />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-cyan-200">
                Alur Pelayanan Pasien
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Alur Layanan Terpadu di SuraMed
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/95 leading-relaxed">
                Empat tahapan jelas dari pendaftaran pasien hingga pemantauan ruang rawat,
                koordinasi rujukan rumah sakit, dan distribusi pasokan darah PMI.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="bg-white text-slate-800 rounded-xl p-6 shadow-xl shadow-sky-950/15 flex flex-col justify-start gap-4 h-full"
                  >
                    <div className="flex items-center justify-between shrink-0">
                      <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0B4366] to-[#0A77BA] text-white text-xs font-extrabold flex items-center justify-center">
                        {item.step}
                      </span>
                      <div className="w-10 h-10 rounded-full bg-[#00A3C8]/12 text-[#00A3C8] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="flex flex-col flex-1">
                      <h3 className="text-sm font-extrabold text-[#0B4366] leading-snug min-h-[2.5rem] flex items-start">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/login"
                className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-7 py-3.5 rounded-md bg-white text-[#0862A4] font-extrabold text-sm hover:bg-sky-50 shadow-lg transition"
              >
                Masuk ke SuraMed Sekarang
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* STRUCTURED MEDICAL FOOTER (Relocated utility strip info cleanly to bottom!) */}
      <footer className="bg-gradient-to-r from-[#063A5B] via-[#084D76] to-[#0A5F8D] text-white">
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

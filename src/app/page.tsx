import Link from "next/link";
import { assetPath } from "@/lib/assetPath";
import {
  Activity,
  ArrowRight,
  Bed,
  Building2,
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

const FEATURE_CARDS = [
  {
    icon: HeartPulse,
    title: "Pendaftaran & Prioritas IGD Cepat",
    desc: "Mempercepat registrasi pasien dan penentuan prioritas penanganan gawat darurat secara otomatis agar kondisi kritis segera tertangani.",
  },
  {
    icon: Bed,
    title: "Informasi Ketersediaan Bed ICU",
    desc: "Pantau ketersediaan tempat tidur perawatan intensif secara langsung di 13 rumah sakit rujukan yang tersebar di 5 wilayah Kota Surabaya.",
  },
  {
    icon: Navigation,
    title: "Koordinasi Rujukan Antar-RS",
    desc: "Saat kapasitas rumah sakit penuh, sistem membantu tenaga medis menemukan RS alternatif terdekat lengkap dengan rute perjalanan tercepat.",
  },
  {
    icon: Droplets,
    title: "Stok & Distribusi Darah UDD PMI",
    desc: "Terhubung dengan UDD PMI Kota Surabaya untuk memantau stok golongan darah, permintaan transfusi darurat, hingga jadwal kegiatan donor.",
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
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* Clean Production Top Navbar (No Testing Bypass!) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900">
                Sura<span className="text-[#009EB8]">Med</span>
              </span>
              <span className="block text-[10px] sm:text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Surabaya Medical
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#beranda" className="hover:text-[#009EB8] transition">
              Beranda
            </a>
            <a href="#layanan" className="hover:text-[#009EB8] transition">
              Fitur Layanan
            </a>
            <a href="#jaringan" className="hover:text-[#009EB8] transition">
              Live Mapping RS
            </a>
            <a href="#alur" className="hover:text-[#009EB8] transition">
              Alur Layanan
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="#jaringan"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold text-[#008EA8] hover:bg-cyan-50 transition"
            >
              <MapPin className="w-4 h-4" />
              Live Mapping RS
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#00B4CC] to-[#008CA8] hover:brightness-105 shadow-card-sky transition whitespace-nowrap"
            >
              Masuk Sistem
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: HERO BANNER WITH LOOPING DOCTOR CAROUSEL */}
        <section id="beranda" className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-12 sm:pb-14">
          <div className="relative rounded-[26px] sm:rounded-[30px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] text-white overflow-hidden shadow-xl shadow-cyan-900/12">
            {/* Subtle background geometric aura */}
            <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/10 blur-3xl" />

            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-6 sm:px-10 lg:px-12 pt-9 sm:pt-11 lg:py-0">
              <div className="lg:col-span-6 lg:py-14 space-y-5 z-10">
                <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.14] tracking-tight">
                  Akses Cepat Layanan Rumah Sakit &amp; Ketersediaan Darah Surabaya.
                </h1>

                <p className="text-xs sm:text-base text-cyan-50/92 leading-relaxed max-w-lg">
                  Bantu masyarakat menemukan layanan IGD dan ruang rawat terdekat dengan cepat,
                  sekaligus mempermudah tenaga kesehatan mengoordinasikan rujukan pasien serta
                  pasokan darah UDD PMI di seluruh Kota Surabaya.
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 transition shadow-md"
                  >
                    Mulai Layanan
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#jaringan"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/15 border border-white/35 text-white font-semibold text-sm hover:bg-white/25 transition"
                  >
                    <MapPin className="w-4 h-4" />
                    Live Mapping RS
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroDoctorCarousel />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: PENGENALAN FITUR LAYANAN KESEHATAN */}
        <section id="layanan" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-[26px] bg-gradient-to-br from-[#00B4CC] to-[#008EA8] p-4 sm:p-5 shadow-xl shadow-cyan-900/10 space-y-4">
                <div className="bg-white rounded-2xl overflow-hidden shadow-md">
                  <img
                    src={assetPath("/images/nurse-feature.jpg")}
                    alt="Tenaga Kesehatan Memantau Layanan Rumah Sakit"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-72 sm:h-80 object-cover object-[50%_18%]"
                  />
                </div>
                <div className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl p-3.5 sm:p-4 text-white flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] sm:text-xs font-semibold text-cyan-100">
                      Jaringan Kesehatan Surabaya
                    </p>
                    <p className="text-sm sm:text-base font-extrabold">13 RS Rujukan + UDD PMI</p>
                  </div>
                  <Link
                    href="/login"
                    className="px-3.5 py-2 rounded-xl bg-white text-[#00839E] text-xs font-bold hover:bg-cyan-50 transition shrink-0"
                  >
                    Masuk Akun
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  <span className="text-[#009EB8]">Layanan terpadu</span> untuk mempercepat
                  penanganan pasien di Surabaya.
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-2 leading-relaxed">
                  Dirancang untuk mempermudah warga mendaftar layanan medis serta membantu tenaga
                  kesehatan memantau kapasitas ruang rawat, rujukan, dan kebutuhan darah secara
                  akurat dalam satu tampilan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {FEATURE_CARDS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-100 shadow-soft hover:border-cyan-200 hover:-translate-y-0.5 transition space-y-3"
                    >
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#008EA8] text-white flex items-center justify-center shadow-sm">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                        <p className="text-xs text-slate-500 leading-relaxed mt-1.5">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: LIVE MAPPING RS — INTERACTIVE 3D SATELLITE & CITY VIEW SURABAYA */}
        <section id="jaringan" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  Pemetaan menyeluruh{" "}
                  <span className="text-[#009EB8]">5 Wilayah Kota Surabaya</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-2 leading-relaxed">
                  Jelajahi sebaran rumah sakit rujukan dan UDD PMI Kota Surabaya dalam tampilan
                  satelit 3D interaktif. Anda dapat memutar peta, memperbesar area, atau berpindah
                  cepat antar wilayah Surabaya.
                </p>
              </div>

              <div className="space-y-3">
                {SURABAYA_HIGHLIGHTS.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-white border border-cyan-200/80 shadow-sm"
                  >
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-cyan-50 text-[#009EB8] flex items-center justify-center shrink-0 font-extrabold text-sm">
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
        </section>

        {/* SECTION 4: ALUR LAYANAN TERPADU (PERFECTLY ALIGNED 4-CARD GRID!) */}
        <section id="alur" className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-16 sm:pb-20">
          <div className="rounded-[26px] sm:rounded-[30px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] px-5 sm:px-10 py-10 sm:py-12 text-white shadow-xl shadow-cyan-900/10">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <h2 className="text-xl sm:text-3xl font-extrabold leading-tight">
                Alur Layanan Terpadu di SuraMed
              </h2>
              <p className="text-xs sm:text-sm text-cyan-50/90 leading-relaxed">
                Empat tahapan jelas dari pendaftaran pasien hingga pemantauan ruang rawat,
                koordinasi rujukan rumah sakit, dan distribusi pasokan darah PMI.
              </p>
            </div>

            <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="bg-white text-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-start gap-4 h-full"
                  >
                    <div className="flex items-center justify-between shrink-0">
                      <span className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-extrabold flex items-center justify-center">
                        {item.step}
                      </span>
                      <div className="w-9 h-9 rounded-xl bg-cyan-50 text-[#009EB8] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="flex flex-col flex-1">
                      <h3 className="text-sm font-extrabold text-slate-900 leading-snug min-h-[2.5rem] flex items-start">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 sm:mt-9 text-center">
              <Link
                href="/login"
                className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-7 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 shadow-lg transition"
              >
                Masuk ke SuraMed Sekarang
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-100 bg-slate-50/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 text-center sm:text-left">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <HeartPulse className="w-4 h-4 text-[#009EB8] shrink-0" />
            <span>SuraMed · Layanan Terpadu 13 RS &amp; UDD PMI Kota Surabaya</span>
          </div>
          <p>© 2026 SuraMed · Surabaya Medical Network</p>
        </div>
      </footer>
    </div>
  );
}

import Link from "next/link";
import { assetPath } from "@/lib/assetPath";
import {
  Activity,
  ArrowRight,
  Building2,
  Droplets,
  GitBranch,
  HeartPulse,
  Layers,
  Network,
  RotateCcw,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";

const FEATURE_CARDS = [
  {
    icon: HeartPulse,
    title: "Antrean Triase IGD & Farmasi (Queue & Priority Queue)",
    desc: "Prioritas triase Merah, Kuning, dan Hijau menggunakan Binary Min-Heap serta antrean resep obat berbasis FIFO.",
  },
  {
    icon: Network,
    title: "Rute Rujukan & Distribusi Darah (Graph Dijkstra)",
    desc: "Menghitung rute tercepat antar-RS dan UDD PMI di koridor Surabaya–Mojokerto–Nganjuk–Malang dengan bobot kemacetan.",
  },
  {
    icon: GitBranch,
    title: "Hierarki Wilayah & Cek Bed (Tree + Rekursif DFS)",
    desc: "Menghitung otomatis ketersediaan bed ICU dan antrean pasien dari level RS, Wilayah, hingga seluruh koridor.",
  },
  {
    icon: RotateCcw,
    title: "Undo Aksi & Siklus Donor (Stack + Linked List)",
    desc: "Rollback tindakan nakes O(1) via Stack, jejak perawatan Doubly Linked List, dan rotasi event donor Circular Linked List.",
  },
];

const CORRIDOR_HIGHLIGHTS = [
  {
    badge: "4 Kota",
    isText: true,
    text: "Mencakup 6 RS rujukan Surabaya, UDD PMI Embong Ploso, RSUD Mojokerto, RSUD Nganjuk, dan RSSA Malang.",
  },
  {
    icon: Layers,
    isText: false,
    text: "Visualisasi Peta 3D WebGL (Pagi, Siang, Malam) dengan rute mengikuti jalan nyata dan animasi distribusi live.",
  },
  {
    icon: ShieldCheck,
    isText: false,
    text: "Terhubung ke PostgreSQL Multi-User (Supabase RBAC) dengan data pasien sintetis yang aman sesuai etika CPL-9.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "1",
    icon: Ticket,
    title: "Registrasi & Struk Antrean",
    desc: "Pasien mengisi data, keluhan, dan memilih RS tujuan untuk memperoleh nomor antrean dan struk resmi.",
  },
  {
    step: "2",
    icon: Building2,
    title: "Triase Nakes & Cek Bed",
    desc: "Nakes memeriksa antrean: jika bed tersedia pasien ditempatkan; jika penuh sistem mencari RS alternatif & merujuk.",
  },
  {
    step: "3",
    icon: Activity,
    title: "Monitoring & Cek Stok Darah",
    desc: "Pemantauan tanda vital ICU: jika stok darah cukup pasien lanjut rawat; jika kurang sistem memicu permintaan PMI.",
  },
  {
    step: "4",
    icon: Droplets,
    title: "Distribusi Darah 3D & Surat",
    desc: "Kurir PMI mengirim darah lewat jalur Dijkstra pada Peta 3D hingga tiba dan surat medis resmi diterbitkan.",
  },
];

const CORRIDOR_POINTS = [
  { name: "RSUD Nganjuk", x: 118, y: 205, role: "rs" },
  { name: "RSUD Mojokerto", x: 268, y: 162, role: "rs" },
  { name: "PMI & 6 RS Surabaya", x: 405, y: 105, role: "pmi" },
  { name: "RSSA Malang", x: 382, y: 286, role: "kritis" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                Sura<span className="text-[#009EB8]">Med</span>
              </span>
              <span className="block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                SDG 3 · Jawa Timur
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#beranda" className="hover:text-[#009EB8] transition">
              Beranda
            </a>
            <a href="#fitur" className="hover:text-[#009EB8] transition">
              Struktur Data
            </a>
            <a href="#jaringan" className="hover:text-[#009EB8] transition">
              Cakupan Peta
            </a>
            <a href="#alur" className="hover:text-[#009EB8] transition">
              Alur Layanan
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold text-[#008EA8] hover:bg-cyan-50 transition"
            >
              Buka Dashboard
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-white bg-gradient-to-r from-[#00B4CC] to-[#008CA8] hover:brightness-105 shadow-card-sky transition"
            >
              Masuk Sistem
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: HERO BANNER */}
        <section id="beranda" className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-14">
          <div className="relative rounded-[28px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] text-white overflow-hidden shadow-xl shadow-cyan-900/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-7 sm:px-12 pt-10 lg:py-0">
              <div className="lg:col-span-6 lg:py-14 space-y-5 z-10">
                <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-semibold">
                  SDG 3 · Proyek Akhir Struktur Data UNESA
                </span>

                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.14] tracking-tight">
                  Simulasi Layanan RS &amp; Distribusi Darah PMI Terpadu.
                </h1>

                <p className="text-sm sm:text-base text-cyan-50/90 leading-relaxed max-w-lg">
                  Mengintegrasikan registrasi pasien, triase nakes, cek ketersediaan bed ICU,
                  rujukan antar-RS, dan distribusi darah PMI pada koridor Surabaya, Mojokerto,
                  Nganjuk, dan Malang.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 transition shadow-md"
                  >
                    Masuk Sesuai Role
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/15 border border-white/35 text-white font-semibold text-sm hover:bg-white/25 transition"
                  >
                    Pantau Live Sandbox
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 relative flex justify-center lg:justify-end items-end pt-4 lg:pt-8">
                <div className="hidden sm:flex flex-col gap-3 absolute left-0 lg:-left-4 top-10 z-20 max-w-[250px]">
                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg">
                    <span className="w-8 h-8 rounded-full bg-cyan-100 text-[#009EB8] flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">Triase IGD &amp; Cek Bed</p>
                      <p className="text-slate-500">Priority Queue + Tree DFS</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg translate-x-4">
                    <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <Droplets className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">Distribusi Darah PMI</p>
                      <p className="text-slate-500">Rute Dijkstra Peta 3D</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg">
                    <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">Multi-User PostgreSQL</p>
                      <p className="text-slate-500">Realtime Sync RBAC</p>
                    </div>
                  </div>
                </div>

                <div className="relative w-full max-w-[390px] lg:max-w-[420px] overflow-hidden rounded-t-3xl">
                  <img
                    src={assetPath("/images/doctor-hero.jpg")}
                    alt="Dokter Koordinator SuraMed-Flow"
                    decoding="async"
                    fetchPriority="high"
                    className="w-full h-[320px] sm:h-[375px] object-cover object-top"
                    style={{
                      maskImage:
                        "linear-gradient(to right, transparent 0%, black 14%, black 92%, transparent 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to right, transparent 0%, black 14%, black 92%, transparent 100%)",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: 6 STRUKTUR DATA WAJIB */}
        <section id="fitur" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-[26px] bg-gradient-to-br from-[#00B4CC] to-[#008EA8] p-5 shadow-xl shadow-cyan-900/10 space-y-4">
                <div className="bg-white rounded-2xl overflow-hidden shadow-md">
                  <img
                    src={assetPath("/images/nurse-feature.jpg")}
                    alt="Tenaga Kesehatan Memantau Antrean"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-72 object-cover object-top"
                  />
                </div>
                <div className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl p-4 text-white flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-cyan-100">Cakupan Simulasi Aktif</p>
                    <p className="text-base font-extrabold">9 RS Rujukan + UDD PMI</p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="px-4 py-2 rounded-xl bg-white text-[#00839E] text-xs font-bold hover:bg-cyan-50 transition shrink-0"
                  >
                    Coba Sekarang
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  <span className="text-[#009EB8]">Enam struktur data inti,</span> bekerja nyata di
                  setiap alur medis.
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  Seluruh struktur data diimplementasikan manual di kode sumber lengkap dengan
                  pengujian kompleksitas waktu.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {FEATURE_CARDS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-4 rounded-2xl bg-white border border-slate-100 shadow-soft hover:border-cyan-200 transition space-y-3"
                    >
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#008EA8] text-white flex items-center justify-center shadow-sm">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                        <p className="text-xs text-slate-500 leading-relaxed mt-1">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: KORIDOR SURABAYA – MOJOKERTO – NGANJUK – MALANG */}
        <section id="jaringan" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  Fokus koridor{" "}
                  <span className="text-[#009EB8]">Surabaya, Mojokerto, Nganjuk &amp; Malang</span>
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  Peta 3D difokuskan khusus pada jaringan rujukan antar-kota Jawa Timur Tengah agar
                  simulasi jalur rujukan dan distribusi darah tetap terarah.
                </p>
              </div>

              <div className="space-y-3">
                {CORRIDOR_HIGHLIGHTS.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-cyan-200/80 shadow-sm"
                  >
                    <div className="w-12 h-12 rounded-xl bg-cyan-50 text-[#009EB8] flex items-center justify-center shrink-0 font-extrabold text-sm">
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
              <div className="rounded-[26px] bg-gradient-to-br from-cyan-50/80 to-sky-50/50 border border-cyan-100 p-6 sm:p-8">
                <svg
                  viewBox="0 0 560 360"
                  className="w-full h-auto block"
                  aria-label="Peta Koridor Surabaya Mojokerto Nganjuk Malang"
                >
                  <defs>
                    <linearGradient id="jatimGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#00B8D4" />
                      <stop offset="100%" stopColor="#007E98" />
                    </linearGradient>
                  </defs>

                  {/* Clean Corridor Silhouette */}
                  <path
                    d="M 65,175 C 125,120 265,65 445,56 C 498,54 522,125 495,215 C 468,298 425,342 355,335 C 245,324 125,278 72,235 C 50,218 48,192 65,175 Z"
                    fill="url(#jatimGrad)"
                  />

                  {/* Connecting Toll & Bypass Graph Edges */}
                  <g stroke="#ffffff" strokeWidth="2.5" strokeOpacity="0.65" strokeDasharray="6 5">
                    <line x1="118" y1="205" x2="268" y2="162" />
                    <line x1="268" y1="162" x2="405" y2="105" />
                    <line x1="405" y1="105" x2="382" y2="286" />
                    <line x1="268" y1="162" x2="382" y2="286" />
                  </g>

                  {/* Active Route Highlight */}
                  <line
                    x1="268"
                    y1="162"
                    x2="405"
                    y2="105"
                    stroke="#ffffff"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* 4 Regional Hubs with Zero Overlap */}
                  {CORRIDOR_POINTS.map((p) => (
                    <g key={p.name}>
                      <circle cx={p.x} cy={p.y} r="15" fill="#ffffff" fillOpacity="0.25" />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r="7"
                        fill={p.role === "kritis" ? "#FDA4AF" : "#ffffff"}
                        stroke="#ffffff"
                        strokeWidth="2.5"
                      />
                      <text
                        x={p.x}
                        y={p.y - 18}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill="#ffffff"
                        paintOrder="stroke"
                        stroke="#007E98"
                        strokeWidth="3.5"
                        strokeLinejoin="round"
                      >
                        {p.name}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: WORKFLOW APLIKASI (EXACT FLOWCHART ALIGNMENT) */}
        <section id="alur" className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-20">
          <div className="rounded-[28px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] px-6 sm:px-10 py-12 text-white shadow-xl shadow-cyan-900/10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Alur Layanan End-to-End di SuraMed-Flow
              </h2>
              <p className="text-sm text-cyan-50/90">
                Dari registrasi pasien dan cetak struk antrean hingga keputusan bed ICU, rujukan,
                dan distribusi darah PMI pada peta 3D.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="bg-white text-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-extrabold flex items-center justify-center">
                        {item.step}
                      </span>
                      <div className="w-9 h-9 rounded-xl bg-cyan-50 text-[#009EB8] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed mt-1.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-9 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 shadow-lg transition"
              >
                Mulai Masuk ke Aplikasi
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-100 bg-slate-50/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <HeartPulse className="w-4 h-4 text-[#009EB8]" />
            <span>SuraMed-Flow · Koridor Surabaya, Mojokerto, Nganjuk &amp; Malang</span>
          </div>
          <p>Proyek Akhir Struktur Data · S1 Pendidikan Teknologi Informasi UNESA · SDG 3</p>
        </div>
      </footer>
    </div>
  );
}

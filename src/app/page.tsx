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
    desc: "Menghitung rute tercepat antar-13 RS Surabaya dan UDD PMI Embong Ploso dengan bobot jarak & kemacetan jalan.",
  },
  {
    icon: GitBranch,
    title: "Hierarki 5 Wilayah Surabaya (Tree + Rekursif DFS)",
    desc: "Menghitung otomatis ketersediaan bed ICU dan antrean pasien dari level RS, Wilayah (Pusat/Timur/Selatan/Barat/Utara), hingga Kota.",
  },
  {
    icon: RotateCcw,
    title: "Undo Aksi & Siklus Donor (Stack + Linked List)",
    desc: "Rollback tindakan nakes O(1) via Stack, jejak perawatan Doubly Linked List, dan rotasi event donor Circular Linked List.",
  },
];

const SURABAYA_HIGHLIGHTS = [
  {
    badge: "13 RS",
    isText: true,
    text: "Mencakup 13 RS nyata di 5 wilayah Surabaya (Soetomo, RSUA, Ramelan, Siloam, Premier, National, BDH, Soewandhie, Haji, dll.) + UDD PMI.",
  },
  {
    icon: Layers,
    isText: false,
    text: "Simulasi Peta 3D WebGL (Pagi, Siang, Malam) dengan NPC Motor, Mobil, Ambulans 112 & Mobil PMI berjalan 3x kecepatan nyata mengikuti jalan.",
  },
  {
    icon: ShieldCheck,
    isText: false,
    text: "Terhubung ke PostgreSQL Multi-User (Supabase RBAC) dengan generator data pasien sintetis yang aman sesuai etika CPL-9.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "1",
    icon: Ticket,
    title: "Warga NPC / Registrasi Manual",
    desc: "Warga berangkat naik motor/mobil/ambulans ke RS terdekat (atau daftar manual) untuk memperoleh nomor antrean & struk.",
  },
  {
    step: "2",
    icon: Building2,
    title: "Triase Nakes & Cek Bed ICU",
    desc: "Nakes memeriksa antrean: jika bed tersedia pasien ditempatkan; jika penuh Dijkstra mencari RS Surabaya alternatif & merujuk.",
  },
  {
    step: "3",
    icon: Activity,
    title: "Monitoring & Cek Stok Darah",
    desc: "Pemantauan tanda vital ICU: jika stok darah cukup pasien lanjut rawat; jika kurang sistem memicu permintaan UDD PMI.",
  },
  {
    step: "4",
    icon: Droplets,
    title: "Distribusi 3D & Surat Medis",
    desc: "Mobil PMI mengirim darah lewat rute Dijkstra pada Peta 3D Surabaya hingga tiba, lalu obat diserahkan & surat resmi terbit.",
  },
];

const SURABAYA_MAP_NODES = [
  { name: "RSUD BDH", x: 105, y: 152, role: "rs" },
  { name: "National Hosp", x: 162, y: 238, role: "rs" },
  { name: "UDD PMI", x: 278, y: 155, role: "pmi" },
  { name: "Dr. Soetomo", x: 325, y: 168, role: "kritis" },
  { name: "Soewandhie", x: 322, y: 102, role: "rs" },
  { name: "Mitra Kenjeran", x: 432, y: 108, role: "rs" },
  { name: "RSUA & Haji", x: 448, y: 185, role: "rs" },
  { name: "RS Premier", x: 408, y: 262, role: "rs" },
  { name: "Ramelan & RSI", x: 282, y: 278, role: "kritis" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900">
                Sura<span className="text-[#009EB8]">Med</span>
              </span>
              <span className="block text-[10px] sm:text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                SDG 3 · Kota Surabaya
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
              13 RS Surabaya
            </a>
            <a href="#alur" className="hover:text-[#009EB8] transition">
              Alur Layanan
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-full text-sm font-semibold text-[#008EA8] hover:bg-cyan-50 transition"
            >
              Buka Dashboard
            </Link>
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
        {/* SECTION 1: HERO BANNER */}
        <section id="beranda" className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 pb-12 sm:pb-14">
          <div className="relative rounded-[24px] sm:rounded-[28px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] text-white overflow-hidden shadow-xl shadow-cyan-900/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-5 sm:px-10 lg:px-12 pt-8 sm:pt-10 lg:py-0">
              <div className="lg:col-span-6 lg:py-14 space-y-4 sm:space-y-5 z-10">
                <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-[11px] sm:text-xs font-semibold">
                  SDG 3 · Proyek Akhir Struktur Data UNESA
                </span>

                <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.15] tracking-tight">
                  Simulasi 3D Layanan RS &amp; Distribusi Darah PMI Surabaya.
                </h1>

                <p className="text-xs sm:text-base text-cyan-50/90 leading-relaxed max-w-lg">
                  Memvisualisasikan 13 rumah sakit nyata Surabaya &amp; UDD PMI Embong Ploso dengan
                  pergerakan NPC warga (motor, mobil, ambulans 112, mobil PMI) 3x kecepatan nyata
                  berbasis 6 Struktur Data Wajib.
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 transition shadow-md"
                  >
                    Masuk Sesuai Role
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/15 border border-white/35 text-white font-semibold text-sm hover:bg-white/25 transition"
                  >
                    Buka Live 3D Sandbox
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 relative flex justify-center lg:justify-end items-end pt-2 lg:pt-8">
                <div className="hidden lg:flex flex-col gap-3 absolute -left-4 top-10 z-20 max-w-[250px]">
                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg">
                    <span className="w-8 h-8 rounded-full bg-cyan-100 text-[#009EB8] flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">Auto-NPC 3x Real-Time</p>
                      <p className="text-slate-500">Motor · Mobil · Ambulans</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg translate-x-4">
                    <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <Droplets className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">Distribusi Darah PMI</p>
                      <p className="text-slate-500">Graph Dijkstra 14 Node</p>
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

                <div className="relative w-full max-w-[340px] sm:max-w-[390px] lg:max-w-[420px] overflow-hidden rounded-t-3xl">
                  <img
                    src={assetPath("/images/doctor-hero.jpg")}
                    alt="Dokter Koordinator SuraMed-Flow"
                    decoding="async"
                    fetchPriority="high"
                    className="w-full h-[270px] sm:h-[360px] lg:h-[375px] object-cover object-top"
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
        <section id="fitur" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-[24px] bg-gradient-to-br from-[#00B4CC] to-[#008EA8] p-4 sm:p-5 shadow-xl shadow-cyan-900/10 space-y-4">
                <div className="bg-white rounded-2xl overflow-hidden shadow-md">
                  <img
                    src={assetPath("/images/nurse-feature.jpg")}
                    alt="Tenaga Kesehatan Memantau Antrean"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-72 sm:h-80 object-cover object-[50%_18%]"
                  />
                </div>
                <div className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl p-3.5 sm:p-4 text-white flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] sm:text-xs font-semibold text-cyan-100">
                      Cakupan Kota Surabaya
                    </p>
                    <p className="text-sm sm:text-base font-extrabold">13 RS Rujukan + UDD PMI</p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="px-3.5 py-2 rounded-xl bg-white text-[#00839E] text-xs font-bold hover:bg-cyan-50 transition shrink-0"
                  >
                    Coba Live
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
                <p className="text-xs sm:text-sm text-slate-500 mt-2">
                  Seluruh struktur data diimplementasikan manual di kode sumber lengkap dengan
                  pengujian benchmark kompleksitas waktu (1.000 &amp; 5.000 data).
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

        {/* SECTION 3: JARINGAN 13 RS & UDD PMI KOTA SURABAYA */}
        <section id="jaringan" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  Fokus penuh{" "}
                  <span className="text-[#009EB8]">5 Wilayah Kota Surabaya</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-2">
                  Peta 3D dikunci khusus pada Kota Surabaya (Pusat, Timur, Selatan, Barat, Utara)
                  agar detail gedung 3D, mode malam hari, dan pergerakan kendaraan di jalan raya
                  berjalan optimal dan mulus.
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
              <div className="rounded-[24px] bg-gradient-to-br from-cyan-50/80 to-sky-50/50 border border-cyan-100 p-4 sm:p-7">
                <svg
                  viewBox="0 0 560 350"
                  className="w-full h-auto block"
                  aria-label="Peta Jaringan 13 Rumah Sakit dan UDD PMI Kota Surabaya"
                >
                  <defs>
                    <linearGradient id="sbyGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#00B8D4" />
                      <stop offset="100%" stopColor="#007E98" />
                    </linearGradient>
                  </defs>

                  {/* Clean Kota Surabaya Silhouette */}
                  <path
                    d="M 75,145 C 125,92 225,52 348,54 C 425,55 488,98 504,168 C 516,225 496,298 430,314 C 350,332 232,320 142,292 C 74,270 46,204 75,145 Z"
                    fill="url(#sbyGrad)"
                  />

                  {/* Arterial Surabaya Graph Edges */}
                  <g stroke="#ffffff" strokeWidth="2.2" strokeOpacity="0.6" strokeDasharray="5 5">
                    <line x1="105" y1="152" x2="162" y2="238" />
                    <line x1="162" y1="238" x2="278" y2="155" />
                    <line x1="162" y1="238" x2="282" y2="278" />
                    <line x1="278" y1="155" x2="322" y2="102" />
                    <line x1="322" y1="102" x2="432" y2="108" />
                    <line x1="432" y1="108" x2="448" y2="185" />
                    <line x1="325" y1="168" x2="448" y2="185" />
                    <line x1="448" y1="185" x2="408" y2="262" />
                    <line x1="408" y1="262" x2="282" y2="278" />
                    <line x1="278" y1="155" x2="282" y2="278" />
                  </g>

                  {/* Active Highlighted Dijkstra Route */}
                  <line
                    x1="278"
                    y1="155"
                    x2="325"
                    y2="168"
                    stroke="#ffffff"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Surabaya Nodes */}
                  {SURABAYA_MAP_NODES.map((p) => (
                    <g key={p.name}>
                      <circle cx={p.x} cy={p.y} r="13" fill="#ffffff" fillOpacity="0.22" />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r="6.5"
                        fill={
                          p.role === "pmi"
                            ? "#FDE047"
                            : p.role === "kritis"
                              ? "#FDA4AF"
                              : "#ffffff"
                        }
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={p.x}
                        y={p.y - 14}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#ffffff"
                        paintOrder="stroke"
                        stroke="#007E98"
                        strokeWidth="3.2"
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

        {/* SECTION 4: WORKFLOW APLIKASI */}
        <section id="alur" className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-16 sm:pb-20">
          <div className="rounded-[24px] sm:rounded-[28px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] px-5 sm:px-10 py-10 sm:py-12 text-white shadow-xl shadow-cyan-900/10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-xl sm:text-3xl font-extrabold leading-tight">
                Alur Simulasi End-to-End di SuraMed-Flow
              </h2>
              <p className="text-xs sm:text-sm text-cyan-50/90">
                Mulai dari RS kosong hingga warga NPC bergerak menuju RS, triase IGD, keputusan
                bed ICU, rujukan ambulans, dan distribusi darah PMI pada Peta 3D Surabaya.
              </p>
            </div>

            <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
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

            <div className="mt-8 sm:mt-9 text-center">
              <Link
                href="/login"
                className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-7 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 shadow-lg transition"
              >
                Mulai Masuk ke Aplikasi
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
            <span>SuraMed-Flow · Simulasi 3D 13 RS &amp; UDD PMI Kota Surabaya</span>
          </div>
          <p>Proyek Akhir Struktur Data · S1 Pendidikan Teknologi Informasi UNESA · SDG 3</p>
        </div>
      </footer>
    </div>
  );
}

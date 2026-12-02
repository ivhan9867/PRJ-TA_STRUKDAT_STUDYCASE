import Link from "next/link";
import { assetPath } from "@/lib/assetPath";
import {
  Activity,
  ArrowRight,
  Droplets,
  GitBranch,
  HeartPulse,
  Layers,
  MapPin,
  Network,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";

const FEATURE_CARDS = [
  {
    icon: HeartPulse,
    title: "Antrean Triase IGD & Request PMI (Queue)",
    desc: "Mengatur antrean pasien IGD (Merah/Kuning/Hijau) dengan Priority Queue serta antrean resep Farmasi & permintaan darah PMI.",
  },
  {
    icon: Network,
    title: "Rute Tercepat Distribusi Darah (Graph)",
    desc: "Algoritma Dijkstra menghitung jalur tercepat kurir darah PMI menuju RS maupun rujukan ambulans dengan faktor kemacetan Surabaya.",
  },
  {
    icon: GitBranch,
    title: "Hierarki Wilayah & Kapasitas (Tree + Rekursif)",
    desc: "Penelusuran DFS rekursif otomatis menjumlahkan bed ICU kosong dan stok darah dari level Kecamatan, Wilayah, hingga Kota Surabaya.",
  },
  {
    icon: RotateCcw,
    title: "Riwayat Undo & Siklus Donor (Stack + Linked List)",
    desc: "Rollback aksi operator RS/PMI dalam O(1) via Stack, alur pasien via Doubly Linked List, serta jadwal donor rutin via Circular Linked List.",
  },
];

const SURABAYA_HIGHLIGHTS = [
  {
    badge: "1°",
    isText: true,
    text: "Platform simulasi terpadu pertama yang menghubungkan 6 RS rujukan utama Surabaya dan UDD PMI Embong Ploso dalam satu graf live.",
  },
  {
    icon: Layers,
    isText: false,
    text: "Menerapkan seluruh 6 struktur data wajib secara manual (bukan library instan) lengkap dengan panel inspeksi & benchmark Big-O.",
  },
  {
    icon: ShieldCheck,
    isText: false,
    text: "Menggunakan data sintetis yang etis (CPL-9), mendukung multi-user RBAC, dan berkontribusi nyata pada target SDG 3.",
  },
];

const MAP_NODES = [
  { name: "RS Husada", x: 56, y: 26, status: "normal" },
  { name: "PMI Embong Ploso", x: 43, y: 42, status: "pmi" },
  { name: "RSUD Dr. Soetomo", x: 60, y: 44, status: "kritis" },
  { name: "RSUA Mulyorejo", x: 78, y: 36, status: "normal" },
  { name: "RS Premier", x: 74, y: 63, status: "padat" },
  { name: "RSAL Ramelan", x: 40, y: 69, status: "kritis" },
  { name: "RSI Jemursari", x: 54, y: 80, status: "normal" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* Subtle decorative soft teal background shapes */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-cyan-50 blur-3xl opacity-80" />
        <div className="absolute right-0 top-[560px] h-80 w-80 rounded-full bg-sky-50 blur-3xl opacity-70" />
      </div>

      {/* Top Navigation Bar (Reference 1 style) */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                Sura<span className="text-[#009EB8]">Med</span>
              </span>
              <span className="block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Flow · Surabaya
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#beranda" className="hover:text-[#009EB8] transition">
              Beranda
            </a>
            <a href="#fitur" className="hover:text-[#009EB8] transition">
              Fitur &amp; Struktur Data
            </a>
            <a href="#jaringan" className="hover:text-[#009EB8] transition">
              Jaringan Surabaya
            </a>
            <a href="#cara-kerja" className="hover:text-[#009EB8] transition">
              Cara Kerja
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center px-4 py-2.5 rounded-full text-sm font-semibold text-[#008EA8] hover:bg-cyan-50 transition"
            >
              Preview Dashboard
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-r from-[#00B4CC] to-[#008CA8] hover:brightness-105 shadow-card-sky transition"
            >
              Masuk Sistem
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: HERO ROUNDED TEAL BANNER (Matching Reference 1 Hero) */}
        <section id="beranda" className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-16">
          <div className="relative rounded-[32px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] text-white overflow-hidden shadow-xl shadow-cyan-900/10">
            {/* Soft geometric backdrop circles */}
            <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute bottom-0 right-1/3 w-96 h-96 rounded-full bg-cyan-300/10 blur-2xl" />

            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-7 sm:px-12 pt-10 sm:pt-12 lg:py-0">
              {/* Left Hero Copy */}
              <div className="lg:col-span-6 lg:py-14 space-y-5 z-10">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-xs font-semibold tracking-wide">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>SDG 3 · Proyek Akhir Struktur Data UNESA</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.15] tracking-tight">
                  Rumah Sakit &amp; PMI Surabaya, terhubung tanpa jeda.
                </h1>

                <p className="text-sm sm:text-base text-cyan-50/90 leading-relaxed max-w-lg">
                  Platform simulasi full-stack pertama di Surabaya yang mengintegrasikan antrean
                  IGD, kapasitas ICU, Farmasi, serta distribusi darah UDD PMI menggunakan 6 struktur
                  data teruji secara real-time.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 transition shadow-md"
                  >
                    Buka Menu Login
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

              {/* Right Hero Doctor + 3 Floating White Notification Pills (Exact Ref 1 Motif) */}
              <div className="lg:col-span-6 relative flex justify-center lg:justify-end items-end pt-4 lg:pt-8">
                {/* 3 Floating Status Pills */}
                <div className="hidden sm:flex flex-col gap-3 absolute left-0 lg:-left-6 top-10 z-20 max-w-[260px]">
                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg shadow-cyan-950/15">
                    <span className="w-8 h-8 rounded-full bg-cyan-100 text-[#009EB8] flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">IGD RSUD Dr. Soetomo</p>
                      <p className="text-slate-500">Priority Queue · 2 Bed ICU kosong</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg shadow-cyan-950/15 translate-x-4">
                    <span className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <Droplets className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">UDD PMI Embong Ploso</p>
                      <p className="text-slate-500">Kirim 3x O- via Dijkstra (4.8 km)</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-white text-slate-800 rounded-2xl px-3.5 py-2.5 shadow-lg shadow-cyan-950/15">
                    <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </span>
                    <div className="text-xs leading-snug">
                      <p className="font-bold">Event Donor Balai Kota</p>
                      <p className="text-slate-500">Circular LL · 42 pendonor aktif</p>
                    </div>
                  </div>
                </div>

                {/* Doctor Portrait seamlessly blended on teal */}
                <div className="relative w-full max-w-[400px] lg:max-w-[430px] overflow-hidden rounded-t-3xl">
                  <img
                    src={assetPath("/images/doctor-hero.jpg")}
                    alt="Dokter Koordinator SuraMed-Flow"
                    decoding="async"
                    fetchPriority="high"
                    className="w-full h-[320px] sm:h-[380px] object-cover object-top"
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

        {/* SECTION 2: FEATURE SPLIT (Matching Reference 1 Nurse + Phone UI + 4 Teal Icon Cards) */}
        <section id="fitur" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Visual: Nurse + Mini App Preview Card on Teal Block */}
            <div className="lg:col-span-6 relative flex items-center justify-center">
              <div className="relative w-full max-w-[480px] flex items-end justify-center">
                {/* Dark geometric cross accent (signature Ref 1 element) */}
                <div className="hidden sm:block absolute -left-3 bottom-4 w-24 h-24 rounded-3xl bg-slate-900 -z-10" />
                <div className="hidden sm:block absolute left-10 -bottom-4 w-16 h-16 rounded-2xl bg-slate-900 -z-10" />

                {/* Teal rounded backdrop card */}
                <div className="relative w-full rounded-[28px] bg-gradient-to-br from-[#00B4CC] to-[#008EA8] p-5 sm:p-6 pt-6 flex items-end gap-4 shadow-xl shadow-cyan-900/10">
                  {/* Nurse Cutout Card */}
                  <div className="w-[46%] shrink-0 bg-white rounded-2xl overflow-hidden shadow-md border border-white/60 self-stretch flex items-end">
                    <img
                      src={assetPath("/images/nurse-feature.jpg")}
                      alt="Perawat Menggunakan SuraMed-Flow"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-64 sm:h-72 object-cover object-top"
                    />
                  </div>

                  {/* Mini Mobile Dashboard Mockup */}
                  <div className="w-[54%] bg-white rounded-2xl p-4 shadow-lg text-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#00B4CC]" />
                        <span className="text-xs font-extrabold text-slate-900">SuraMed UI</span>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
                        Live
                      </span>
                    </div>

                    <div className="rounded-xl bg-gradient-to-r from-[#00B4CC] to-[#008CA8] p-3 text-white">
                      <p className="text-[10px] uppercase tracking-wider text-cyan-100">
                        Status Surabaya
                      </p>
                      <p className="text-sm font-bold mt-0.5">17 / 44 Bed ICU Kosong</p>
                    </div>

                    <div className="space-y-2">
                      {[
                        { label: "IGD Dr. Soetomo", val: "7 antre", dot: "bg-rose-500" },
                        { label: "Stok O- PMI", val: "6 kantong", dot: "bg-amber-500" },
                        { label: "RSUA Mulyorejo", val: "4 ICU bebas", dot: "bg-emerald-500" },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between text-[11px] bg-slate-50 rounded-lg px-2.5 py-2"
                        >
                          <span className="flex items-center gap-1.5 font-medium text-slate-700 truncate">
                            <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                            {row.label}
                          </span>
                          <span className="font-bold text-slate-900 shrink-0">{row.val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Features List */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  <span className="text-[#009EB8]">Simulasi medis,</span> serahkan kompleksitasnya
                  pada struktur data!
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  Dirancang khusus untuk menjawab masalah nyata SDG 3 sekaligus memenuhi seluruh
                  komponen penilaian Struktur Data.
                </p>
              </div>

              <div className="space-y-3.5">
                {FEATURE_CARDS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-4 p-4 rounded-2xl bg-white border border-slate-100 shadow-soft hover:border-cyan-200 transition"
                    >
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#00B4CC] to-[#008EA8] text-white flex items-center justify-center shrink-0 shadow-sm">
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

        {/* SECTION 3: SURABAYA COVERAGE MAP (Matching Reference 1 Map Showcase) */}
        <section id="jaringan" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy & 3 Cyan-Bordered Cards */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  Terhubung di seluruh wilayah{" "}
                  <span className="text-[#009EB8]">Kota Surabaya...</span>
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  Mulai dari Pusat, Timur, hingga Selatan — pantau jaringan RS dan PMI lewat mode
                  Hybrid Geo Map &amp; Simulation Canvas.
                </p>
              </div>

              <div className="space-y-3.5">
                {SURABAYA_HIGHLIGHTS.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-cyan-200/90 shadow-sm hover:border-[#009EB8] transition"
                  >
                    <div className="w-12 h-12 rounded-xl bg-cyan-50 text-[#009EB8] flex items-center justify-center shrink-0 font-extrabold text-xl">
                      {item.isText ? (
                        item.badge
                      ) : item.icon ? (
                        <item.icon className="w-6 h-6" />
                      ) : null}
                    </div>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Stylized Teal Surabaya Network Map (Echoing Reference 1 Brazil Map) */}
            <div className="lg:col-span-7">
              <div className="relative rounded-[28px] bg-gradient-to-br from-cyan-50/70 to-sky-50/40 border border-cyan-100 p-6 sm:p-8">
                {/* Floating Facility Badges */}
                <div className="hidden sm:flex items-center gap-2 absolute top-5 right-6 bg-white rounded-full px-3.5 py-2 shadow-soft border border-slate-100 text-xs font-semibold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>6 RS Rujukan + UDD PMI</span>
                </div>

                <div className="hidden sm:flex items-center gap-2 absolute bottom-5 left-6 bg-white rounded-full px-3.5 py-2 shadow-soft border border-slate-100 text-xs font-semibold text-slate-700">
                  <Stethoscope className="w-4 h-4 text-[#009EB8]" />
                  <span>Hybrid Leaflet ↔ Graph Canvas</span>
                </div>

                {/* Stylized Surabaya Teal Silhouette & Connected Graph Dots */}
                <div className="relative w-full aspect-[16/11] max-h-[380px]">
                  <svg
                    viewBox="0 0 600 400"
                    className="w-full h-full"
                    aria-label="Peta Jaringan Kesehatan Surabaya"
                  >
                    {/* Stylized Surabaya City Shape in Teal */}
                    <path
                      d="M 115,120 C 160,65 255,48 345,58 C 430,68 498,108 525,180 C 548,242 520,312 455,345 C 385,380 270,378 190,348 C 118,322 72,265 82,195 C 88,162 96,142 115,120 Z"
                      fill="url(#sbyTealGrad)"
                    />
                    <defs>
                      <linearGradient id="sbyTealGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#00B8D4" />
                        <stop offset="100%" stopColor="#00839E" />
                      </linearGradient>
                    </defs>

                    {/* Subtle District Division Lines */}
                    <g stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.3" strokeDasharray="5 5">
                      <line x1="258" y1="168" x2="360" y2="176" />
                      <line x1="258" y1="168" x2="336" y2="104" />
                      <line x1="258" y1="168" x2="240" y2="276" />
                      <line x1="360" y1="176" x2="468" y2="144" />
                      <line x1="360" y1="176" x2="444" y2="252" />
                      <line x1="240" y1="276" x2="324" y2="320" />
                      <line x1="324" y1="320" x2="444" y2="252" />
                      <line x1="468" y1="144" x2="444" y2="252" />
                    </g>

                    {/* Highlighted Active Dijkstra Line PMI -> RSAL Ramelan */}
                    <line
                      x1="258"
                      y1="168"
                      x2="240"
                      y2="276"
                      stroke="#ffffff"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />

                    {/* Glowing White Nodes */}
                    {MAP_NODES.map((n) => {
                      const cx = (n.x / 100) * 600;
                      const cy = (n.y / 100) * 400;
                      const labelAbove = n.status === "pmi" || n.name === "RS Husada";
                      return (
                        <g key={n.name}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={n.status === "pmi" ? 15 : 11}
                            fill="#ffffff"
                            fillOpacity="0.24"
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r={n.status === "pmi" ? 7 : 5.5}
                            fill={n.status === "kritis" ? "#FDA4AF" : "#ffffff"}
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <text
                            x={cx}
                            y={labelAbove ? cy - 18 : cy + 22}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="700"
                            fill="#ffffff"
                            paintOrder="stroke"
                            stroke="#00839E"
                            strokeWidth="3"
                            strokeLinejoin="round"
                          >
                            {n.name}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: 3-STEP FLOW TEAL BANNER (Matching Bottom Section of Reference 1) */}
        <section id="cara-kerja" className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-20">
          <div className="rounded-[32px] bg-gradient-to-br from-[#06B6D4] via-[#009EB8] to-[#007D96] px-6 sm:px-12 py-12 sm:py-16 text-white relative overflow-hidden shadow-xl shadow-cyan-900/10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                <span className="text-slate-900">SuraMed-Flow,</span> pantau &amp; simulasikan
                ekosistem kesehatan dalam 3 langkah...
              </h2>
              <p className="text-sm text-cyan-50/90">
                Dari pemantauan publik hingga kontrol penuh admin simulator dan pengujian performa
                algoritma.
              </p>
            </div>

            {/* 3 Numbered Step Connectors + Clean Preview Cards */}
            <div className="relative mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Connector Line (Desktop) */}
              <div className="hidden md:block absolute top-6 left-[16%] right-[16%] h-0.5 bg-white/30" />

              {[
                {
                  step: "1",
                  title: "Login Sesuai Role",
                  desc: "Masuk sebagai Warga (Live Viewer), Operator RS, Operator PMI, atau Super Admin.",
                  previewTitle: "Role Access Gate",
                  previewRows: ["Super Admin · Full Control", "Operator RS · IGD & ICU", "Operator PMI · Darah"],
                },
                {
                  step: "2",
                  title: "Pantau Hybrid Map & Unit RS",
                  desc: "Beralih antara Geo Map Surabaya & Simulation Canvas, lalu klik RS ke denah IGD–ICU–Farmasi.",
                  previewTitle: "Dual-View Canvas",
                  previewRows: ["Geo Map ↔ Graph Canvas", "Denah IGD, ICU & Farmasi", "Rute Dijkstra Real-Time"],
                },
                {
                  step: "3",
                  title: "Jalankan Simulasi & Uji Big-O",
                  desc: "Aktifkan Play/Pause data sintetis, gunakan Undo Stack, dan lihat metrik struktur data.",
                  previewTitle: "Sandbox & Benchmark",
                  previewRows: ["Play/Pause Data Sintetis", "Stack Undo O(1)", "Tree DFS Agregasi"],
                },
              ].map((item) => (
                <div key={item.step} className="relative flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-900/85 border-2 border-cyan-200/70 text-white font-extrabold text-lg flex items-center justify-center z-10 shadow-md">
                    {item.step}
                  </div>
                  <h3 className="mt-4 font-bold text-base">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-cyan-50/90 leading-relaxed max-w-xs">
                    {item.desc}
                  </p>

                  {/* Mini White UI Screen Card (matching bottom phone cards in Ref 1) */}
                  <div className="mt-5 w-full bg-white text-slate-800 rounded-2xl p-4 shadow-lg text-left space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold text-[#008EA8]">{item.previewTitle}</span>
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    {item.previewRows.map((row) => (
                      <div
                        key={row}
                        className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 font-medium flex items-center gap-2"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00B4CC]" />
                        {row}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#00839E] font-bold text-sm hover:bg-cyan-50 shadow-lg transition"
              >
                Mulai Masuk ke Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-100 bg-slate-50/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <HeartPulse className="w-4 h-4 text-[#009EB8]" />
            <span>SuraMed-Flow · Simulasi RS &amp; PMI Kota Surabaya</span>
          </div>
          <p>Proyek Akhir Struktur Data · S1 Pendidikan Teknologi Informasi UNESA · SDG 3</p>
        </div>
      </footer>
    </div>
  );
}

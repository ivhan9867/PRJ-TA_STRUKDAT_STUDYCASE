<div align="center">
  <a href="https://www.suramed.my.id">
    <img src="docs/assets/suramed-banner.svg" alt="SuraMed: Platform Koordinasi Rumah Sakit & UDD PMI Kota Surabaya" width="100%" />
  </a>

  <br />
  <br />

  <p>
    <img src="https://img.shields.io/badge/Next.js-15-0B2545?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/React-19-0F4C81?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-1362A8?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/MapLibre_GL-3D-1B84F2?style=flat-square&logo=mapbox&logoColor=white" alt="MapLibre GL 3D" />
    <img src="https://img.shields.io/badge/Firebase_%26_Supabase-Auth_%2B_DB-059669?style=flat-square&logo=supabase&logoColor=white" alt="Firebase and Supabase" />
  </p>

  <p>
    <strong>Platform web full-stack koordinasi 13 Rumah Sakit rujukan dan UDD PMI Kota Surabaya (SDG 3)</strong><br />
    Proyek Akhir Mata Kuliah Struktur Data · S1 Pendidikan Teknologi Informasi · Universitas Negeri Surabaya
  </p>

  <p>
    <a href="https://www.suramed.my.id"><strong>Live Demo (suramed.my.id)</strong></a>
    &nbsp;·&nbsp;
    <a href="https://ivhan9867.github.io/PRJ-TA_STRUKDAT_STUDYCASE/">Mirror GitHub Pages</a>
    &nbsp;·&nbsp;
    <a href="#akun-pengujian-multi-role">Akun Pengujian</a>
    &nbsp;·&nbsp;
    <a href="#arsitektur--struktur-data">Arsitektur &amp; Struktur Data</a>
    &nbsp;·&nbsp;
    <a href="#instalasi--deployment">Instalasi &amp; Deploy</a>
  </p>
</div>

---

## Akun Pengujian Multi-Role

Seluruh akses dashboard dilindungi *Auth Guard* ketat tanpa pintasan URL (`?role=...`). Untuk keperluan pengujian multi-role oleh dosen penguji, silakan masuk melalui halaman **`/login`** ([suramed.my.id/login](https://www.suramed.my.id/login)) menggunakan kredensial berikut:

| Peran | Email | Kata Sandi | Cakupan Hak Akses |
| :--- | :--- | :--- | :--- |
| **Super Admin** (`Command Center`) | `superadmin@suramed.id` | `SuramedAdmin2026!` | Akses penuh semua 5 tab, kontrol Sandbox Peta 3D (`1x/2x/3x`, DBD, Laka Lantas, Kemacetan), **Manajemen Fasilitas & Kapasitas RS** (ICU, IGD, layanan RS, tambah RS baru), Nakes, PMI, & *Undo Stack*. |
| **Tenaga Kesehatan / Operator RS** (`operator_rs`) | `nakes@suramed.id` | `SuramedNakes2026!` | `Overview`, `Registrasi Pasien`, `Layanan Nakes` (Triase IGD, monitoring ICU, **tambah & minta darah custom RS**, Farmasi FIFO, cetak surat medis PDF), `Live Mapping RS`, & pantau `PMI & Analitik`. |
| **Petugas UDD PMI** (`operator_pmi`) | `pmi@suramed.id` | `SuramedPmi2026!` | `Overview`, `Live Mapping RS` (kirim darah & pindah lokasi Event Donor), & kelola penuh `PMI & Analitik` (**tambah stok custom & kirim 5 golongan darah** via Dijkstra). |
| **Masyarakat / Pasien** (`public`) | Login **Google** / daftar di tab `Daftar Akun` | Bebas (Firebase Auth) | Akses terbatas 3 menu: `Overview` (daftar RS scrollable), `Registrasi Pasien` (+ **Cetak Struk PDF** khusus tiket), & `Live Mapping RS` (mode pantau). |

> **Etika & Privasi Data (CPL-9):** Seluruh data pasien pada aplikasi merupakan data sintetis buatan dengan penyamaran NIK (`3578••••••••xxxx`) tanpa menggunakan data medis pasien asli.

---

## Ringkasan Proyek & Kontribusi SDG 3

Pada kondisi lonjakan pasien darurat (seperti wabah DBD, kasus kardiovaskular, atau kecelakaan lalu lintas) di Kota Surabaya, keterlambatan informasi ketersediaan bed ICU antar-rumah sakit dan distribusi 5 golongan darah (`O+`, `O-`, `A+`, `B+`, `AB+`) dari UDD PMI dapat menghambat keselamatan pasien. **SuraMed** menyatukan pemantauan triase IGD, ketersediaan bed ICU, alur perawatan klinis, manajemen fasilitas & kapasitas RS, distribusi darah PMI, serta simulasi peta 3D jaringan jalan Surabaya dalam satu portal terpadu untuk mendukung **SDG 3 (*Good Health and Well-Being*)**.

---

## Cuplikan Antarmuka

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/preview-dashboard.png" alt="Dashboard Overview SuraMed" width="100%" />
      <p align="center"><sub><strong>Dashboard Command Center:</strong> Ringkasan bed ICU, antrean IGD, stok darah 5 golongan, dan okupansi real-time 13 RS Surabaya.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/preview-login.png" alt="Halaman Autentikasi SuraMed" width="100%" />
      <p align="center"><sub><strong>Portal Autentikasi:</strong> Login &amp; registrasi berbasis Firebase Authentication (Google Sign-In &amp; Email/Password) dengan RBAC.</sub></p>
    </td>
  </tr>
</table>

---

## Arsitektur & Struktur Data

<div align="center">
  <img src="docs/assets/suramed-architecture.svg" alt="Arsitektur Alur Klinis dan 6 Struktur Data Manual SuraMed" width="100%" />
</div>

<br />

Seluruh **6 struktur data wajib** diimplementasikan **secara manual dari nol** di [`src/core/structures/index.ts`](src/core/structures/index.ts) dan dapat diuji secara interaktif melalui tab **PMI & Analitik (Lab SD)** (*Push/Pop, Enqueue/Dequeue, Insert/Delete/Repeat, Pencarian Rekursif DFS, Perbandingan Graph Dijkstra vs BFS, dan Benchmark 1.000 / 5.000 data*).

| Struktur Data | Kelas & Operasi Manual | Penerapan Live di SuraMed | Kompleksitas | Analisis Kelebihan & Keterbatasan (CPMK-10) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Stack (LIFO)** | `CustomStack`<br>`push`, `pop`, `peek`, `size`, `toArrayTopFirst` | Riwayat aksi operator RS/PMI dan tombol **Undo / Rollback** satu klik. | $O(1)$ | **+** Rollback instan & hemat memori.<br>**-** Tidak mendukung akses acak ke tengah riwayat. |
| **2. Queue & Priority Queue** | `CustomQueue`, `CustomPriorityQueue`<br>`enqueue`, `dequeue`, `bubbleUp`, `sinkDown` | Triase IGD berbasis **Binary Min-Heap** (Merah P1 > Kuning P2 > Hijau P3) & antrean **Farmasi FIFO**. | FIFO $O(1)$<br>Heap $O(\log n)$ | **+** Pasien kritis langsung diprioritaskan di atas pasien ringan.<br>**-** Memerlukan *heapify* setiap operasi sisip/ekstrak. |
| **3. Linked List** | `CustomDoublyLinkedList`, `CustomCircularLinkedList`<br>`append`, `insertAfterCursor`, `removeAtCursor`, `advance`, `prev` | **Doubly LL:** *Care Pathway* tahapan klinis pasien ICU (`IGD ↔ ICU ↔ Farmasi`).<br>**Circular LL:** Siklus *repeat* jadwal Event Donor PMI. | Insert/Delete $O(1)$<br>Search $O(n)$ | **+** Sisip/hapus tahapan dinamis tanpa pergeseran array.<br>**-** Pencarian acak linear $O(n)$ dengan overhead pointer. |
| **4. Tree (N-ary)** | `RegionTreeNode`<br>Representasi hierarki + pencarian node | Hierarki 3 tingkat: `Kota Surabaya → 5 Wilayah → 13 Rumah Sakit`. | Search $O(N)$ | **+** Memodelkan relasi geografis bertingkat secara terstruktur.<br>**-** Membutuhkan traversal untuk agregasi nilai leaf. |
| **5. Rekursif (DFS)** | `aggregateRegionRecursive`, `findTreeNodeRecursive`<br>Traversal rekursif & akumulasi subtree | Menghitung otomatis total bed ICU kosong, total kapasitas bed, dan antrean IGD seluruh RS (19 *recursive calls*). | Waktu $O(N)$<br>Stack $O(h)$ | **+** Implementasi agregasi hierarki ringkas dan akurat.<br>**-** Kedalaman pohon tinggi meningkatkan beban call stack. |
| **6. Weighted Graph** | `CustomWeightedGraph`<br>`addVertex`, `addEdge`, `dijkstra`, `bfs` | Pencarian rute tercepat suplai darah PMI & rujukan ambulans antar-14 node dengan bobot kemacetan dinamis + komparasi **Dijkstra vs BFS**. | Dijkstra $O((V+E)\log V)$<br>BFS $O(V+E)$ | **+** Otomatis menghindari ruas jalan macet.<br>**-** Dijkstra tidak mendukung bobot negatif & lebih berat dibanding BFS tak berbobot. |
| **Auth & Cloud DB** | Firebase Auth + Supabase PostgreSQL Realtime | Autentikasi multi-role + 7 tabel relasional (`profiles`, `facilities`, `patients`, `blood_stocks`, `donor_events`, `dispatch_missions`, `activity_logs`) dengan RLS. | Cloud Sync | **+** Mendukung kolaborasi multi-user real-time.<br>**-** Bergantung koneksi internet (tersedia fallback *Sandbox Lokal*). |

---

## Simulasi Peta 3D Surabaya

Peta 3D difokuskan pada **Kota Surabaya (5 Wilayah · 14 Node Fasilitas · 24 Ruas Jalan Arteri)** dengan simulasi organik yang ringan dan interaktif:

- **Siklus Waktu 24 Jam Otomatis:** Dimulai dari `00:00` (*Dini Hari*) dan berjalan kontinu melalui transisi pencahayaan *Dini Hari → Pagi → Siang → Sore → Malam* dengan kecepatan terukur **`1x`, `2x`, atau `3x`**.
- **Kendaraan NPC Arah-Adaptif & Zoom-Adaptive:** Ikon top-down berotasi mengikuti arah jalan OSRM (**Motor**, **Mobil**, **Ambulans 112** dengan sirine merah-biru, **Mobil Unit PMI**, dan **Pendonor Warga**) yang otomatis menyesuaikan skala saat peta di-zoom.
- **Skenario Darurat Interaktif:** Simulasi **Laka Lantas** di ruas jalan Surabaya dengan evakuasi 2 tahap Ambulans 112 (ke TKP lalu ke IGD terdekat), lonjakan **Darurat DBD**, serta **Event Donor PMI** lapangan dengan konvoi restok darah ke UDD PMI Embong Ploso.
- **Distribusi 5 Golongan Darah:** Operator PMI dan peta 3D mendukung pengiriman darah penuh untuk golongan **`O+`, `O-`, `A+`, `B+`, dan `AB+`**.

<details>
<summary><strong>Daftar 14 Node Fasilitas Medis di 5 Wilayah Kota Surabaya</strong></summary>

| Wilayah | Fasilitas Terhubung |
| :--- | :--- |
| **Surabaya Pusat** | UDD PMI Kota Surabaya (Embong Ploso), RSUD Dr. Soetomo, RS Husada Utama, Siloam Hospitals Surabaya, RS Adi Husada Undaan Wetan |
| **Surabaya Timur** | RS Universitas Airlangga (RSUA), RSUD Haji Provinsi Jawa Timur, RS Premier Surabaya |
| **Surabaya Selatan** | RSPAL dr. Ramelan, RSI Surabaya Jemursari |
| **Surabaya Barat** | National Hospital Surabaya, RSUD Bhakti Dharma Husada (BDH) Benowo |
| **Surabaya Utara** | RSUD dr. Mohamad Soewandhie, RS Mitra Keluarga Kenjeran |

</details>

---

## Struktur Direktori

```text
src/
├── app/
│   ├── page.tsx                        # Landing page (Hero Carousel, Layanan Utama, Peta 3D Preview, Alur)
│   ├── login/page.tsx                  # Autentikasi Firebase (Google & Email/Password) + RBAC
│   └── dashboard/page.tsx              # State orchestrator multi-tab & sinkronisasi real-time
├── components/
│   ├── landing/                        # HeroDoctorCarousel, CoreServicesSection, SurabayaLanding3DPreview, WorkflowWaveSection
│   └── dashboard/                      # OverviewPanel, RegistrationPanel, HospitalOperationsPanel, Sandbox3DMap, PmiPanel, DsInspectorPanel
├── core/structures/index.ts            # Implementasi manual 6 Struktur Data (Stack, Queue, Heap, Linked List, Tree DFS, Graph)
├── data/surabayaSeed.ts                # Data 14 fasilitas Surabaya, graf 24 ruas arteri, 24 titik pemukiman NPC
└── lib/
    ├── firebase/client.ts              # Konfigurasi Firebase Web SDK & pemetaan role
    └── supabase/client.ts              # Klien Supabase PostgreSQL Multi-User
```

---

## Pengujian & Benchmark

- **Benchmark Struktur Data (`1.000` & `5.000` Pasien Sintetis):** Dapat dijalankan langsung pada tab **PMI & Analitik → Lab Struktur Data**. Pada 5.000 pasien acak (distribusi Merah/Kuning/Hijau), *Binary Min-Heap Priority Queue* melayani pasien kritis (Merah) pada rata-rata posisi antrean **~#834** dibanding *FIFO Queue* pada **~#2.500** (penurunan waktu tunggu kritis **~66%**) dengan waktu komputasi `< 5 ms`.
- **Verifikasi Build & Kualitas:**
  - `npx tsc --noEmit --incremental false`: **0 error** TypeScript.
  - `npm run build` (native Vercel) & `GITHUB_PAGES=true npm run build` (static export): **100% lulus**.
  - Visual & E2E QA pada Desktop (`1440×900`) dan Mobile (`390×844`): **0 error konsol**, **0 horizontal overflow**, seluruh alur klinis berjalan penuh.

---

## Instalasi & Deployment

### 1. Menjalankan Secara Lokal

```bash
# Clone repository
git clone https://github.com/ivhan9867/PRJ-TA_STRUKDAT_STUDYCASE.git
cd PRJ-TA_STRUKDAT_STUDYCASE

# Install dependensi
npm install

# Salin template environment variables dan isi kredensial Firebase & Supabase
cp .env.example .env.local

# Jalankan development server
npm run dev
```

Buka `http://localhost:3000` di browser.

### 2. Variabel Lingkungan (`.env.local` / Vercel / GitHub Secrets)

| Variabel | Fungsi |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Koneksi database PostgreSQL Multi-User & Realtime (jalankan [`supabase/schema.sql`](supabase/schema.sql) di SQL Editor Supabase). |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Konfigurasi Firebase Authentication (Google Sign-In & Email/Password). |
| `NEXT_PUBLIC_SUPERADMIN_EMAILS` *(opsional)* | Daftar email (pisahkan dengan koma) yang otomatis dipetakan ke peran `super_admin`. |

### 3. Deploy ke Vercel (Direkomendasikan)

1. Import repository ini di [Vercel](https://vercel.com/new) dengan preset **Next.js**.
2. Masukkan variabel lingkungan di atas pada **Project Settings → Environment Variables** (biarkan `GITHUB_PAGES` dan `NEXT_PUBLIC_BASE_PATH` kosong).
3. Setelah domain `*.vercel.app` aktif, tambahkan domain tersebut ke **Firebase Console → Authentication → Settings → Authorized domains** agar login Google langsung berjalan.

> Deployment otomatis ke GitHub Pages juga tetap tersedia melalui [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

---

## Sitasi Pustaka & Sumber Pihak Ketiga (CPL-9)

- **Next.js 15 & React 19:** Framework web & App Router ([nextjs.org](https://nextjs.org/))
- **Tailwind CSS v4:** Utility-first styling ([tailwindcss.com](https://tailwindcss.com/))
- **MapLibre GL JS:** Engine peta vektor 3D WebGL open-source ([maplibre.org](https://maplibre.org/))
- **Esri World Imagery & World Street Map / OpenStreetMap Contributors:** Citra satelit & data jaringan jalan Kota Surabaya ([openstreetmap.org](https://www.openstreetmap.org/))
- **OSRM Public Routing Engine:** Geometri rute jalan raya kendaraan ([project-osrm.org](https://project-osrm.org/))
- **Firebase Authentication:** Layanan autentikasi Google & Email/Password ([firebase.google.com](https://firebase.google.com/))
- **Supabase:** PostgreSQL Multi-User Database & Realtime ([supabase.com](https://supabase.com/))
- **Lucide React:** Pustaka ikon vektor SVG open-source ([lucide.dev](https://lucide.dev/))

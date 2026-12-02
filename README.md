# SuraMed-Flow — Simulasi 3D Layanan RS & Distribusi Darah PMI Surabaya (SDG 3)

Platform web full-stack **Next.js 15 + React 19 + TypeScript + MapLibre GL 3D + Supabase PostgreSQL Multi-User** untuk menyimulasikan koordinasi layanan **13 Rumah Sakit nyata di 5 Wilayah Kota Surabaya** (IGD, ICU, Farmasi & Surat Medis) serta distribusi darah **UDD PMI Kota Surabaya (Embong Ploso)** dalam mendukung **SDG 3 (*Good Health and Well-Being*)**, dibangun untuk **Proyek Akhir Mata Kuliah Struktur Data (S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya)**.

- **Live Demo (GitHub Pages):** https://ivhan9867.github.io/PRJ-TA_STRUKDAT_STUDYCASE/
- **Repository:** https://github.com/ivhan9867/PRJ-TA_STRUKDAT_STUDYCASE

---

## 1. Masalah Nyata, Pengguna, & Kontribusi SDG 3

Pada kondisi lonjakan pasien darurat (seperti wabah DBD, kasus kardiovaskular, atau kecelakaan lalu lintas) di Kota Surabaya, keterlambatan informasi ketersediaan bed ICU antar-rumah sakit dan keterlambatan distribusi golongan darah kritis (`O-`, `AB+`) dari UDD PMI dapat membahayakan nyawa pasien.

- **Pengguna Multi-Role (RBAC):**
  1. **Super Admin (`Command Center`)**: Kontrol penuh Sandbox 3D (Play/Pause, Speed `1x/3x/10x/30x`, Spawn NPC, Darurat DBD, Kemacetan Jalan, Reset Kosong / Demo Seed).
  2. **Operator Rumah Sakit (`Nakes`)**: Kelola Triase IGD (*Priority Queue*), cek ketersediaan bed ICU, rujukan antar-RS (*Graph Dijkstra*), *Care Pathway* (*Doubly Linked List*), *Farmasi FIFO*, dan cetak surat medis resmi.
  3. **Operator UDD PMI**: Pantau stok 5 golongan darah, validasi stok kritis, kirim suplai darah via *Graph Dijkstra 3D*, dan kelola siklus Event Donor (*Circular Linked List*).
  4. **Warga / Publik (`Viewer`)**: Pantau kondisi 13 RS Surabaya & peta 3D secara transparan, registrasi tiket antrean pasien, dan daftar donor darah.
- **Etika & Privasi Data (CPL-9):** Seluruh data pasien merupakan data sintetis buatan dengan penyamaran NIK (`3578••••••••xxxx`) tanpa menggunakan data medis pasien asli.

---

## 2. Cakupan Wilayah 3D & Simulasi Auto-NPC (3x Real-Time)

Peta 3D difokuskan khusus pada **Kota Surabaya (5 Wilayah · 14 Node Fasilitas · 24 Ruas Jalan Arteri)**:
- **Surabaya Pusat:** UDD PMI Embong Ploso, RSUD Dr. Soetomo, RS Husada Utama, Siloam Hospitals Surabaya, RS Adi Husada Undaan Wetan.
- **Surabaya Timur:** RS Universitas Airlangga (RSUA), RSUD Haji Provinsi Jawa Timur, RS Premier Surabaya.
- **Surabaya Selatan:** RSPAL dr. Ramelan, RSI Surabaya Jemursari.
- **Surabaya Barat:** National Hospital Surabaya, RSUD Bhakti Dharma Husada (BDH) Benowo.
- **Surabaya Utara:** RSUD dr. Mohamad Soewandhie, RS Mitra Keluarga Kenjeran.

### Fitur Simulasi Organik
- **Mulai dari RS Kosong (`0 Pasien`)**: Warga NPC sintetis berangkat secara acak dari **24 kawasan pemukiman Surabaya** menggunakan kendaraan sesuai kondisi medis (**Motor** `34 km/j`, **Mobil** `40 km/j`, **Ambulans 112** `56 km/j`, dan **Mobil Darah PMI** `50 km/j`) mengikuti rute jalan nyata Surabaya (OSRM driving route).
- **Kecepatan Proporsional Jarak Nyata (`3x` Default)**: Durasi perjalanan dihitung dari jarak jalan aktual (Haversine/OSRM) dibagi kecepatan nyata kendaraan, dipercepat **3x real-time** (dapat diatur ke `1x`, `3x`, `10x`, atau `30x`).
- **Mode Pencahayaan Pagi (`06:30`), Siang (`12:30`), Malam (`21:00`) & Auto Siklus** dengan pencahayaan kanvas gelap sinematik, jalur rute bercahaya, dan halo sirine merah-biru ambulans.

---

## 3. Implementasi Manual 6 Struktur Data Wajib & Analisis (CPMK-1, 2, 3, 4, 9, 10)

Seluruh struktur data wajib ditulis **manual dari nol** di [`src/core/structures/index.ts`](src/core/structures/index.ts) dan dapat diuji secara **interaktif** di tab **PMI & Lab SD** (*Push/Pop, Enqueue/Dequeue, Insert/Delete/Repeat, Pencarian Rekursif DFS, Perbandingan Graph Dijkstra vs BFS, & Benchmark 1.000/5.000 data*):

| Struktur Data | Operasi yang Dibuat | Penerapan Live di Aplikasi | Kompleksitas | Kelebihan & Keterbatasan (CPMK-10) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Stack (LIFO)** (`CustomStack`) | `push`, `pop`, `peek`, `size`, `toArrayTopFirst` | Riwayat aksi & tombol **Undo/Rollback** operator RS/PMI. | $O(1)$ | **+** Rollback instan & hemat memori.<br>**-** Tidak bisa akses acak ke tengah riwayat. |
| **2. Queue & Priority Queue** (`CustomQueue`, `CustomPriorityQueue`) | `enqueue`, `dequeue`, `peek`, `bubbleUp`, `sinkDown` | Antrean Triase IGD (**Binary Min-Heap**: Merah P1 > Kuning P2 > Hijau P3) & Antrean Resep Farmasi (**FIFO**). | FIFO $O(1)$, Heap $O(\log n)$ | **+** Pasien kritis langsung diprioritaskan di atas pasien ringan.<br>**-** Heap memerlukan penyeimbangan ulang tiap insert/extract. |
| **3. Linked List** (`CustomDoublyLinkedList`, `CustomCircularLinkedList`) | `append`, `insertAfterCursor`, `removeAtCursor`, `moveNext`, `movePrev`, `advance`, `prev`, `removeCurrent` | **Doubly LL**: *Care Pathway* tahapan pasien di kartu ICU (`IGD ↔ ICU ↔ Farmasi`).<br>**Circular LL**: Siklus *repeat* jadwal Event Donor PMI di kalender. | Insert/Delete $O(1)$, Search $O(n)$ | **+** Sisip/hapus tahapan dinamis tanpa geser array; siklus repeat alami.<br>**-** Pencarian acak linear $O(n)$ dan overhead pointer. |
| **4. Tree (N-ary)** (`RegionTreeNode`) | Representasi hierarki + `findTreeNodeRecursive` | Hierarki 3 tingkat: `Kota Surabaya → 5 Wilayah (Pusat/Timur/Selatan/Barat/Utara) → 13 RS`. | Search $O(N)$ | **+** Memodelkan relasi geografis bertingkat secara rapi.<br>**-** Butuh traversal untuk agregasi nilai leaf. |
| **5. Rekursif (DFS)** (`aggregateRegionRecursive`, `findTreeNodeRecursive`) | Traversal rekursif & akumulasi subtree | Menghitung otomatis total bed ICU kosong, total bed, dan antrean IGD dari 13 RS (19 *recursive calls* DFS). | Waktu $O(N)$, Memori Stack $O(h)$ | **+** Kode traversal hierarki ringkas & akurat.<br>**-** Pohon sangat dalam meningkatkan penggunaan call stack. |
| **6. Weighted Graph** (`CustomWeightedGraph`) | `addVertex`, `addEdge`, `dijkstra`, `bfs` | Pencarian rute tercepat distribusi darah PMI & rujukan ambulans antar-14 node Surabaya dengan bobot kemacetan dinamis + perbandingan **Dijkstra vs BFS**. | Dijkstra $O((V+E)\log V)$, BFS $O(V+E)$ | **+** Menghindari ruas jalan macet secara dinamis.<br>**-** Dijkstra tidak mendukung bobot negatif & lebih berat dari BFS tak berbobot. |
| **Database Multi-User** | Supabase Auth (RBAC) + PostgreSQL + Realtime | 7 tabel relasional (`profiles`, `facilities`, `patients`, `blood_stocks`, `donor_events`, `dispatch_missions`, `activity_logs`) + *Row Level Security*. | Cloud Persist & Live Sync | **+** Mendukung multi-user real-time antar peran.<br>**-** Bergantung koneksi internet (tersedia fallback *Sandbox Lokal*). |

---

## 4. Bukti Pengujian & Benchmark

- **Benchmark Efisiensi (`Uji 1.000` & `Uji 5.000 Data Sintetis`)**: Dapat dijalankan langsung di tab **PMI & Lab SD → 6. Benchmark & CPMK**. Pada 5.000 pasien acak (distribusi Merah/Kuning/Hijau), *Binary Min-Heap Priority Queue* melayani seluruh pasien kritis (Merah) pada rata-rata antrean **~#834** dibanding *FIFO Queue* biasa pada **~#2.500** (penurunan waktu tunggu kritis ~66%) dengan waktu komputasi `< 5 ms`.
- **Pengujian Fungsional & Responsivitas**:
  - `npx tsc --noEmit`: 0 error TypeScript.
  - `GITHUB_PAGES=true npm run build`: Static export 100% lulus (`6/6` static pages).
  - Visual & E2E QA pada Desktop (`1440×900`) dan Mobile (`390×844`): 0 error konsol, 0 horizontal overflow, alur Registrasi → Struk → Triase IGD → Cek Bed ICU → Rujukan Dijkstra / Permintaan PMI → Farmasi → Cetak Surat Medis berjalan penuh.

---

## 5. Cara Menjalankan Lokal & Setup Supabase

```bash
# 1. Install dependencies
npm install

# 2. (Opsional) Konfigurasi Database Multi-User Supabase
cp .env.example .env.local
# Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY

# 3. Jalankan development server
npm run dev
```

Buka **`http://localhost:3000`** di browser. Untuk build & preview static export (`out/`):

```bash
npx tsc --noEmit
npm run build
npm run preview
```

### Setup Database Multi-User (Supabase PostgreSQL)
1. Buat proyek di [Supabase](https://supabase.com/), buka **SQL Editor**, lalu jalankan isi [`supabase/schema.sql`](supabase/schema.sql).
2. Masukkan `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` ke `.env.local` (lokal) dan **GitHub Settings → Secrets and variables → Actions** (untuk deploy otomatis via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)).

---

## 6. Sitasi Pustaka & Sumber Pihak Ketiga (Ketentuan Etika CPL-9)

Aplikasi ini dibangun menggunakan pustaka open-source dan layanan peta publik berikut:
- **Next.js 15 & React 19** — Framework web & App Router ([nextjs.org](https://nextjs.org/)).
- **Tailwind CSS v4** — Utility-first styling ([tailwindcss.com](https://tailwindcss.com/)).
- **MapLibre GL JS** — Engine render peta vektor 3D WebGL open-source ([maplibre.org](https://maplibre.org/)).
- **OpenFreeMap & OpenStreetMap Contributors** — Gaya peta vektor *Liberty* & data jalan/bangunan Kota Surabaya ([openfreemap.org](https://openfreemap.org/), [openstreetmap.org](https://www.openstreetmap.org/)).
- **OSRM Public Routing Engine** — Penyesuaian geometri jalur berkendara jalan raya ([project-osrm.org](https://project-osrm.org/)).
- **Supabase** — PostgreSQL Multi-User Database, Authentication (RBAC), & Realtime ([supabase.com](https://supabase.com/)).
- **Lucide React** — Pustaka ikon vektor SVG open-source ([lucide.dev](https://lucide.dev/)).

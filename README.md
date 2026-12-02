# SuraMed-Flow — Simulasi Terpadu Rumah Sakit & PMI Surabaya (SDG 3)

Platform web full-stack **Next.js 15 + TypeScript + MapLibre GL 3D + Supabase PostgreSQL Multi-User** untuk menyimulasikan koordinasi layanan Rumah Sakit (IGD, ICU, Farmasi & Surat Medis) dan distribusi darah UDD PMI Kota Surabaya dalam mendukung **SDG 3 (*Good Health and Well-Being*)**, dibangun untuk **Proyek Akhir Mata Kuliah Struktur Data (S1 Pendidikan Teknologi Informasi, Universitas Negeri Surabaya)**.

- **Demo GitHub Pages:** `https://ivhan9867.github.io/PRJ-TA_STRUKDAT_STUDYCASE/`

---

## 1. Masalah Nyata & Kontribusi SDG 3

Pada kondisi lonjakan pasien darurat (seperti wabah DBD atau kecelakaan lalu lintas) di Kota Surabaya, keterlambatan informasi ketersediaan bed ICU dan keterlambatan distribusi golongan darah kritis dari UDD PMI dapat membahayakan pasien. **SuraMed-Flow** menyediakan command center terpadu dengan data sintetis etis (CPL-9), manajemen pasien end-to-end, visualisasi peta 3D Surabaya, dan pengujian efisiensi struktur data.

---

## 2. Implementasi 6 Struktur Data Wajib & Database Multi-User

Seluruh struktur data inti ditulis **manual dari nol** di [`src/core/structures/index.ts`](src/core/structures/index.ts):

| Struktur Data | Penerapan di Aplikasi | Kompleksitas |
| :--- | :--- | :--- |
| **Stack (LIFO)** | Riwayat aksi & tombol **Undo/Rollback** operator RS/PMI (`push`, `pop`, `peek`). | $O(1)$ |
| **Queue & Priority Queue** | Antrean Triase IGD (*Binary Min-Heap*: Merah > Kuning > Hijau) & Antrean Resep Farmasi (*FIFO*). | FIFO $O(1)$, Heap $O(\log n)$ |
| **Linked List (Doubly & Circular)** | *Care Pathway* tahapan pasien (`IGD ↔ ICU ↔ Farmasi ↔ Surat Pulang`) & siklus jadwal **Event Donor PMI** (*repeat*). | Insert/Delete $O(1)$, Search $O(n)$ |
| **Tree (N-ary)** | Hierarki `Kota Surabaya → Wilayah (Pusat/Timur/Selatan) → Rumah Sakit`. | Search $O(N)$ |
| **Rekursif (DFS)** | Agregasi bertingkat otomatis jumlah bed ICU kosong & antrean IGD pada subtree wilayah. | Waktu $O(N)$, Stack $O(h)$ |
| **Weighted Graph (Dijkstra & BFS)** | Penentuan rute tercepat pengiriman darah PMI → RS & rujukan ambulans antar-RS dengan bobot kemacetan dinamis. | Dijkstra $O((V+E)\log V)$ |
| **Database Multi-User (RBAC)** | **Supabase PostgreSQL + Auth + Realtime Sync** (`profiles`, `facilities`, `patients`, `blood_stocks`, `donor_events`, `dispatch_missions`, `activity_logs`) dengan *Row Level Security*. | Cloud Persist & Live Sync |

---

## 3. Menjalankan Secara Lokal

```bash
# 1. Install dependencies
npm install

# 2. (Opsional) Aktifkan Database Multi-User Supabase
cp .env.example .env.local
# Lalu isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY

# 3. Jalankan development server (hot reload)
npm run dev
```

Buka **`http://localhost:3000`** di browser.

### Build & Preview Static Export (`out/`)

Karena `next.config.ts` dikonfigurasi dengan `output: "export"` untuk GitHub Pages:

```bash
# Type-check & build produksi statis ke folder out/
npx tsc --noEmit
npm run build

# Preview hasil static export secara lokal
npm run preview
```

---

## 4. Setup Database Multi-User (Supabase PostgreSQL)

1. Buat proyek gratis di [Supabase](https://supabase.com/).
2. Buka **SQL Editor** di Dashboard Supabase, salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql), lalu klik **Run** (otomatis membuat 7 tabel relasional, trigger profil user, kebijakan RLS multi-role, Realtime publication, dan data awal Kota Surabaya).
3. Ambil **Project URL** dan **anon public key** di **Project Settings → API**:
   - Untuk lokal: masukkan ke `.env.local`.
   - Untuk GitHub Pages: tambahkan ke **GitHub Repo → Settings → Secrets and variables → Actions** dengan nama:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Push ke branch `main` — workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) akan otomatis mem-build dan men-deploy ke GitHub Pages.

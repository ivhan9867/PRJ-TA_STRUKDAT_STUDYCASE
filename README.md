# SuraMed-Flow — Simulasi Terpadu Rumah Sakit & PMI Surabaya (SDG 3)

Platform web **Next.js 15 + TypeScript + MapLibre GL 3D** untuk simulasi layanan Rumah Sakit (IGD, ICU, Farmasi & Surat Medis) dan distribusi darah UDD PMI Kota Surabaya dalam mendukung **SDG 3 (*Good Health and Well-Being*)**, dibangun untuk Proyek Akhir Mata Kuliah **Struktur Data (S1 Pendidikan Teknologi Informasi, UNESA)**..

---

## Fitur Utama

- **Overview & Analitik Klinis:** Ringkasan bed ICU kosong, beban antrean IGD, stok darah PMI, grafik okupansi RS Surabaya, kalender event donor darah, serta riwayat aksi.
- **Live 3D Surabaya Sandbox (`MapLibre GL JS`):** Peta 3D gedung-gedung nyata Kota Surabaya (OpenFreeMap Positron + fallback kota arsitektural 3D lokal otomatis), blok 3D highlight tiap RS/PMI yang dapat diklik langsung, simulasi kemacetan jalan, lonjakan DBD, dan animasi pergerakan kurir darah & ambulans rujukan berbasis jalur terpendek Dijkstra.
- **Manajemen IGD, ICU & Farmasi:** Registrasi pasien IGD dengan prioritas triase (*Merah > Kuning > Hijau*), pemindahan ke ruang ICU, antrean resep Farmasi, rujukan antar-RS terdekat yang memiliki bed ICU kosong, dan penerbitan surat medis resmi siap cetak.
- **PMI & Event Donor:** Pengelolaan stok kantong darah, pengiriman darah darurat ke RS Surabaya, dan pendaftaran donor pada jadwal event PMI.
- **Inspektor Struktur Data Lab:** Visualisasi & ringkasan langsung 6 struktur data wajib (*Stack*, *Queue / Priority Queue*, *Doubly & Circular Linked List*, *Tree*, *Rekursif*, dan *Weighted Graph Dijkstra*).

---

## Menjalankan Secara Lokal

```bash
# 1. Install dependencies
npm install

# 2. Jalankan development server
npm run dev

# 3. Type-check & build produksi
npx tsc --noEmit
npm run build
npm start
```

Buka **`http://localhost:3000`** di browser.

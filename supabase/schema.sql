-- ============================================================================
-- SuraMed-Flow — Supabase PostgreSQL Multi-User Relational Schema + Seed Data
-- Proyek Akhir Struktur Data (S1 Pendidikan Teknologi Informasi, UNESA)
-- Jalankan seluruh script ini 1x di Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. USER PROFILES (Multi-User RBAC terhubung ke auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role text not null default 'public' check (role in ('public', 'operator_rs', 'operator_pmi', 'super_admin')),
  facility text not null default 'Masyarakat Kota Surabaya',
  created_at timestamptz not null default now()
);

-- Trigger otomatis membuat profil saat user baru mendaftar via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, name, email, role, facility)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'public'),
    coalesce(new.raw_user_meta_data->>'facility', 'Masyarakat Kota Surabaya')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. FACILITIES (6 RS Rujukan Surabaya + UDD PMI Embong Ploso)
create table if not exists public.facilities (
  id text primary key,
  name text not null,
  short_name text not null,
  type text not null check (type in ('RS', 'PMI')),
  region text not null,
  district text not null,
  lat double precision not null,
  lng double precision not null,
  icu_total integer not null default 0,
  blood_stock_bags integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. PATIENTS (Data Sintetis Etis CPL-9 · IGD, ICU, Farmasi, Dipulangkan, Dirujuk)
create table if not exists public.patients (
  id text primary key,
  name text not null,
  age integer not null,
  gender text not null check (gender in ('L', 'P')),
  nik_masked text not null,
  blood_type text not null check (blood_type in ('O+', 'O-', 'A+', 'B+', 'AB+')),
  hospital_id text not null references public.facilities(id) on delete cascade,
  triage text not null check (triage in ('Merah', 'Kuning', 'Hijau')),
  priority_rank integer not null check (priority_rank in (1, 2, 3)),
  stage text not null check (stage in ('IGD', 'ICU', 'Farmasi', 'Dipulangkan', 'Dirujuk')),
  bed_code text,
  complaint text not null,
  diagnosis text not null,
  vitals jsonb not null default '{"bp":"120/80","hr":85,"spo2":98,"temp":36.8}'::jsonb,
  doctor_name text not null,
  needs_blood boolean not null default false,
  discharge_eligible boolean not null default false,
  prescription jsonb not null default '[]'::jsonb,
  care_pathway jsonb not null default '[]'::jsonb,
  admitted_at text not null default 'Baru saja',
  referred_to_hospital_id text,
  referred_to_hospital_name text,
  referral_route text,
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 4. PMI BLOOD STOCKS
create table if not exists public.blood_stocks (
  blood_type text primary key check (blood_type in ('O+', 'O-', 'A+', 'B+', 'AB+')),
  bags integer not null default 0,
  color text not null,
  updated_at timestamptz not null default now()
);

-- 5. PMI DONOR EVENTS (Circular Linked List Cycle)
create table if not exists public.donor_events (
  id text primary key,
  title text not null,
  location text not null,
  district text not null,
  date_day integer not null,
  date_label text not null,
  target_blood text not null,
  registered_count integer not null default 0,
  status text not null default 'Aktif' check (status in ('Aktif', 'Terjadwal')),
  updated_at timestamptz not null default now()
);

-- 6. DISPATCH MISSIONS (Rute Graph Dijkstra Kurir Darah & Ambulans Rujukan)
create table if not exists public.dispatch_missions (
  id text primary key,
  code text not null,
  courier_name text not null,
  kind text not null check (kind in ('blood', 'referral')),
  from_id text not null,
  to_id text not null,
  from_name text not null,
  to_name text not null,
  cargo_label text not null,
  node_path jsonb not null default '[]'::jsonb,
  distance_km double precision not null,
  weighted_cost double precision not null,
  eta_minutes integer not null,
  status text not null default 'In Transit',
  created_at timestamptz not null default now()
);

-- 7. ACTIVITY LOGS (Audit Trail Multi-User & Stack Undo Log)
create table if not exists public.activity_logs (
  id text primary key,
  title text not null,
  subtitle text not null,
  category text not null check (category in ('IGD', 'PMI', 'Farmasi', 'Rujukan')),
  structure_used text not null,
  actor_email text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- TABLE PRIVILEGES FOR SUPABASE ANON & AUTHENTICATED ROLES
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select on public.facilities, public.patients, public.blood_stocks, public.donor_events, public.dispatch_missions, public.activity_logs to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant insert, update, delete on public.patients, public.blood_stocks, public.dispatch_missions to authenticated;
grant update on public.facilities, public.donor_events to authenticated;
grant insert on public.activity_logs to authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Multi-User Access Control
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.facilities enable row level security;
alter table public.patients enable row level security;
alter table public.blood_stocks enable row level security;
alter table public.donor_events enable row level security;
alter table public.dispatch_missions enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles: user dapat membaca & memperbarui profilnya sendiri
drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Public Read untuk pemantauan Live Sandbox (SDG 3 Transparansi Publik)
drop policy if exists "public_read_facilities" on public.facilities;
create policy "public_read_facilities" on public.facilities for select using (true);
drop policy if exists "public_read_patients" on public.patients;
create policy "public_read_patients" on public.patients for select using (true);
drop policy if exists "public_read_blood_stocks" on public.blood_stocks;
create policy "public_read_blood_stocks" on public.blood_stocks for select using (true);
drop policy if exists "public_read_donor_events" on public.donor_events;
create policy "public_read_donor_events" on public.donor_events for select using (true);
drop policy if exists "public_read_missions" on public.dispatch_missions;
create policy "public_read_missions" on public.dispatch_missions for select using (true);
drop policy if exists "public_read_logs" on public.activity_logs;
create policy "public_read_logs" on public.activity_logs for select using (true);

-- Authenticated Multi-User Write Policies (berdasarkan role di public.profiles)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'public');
$$;

-- Operator RS & Super Admin boleh kelola pasien & fasilitas
drop policy if exists "rs_manage_patients" on public.patients;
create policy "rs_manage_patients" on public.patients
  for all
  to authenticated
  using (public.current_user_role() in ('operator_rs', 'super_admin'))
  with check (public.current_user_role() in ('operator_rs', 'super_admin'));

drop policy if exists "rs_pmi_update_facilities" on public.facilities;
create policy "rs_pmi_update_facilities" on public.facilities
  for update
  to authenticated
  using (public.current_user_role() in ('operator_rs', 'operator_pmi', 'super_admin'));

-- Operator PMI & Super Admin boleh kelola stok darah & misi kirim darah; semua user login boleh daftar donor
drop policy if exists "pmi_manage_blood_stocks" on public.blood_stocks;
create policy "pmi_manage_blood_stocks" on public.blood_stocks
  for all
  to authenticated
  using (public.current_user_role() in ('operator_pmi', 'super_admin', 'public'))
  with check (public.current_user_role() in ('operator_pmi', 'super_admin', 'public'));

drop policy if exists "auth_update_donor_events" on public.donor_events;
create policy "auth_update_donor_events" on public.donor_events
  for update
  to authenticated
  using (true);

drop policy if exists "ops_manage_missions" on public.dispatch_missions;
create policy "ops_manage_missions" on public.dispatch_missions
  for all
  to authenticated
  using (public.current_user_role() in ('operator_rs', 'operator_pmi', 'super_admin'))
  with check (public.current_user_role() in ('operator_rs', 'operator_pmi', 'super_admin'));

drop policy if exists "auth_insert_logs" on public.activity_logs;
create policy "auth_insert_logs" on public.activity_logs
  for insert
  to authenticated
  with check (true);

-- ============================================================================
-- ENABLE SUPABASE REALTIME FOR MULTI-USER LIVE SYNC
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.patients;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.blood_stocks;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.donor_events;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.dispatch_missions;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.activity_logs;
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- INITIAL SURABAYA SEED DATA (Idempotent: aman dijalankan berulang kali)
-- ============================================================================
insert into public.facilities (id, name, short_name, type, region, district, lat, lng, icu_total, blood_stock_bags)
values
  ('pmi', 'UDD PMI Kota Surabaya', 'PMI Embong Ploso', 'PMI', 'Pusat', 'Genteng, Surabaya Pusat', -7.2651, 112.7441, 0, 62),
  ('soetomo', 'RSUD Dr. Soetomo', 'RS Dr. Soetomo', 'RS', 'Pusat', 'Gubeng, Surabaya Pusat', -7.2683, 112.7581, 6, 10),
  ('husada', 'RS Husada Utama', 'RS Husada Utama', 'RS', 'Pusat', 'Tambaksari, Surabaya Pusat', -7.2654, 112.7565, 4, 9),
  ('siloam', 'Siloam Hospitals Surabaya', 'Siloam Gubeng', 'RS', 'Pusat', 'Gubeng, Surabaya Pusat', -7.2739, 112.7465, 5, 8),
  ('adihusada', 'RS Adi Husada Undaan Wetan', 'RS Adi Husada', 'RS', 'Pusat', 'Genteng, Surabaya Pusat', -7.2535, 112.7478, 4, 8),
  ('rsua', 'RS Universitas Airlangga (RSUA)', 'RSUA Mulyorejo', 'RS', 'Timur', 'Mulyorejo, Surabaya Timur', -7.2697, 112.7847, 6, 11),
  ('haji', 'RSUD Haji Provinsi Jawa Timur', 'RSUD Haji', 'RS', 'Timur', 'Sukolilo, Surabaya Timur', -7.2839, 112.7803, 5, 9),
  ('premier', 'RS Premier Surabaya', 'RS Premier', 'RS', 'Timur', 'Nginden, Surabaya Timur', -7.3045, 112.7652, 5, 10),
  ('ramelan', 'RSPAL dr. Ramelan Surabaya', 'RSPAL Ramelan', 'RS', 'Selatan', 'Wonokromo, Surabaya Selatan', -7.3095, 112.7380, 6, 8),
  ('jemursari', 'RSI Surabaya Jemursari', 'RSI Jemursari', 'RS', 'Selatan', 'Wonocolo, Surabaya Selatan', -7.3227, 112.7411, 5, 9),
  ('national', 'National Hospital Surabaya', 'National Hospital', 'RS', 'Barat', 'Wiyung, Surabaya Barat', -7.2995, 112.6761, 5, 9),
  ('bdh', 'RSUD Bhakti Dharma Husada (BDH)', 'RSUD BDH Benowo', 'RS', 'Barat', 'Benowo, Surabaya Barat', -7.2557, 112.6362, 5, 7),
  ('soewandhie', 'RSUD dr. Mohamad Soewandhie', 'RSUD Soewandhie', 'RS', 'Utara', 'Simokerto, Surabaya Utara', -7.2464, 112.7574, 5, 8),
  ('mitrakenjeran', 'RS Mitra Keluarga Kenjeran', 'RS Mitra Kenjeran', 'RS', 'Utara', 'Kenjeran, Surabaya Utara', -7.2485, 112.7844, 4, 8)
on conflict (id) do nothing;

insert into public.blood_stocks (blood_type, bags, color)
values
  ('O+', 22, '#5B6CE2'),
  ('A+', 16, '#4FC3F7'),
  ('B+', 13, '#8B93F2'),
  ('O-', 6, '#F43F5E'),
  ('AB+', 5, '#CBD5E1')
on conflict (blood_type) do nothing;

insert into public.donor_events (id, title, location, district, date_day, date_label, target_blood, registered_count, status)
values
  ('ev-1', 'Donor Darah Balai Kota', 'Taman Surya, Balai Kota', 'Genteng · Pusat', 18, '18 Desember 2026', 'O- & AB+', 42, 'Aktif'),
  ('ev-2', 'Aksi Donor Kampus Unesa & ITS', 'Graha Unesa Ketintang', 'Gayungan · Selatan', 22, '22 Desember 2026', 'O+ & A+', 31, 'Terjadwal'),
  ('ev-3', 'Donor Darah Royal Plaza', 'Atrium Utama Royal Plaza', 'Wonokromo · Selatan', 27, '27 Desember 2026', 'O- & B+', 25, 'Terjadwal')
on conflict (id) do nothing;

insert into public.patients (id, name, age, gender, nik_masked, blood_type, hospital_id, triage, priority_rank, stage, bed_code, complaint, diagnosis, vitals, doctor_name, needs_blood, discharge_eligible, prescription, care_pathway, admitted_at)
values
  ('RM-2601', 'Budi Santoso', 44, 'L', '3578••••••••0142', 'O-', 'soetomo', 'Merah', 1, 'IGD', null, 'Demam tinggi 4 hari, pendarahan gusi, lemah', 'DBD Grade III (Trombosit 34.000/µL)', '{"bp":"88/58","hr":118,"spo2":92,"temp":39.2}'::jsonb, 'dr. Hendra Wijaya, Sp.PD', true, false, '["Infus Ringer Laktat 500ml","Transfusi PRC O- 2 Kantong","Paracetamol IV 1g"]'::jsonb, '["Registrasi IGD","Triase Merah","Cek Darah Lengkap"]'::jsonb, '06:15 WIB'),
  ('RM-2602', 'Siti Rahmawati', 58, 'P', '3578••••••••0289', 'A+', 'soetomo', 'Kuning', 2, 'IGD', null, 'Sesak napas memberat sejak malam hari', 'Eksaserbasi Akut PPOK', '{"bp":"138/84","hr":102,"spo2":91,"temp":37.1}'::jsonb, 'dr. Hendra Wijaya, Sp.PD', false, false, '["Nebulisasi Combivent","Oksigen Nasal 3 Lpm","Metilprednisolon IV"]'::jsonb, '["Registrasi IGD","Triase Kuning","Terapi Oksigen"]'::jsonb, '06:32 WIB'),
  ('RM-2603', 'Dimas Pratama', 27, 'L', '3578••••••••0311', 'O+', 'soetomo', 'Hijau', 3, 'IGD', null, 'Luka robek ringan lengan kiri akibat jatuh', 'Vulnus Laceratum Antebrachii', '{"bp":"120/78","hr":82,"spo2":99,"temp":36.6}'::jsonb, 'dr. Nadia Kusuma', false, true, '["Amoxicillin 500mg (3x1)","Asam Mefenamat 500mg","Salep Antibiotik"]'::jsonb, '["Registrasi IGD","Triase Hijau","Hecting Luka"]'::jsonb, '06:48 WIB'),
  ('RM-2604', 'H. Slamet Widodo', 63, 'L', '3578••••••••0405', 'O-', 'soetomo', 'Merah', 1, 'ICU', 'ICU-01', 'Pasca operasi bypass & anemia pasca bedah', 'Post-Op CABG · Anemia Sedang (Hb 7.8)', '{"bp":"105/68","hr":96,"spo2":95,"temp":36.9}'::jsonb, 'dr. Arif Rahman, Sp.An-KIC', true, false, '["Transfusi PRC O- 2 Kantong","Heparin Infus","Monitor EKG Kontinu"]'::jsonb, '["Registrasi IGD","Kamar Operasi","Masuk ICU-01","Transfusi Darah"]'::jsonb, 'Kemarin 21:10'),
  ('RM-2605', 'Kartini Wulandari', 51, 'P', '3578••••••••0518', 'B+', 'soetomo', 'Kuning', 2, 'ICU', 'ICU-02', 'Observasi stabil pasca krisis hipertensi', 'Hipertensi Urgensi (Membaik & Stabil)', '{"bp":"128/80","hr":78,"spo2":98,"temp":36.5}'::jsonb, 'dr. Arif Rahman, Sp.An-KIC', false, true, '["Amlodipine 10mg (1x1)","Candesartan 8mg (1x1)","Kontrol Poli Jantung 7 Hari"]'::jsonb, '["Registrasi IGD","Masuk ICU-02","Stabilisasi Tanda Vital"]'::jsonb, 'Kemarin 14:20'),
  ('RM-2606', 'Rizky Mahendra', 34, 'L', '3578••••••••0620', 'A+', 'soetomo', 'Hijau', 3, 'Farmasi', null, 'Pemulihan gastritis akut', 'Dispepsia / Gastritis Akut (Stabil)', '{"bp":"118/76","hr":76,"spo2":99,"temp":36.4}'::jsonb, 'dr. Nadia Kusuma', false, true, '["Omeprazole 20mg (2x1)","Sucralfate Sirup 100ml","Domperidone 10mg"]'::jsonb, '["Registrasi IGD","Observasi 4 Jam","Antrean Farmasi"]'::jsonb, '05:10 WIB'),
  ('RM-2607', 'Rina Kusuma', 31, 'P', '3578••••••••0733', 'O-', 'ramelan', 'Merah', 1, 'ICU', 'ICU-01', 'Perdarahan pasca persalinan', 'Postpartum Hemorrhage (Butuh Transfusi O-)', '{"bp":"92/60","hr":114,"spo2":94,"temp":36.8}'::jsonb, 'dr. Letkol Bagus, Sp.OG', true, false, '["Transfusi PRC O- 3 Kantong","Oksitosin Drip","Asam Traneksamat IV"]'::jsonb, '["IGD Kebidanan","Tindakan Hemostasis","Masuk ICU-01"]'::jsonb, '04:40 WIB'),
  ('RM-2608', 'Eko Prasetyo', 49, 'L', '3578••••••••0844', 'B+', 'ramelan', 'Merah', 1, 'IGD', null, 'Nyeri dada menjalar ke lengan kiri', 'Suspek Sindrom Koroner Akut (NSTEMI)', '{"bp":"152/94","hr":108,"spo2":93,"temp":36.7}'::jsonb, 'dr. Letkol Bagus, Sp.JP', false, false, '["Aspilet 160mg Kunyah","Clopidogrel 300mg","ISDN Sublingual"]'::jsonb, '["Registrasi IGD","Triase Merah","EKG 12-Lead"]'::jsonb, '06:55 WIB'),
  ('RM-2609', 'Deni Kurniawan', 22, 'L', '3578••••••••0912', 'O+', 'rsua', 'Kuning', 2, 'IGD', null, 'Demam tinggi & mual muntah', 'Observasi Febris Hari ke-3 (Suspek DBD)', '{"bp":"110/72","hr":94,"spo2":98,"temp":38.7}'::jsonb, 'dr. Farah Nabila, Sp.PD', false, false, '["Infus Asering 500ml","Ondansetron IV 4mg","Paracetamol 500mg"]'::jsonb, '["Registrasi IGD","Triase Kuning","Cek NS1 & Trombosit"]'::jsonb, '06:20 WIB'),
  ('RM-2610', 'Lestari Handayani', 66, 'P', '3578••••••••1045', 'AB+', 'rsua', 'Kuning', 2, 'ICU', 'ICU-01', 'Pemulihan ketoasidosis diabetikum (stabil)', 'DM Tipe 2 Pasca KAD (Siap Pindah / Pulang)', '{"bp":"124/76","hr":80,"spo2":98,"temp":36.6}'::jsonb, 'dr. Farah Nabila, Sp.PD', false, true, '["Insulin Glargine 12 Unit","Metformin 500mg (2x1)","Diet Rendah Gula"]'::jsonb, '["Registrasi IGD","Masuk ICU-01","Regulasi Gula Darah"]'::jsonb, 'Kemarin 10:15'),
  ('RM-2611', 'Agus Setiyono', 53, 'L', '3578••••••••1188', 'O-', 'premier', 'Merah', 1, 'ICU', 'ICU-01', 'Kecelakaan lalu lintas Jl. MERR', 'Trauma Abdomen Tertutup (Butuh O-)', '{"bp":"94/62","hr":112,"spo2":94,"temp":36.8}'::jsonb, 'dr. Kevin Tan, Sp.B', true, false, '["Transfusi PRC O- 2 Kantong","Ceftriaxone IV 1g","Ketorolac IV"]'::jsonb, '["IGD Trauma","CT-Scan Abdomen","Masuk ICU-01"]'::jsonb, '05:30 WIB'),
  ('RM-2612', 'Nadia Putri', 29, 'P', '3578••••••••1209', 'A+', 'jemursari', 'Hijau', 3, 'Farmasi', null, 'Asma bronkial ringan (sudah membaik)', 'Asma Intermiten Terkontrol', '{"bp":"116/74","hr":78,"spo2":99,"temp":36.5}'::jsonb, 'dr. Rahmat Hidayat', false, true, '["Salbutamol Inhaler","Cetirizine 10mg (1x1)"]'::jsonb, '["Registrasi IGD","Nebulisasi","Antrean Farmasi"]'::jsonb, '05:45 WIB'),
  ('RM-2613', 'Hendra Gunawan', 41, 'L', '3578••••••••1322', 'B+', 'husada', 'Kuning', 2, 'IGD', null, 'Nyeri pinggang kanan hebat (kolik)', 'Suspek Nefrolitiasis (Batu Ginjal)', '{"bp":"132/82","hr":90,"spo2":98,"temp":36.8}'::jsonb, 'dr. Maya Sari, Sp.U', false, false, '["Ketorolac IV 30mg","Tamsulosin 0.4mg","USG Abdomen"]'::jsonb, '["Registrasi IGD","Triase Kuning","Analgesik IV"]'::jsonb, '06:40 WIB')
on conflict (id) do nothing;

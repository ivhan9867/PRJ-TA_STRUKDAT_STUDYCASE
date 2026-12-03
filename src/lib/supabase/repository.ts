import { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseClient } from "./client";
import {
  ActivityHistoryItem,
  BloodStockItem,
  DemoAccount,
  DonorEventItem,
  HospitalFacility,
  PMI_DONOR_EVENTS,
  UserRole,
} from "@/data/surabayaSeed";
import { BloodGroup, PatientRecord, PatientStage, TriageLevel } from "@/data/patientRecords";
import { LiveDispatchMission } from "@/components/dashboard/types";

interface DbPatientRow {
  id: string;
  name: string;
  age: number;
  gender: "L" | "P";
  nik_masked: string;
  blood_type: BloodGroup;
  hospital_id: string;
  triage: TriageLevel;
  priority_rank: 1 | 2 | 3;
  stage: PatientStage;
  bed_code: string | null;
  complaint: string;
  diagnosis: string;
  vitals: { bp: string; hr: number; spo2: number; temp: number };
  doctor_name: string;
  needs_blood: boolean;
  discharge_eligible: boolean;
  prescription: string[];
  care_pathway: string[];
  admitted_at: string;
  referred_to_hospital_id: string | null;
  referred_to_hospital_name: string | null;
  referral_route: string | null;
}

interface DbBloodRow {
  blood_type: BloodGroup;
  bags: number;
  color: string;
}

interface DbDonorRow {
  id: string;
  title: string;
  location: string;
  district: string;
  date_day: number;
  date_label: string;
  target_blood: string;
  registered_count: number;
  status: "Aktif" | "Terjadwal";
}

interface DbMissionRow {
  id: string;
  code: string;
  courier_name: string;
  kind: "blood" | "referral";
  from_id: string;
  to_id: string;
  from_name: string;
  to_name: string;
  cargo_label: string;
  node_path: string[];
  distance_km: number;
  weighted_cost: number;
  eta_minutes: number;
  status: "In Transit" | "Tiba di Tujuan";
  created_at: string;
}

interface DbLogRow {
  id: string;
  title: string;
  subtitle: string;
  category: "IGD" | "PMI" | "Farmasi" | "Rujukan";
  structure_used: "Stack" | "Priority Queue" | "Graph Dijkstra" | "Circular LL";
  created_at: string;
}

function mapPatientFromDb(row: DbPatientRow): PatientRecord {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    gender: row.gender,
    nikMasked: row.nik_masked,
    bloodType: row.blood_type,
    hospitalId: row.hospital_id,
    triage: row.triage,
    priorityRank: row.priority_rank,
    stage: row.stage,
    bedCode: row.bed_code ?? undefined,
    complaint: row.complaint,
    diagnosis: row.diagnosis,
    vitals: row.vitals,
    doctorName: row.doctor_name,
    needsBlood: row.needs_blood,
    dischargeEligible: row.discharge_eligible,
    prescription: Array.isArray(row.prescription) ? row.prescription : [],
    carePathway: Array.isArray(row.care_pathway) ? row.care_pathway : [],
    admittedAt: row.admitted_at,
    referredToHospitalId: row.referred_to_hospital_id ?? undefined,
    referredToHospitalName: row.referred_to_hospital_name ?? undefined,
    referralRoute: row.referral_route ?? undefined,
  };
}

function mapPatientToDb(p: PatientRecord): Omit<DbPatientRow, "created_by"> {
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    gender: p.gender,
    nik_masked: p.nikMasked,
    blood_type: p.bloodType,
    hospital_id: p.hospitalId,
    triage: p.triage,
    priority_rank: p.priorityRank,
    stage: p.stage,
    bed_code: p.bedCode ?? null,
    complaint: p.complaint,
    diagnosis: p.diagnosis,
    vitals: p.vitals,
    doctor_name: p.doctorName,
    needs_blood: p.needsBlood,
    discharge_eligible: p.dischargeEligible,
    prescription: p.prescription,
    care_pathway: p.carePathway,
    admitted_at: p.admittedAt,
    referred_to_hospital_id: p.referredToHospitalId ?? null,
    referred_to_hospital_name: p.referredToHospitalName ?? null,
    referral_route: p.referralRoute ?? null,
  };
}

const ROLE_LABEL_MAP: Record<UserRole, string> = {
  super_admin: "Super Admin · Command Center",
  operator_rs: "Operator Rumah Sakit",
  operator_pmi: "Operator UDD PMI",
  public: "Warga / Publik (Viewer)",
};

export async function fetchAuthenticatedProfile(): Promise<DemoAccount | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data: userData } = await client.auth.getUser();
  if (!userData.user) return null;

  const { data: profile } = await client
    .from("profiles")
    .select("id, name, email, role, facility")
    .eq("id", userData.user.id)
    .single();

  if (!profile) {
    const role = (userData.user.user_metadata?.role as UserRole) ?? "public";
    return {
      id: userData.user.id,
      name: (userData.user.user_metadata?.name as string) ?? userData.user.email ?? "Pengguna",
      email: userData.user.email ?? "",
      role,
      roleLabel: ROLE_LABEL_MAP[role] ?? ROLE_LABEL_MAP.public,
      facility: (userData.user.user_metadata?.facility as string) ?? "Kota Surabaya",
      description: "Akun Multi-User Supabase PostgreSQL",
    };
  }

  const role = (profile.role as UserRole) ?? "public";
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    role,
    roleLabel: ROLE_LABEL_MAP[role] ?? ROLE_LABEL_MAP.public,
    facility: profile.facility,
    description: "Terautentikasi via Supabase Auth",
  };
}

export async function signOutSupabase(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export interface WorldSnapshot {
  patients: PatientRecord[];
  bloodStocks: BloodStockItem[];
  donorEvents: DonorEventItem[];
  missions: LiveDispatchMission[];
  activities: ActivityHistoryItem[];
  facilityBloodBags: Record<string, number>;
}

export async function fetchWorldSnapshot(): Promise<WorldSnapshot | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const [patientsRes, stocksRes, eventsRes, missionsRes, logsRes, facRes] = await Promise.all([
    client.from("patients").select("*").order("updated_at", { ascending: false }).limit(60),
    client.from("blood_stocks").select("*"),
    client.from("donor_events").select("*").order("date_day", { ascending: true }),
    client.from("dispatch_missions").select("*").order("created_at", { ascending: false }).limit(4),
    client.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(8),
    client.from("facilities").select("id, blood_stock_bags"),
  ]);

  if (patientsRes.error || stocksRes.error) return null;

  const patients = ((patientsRes.data ?? []) as DbPatientRow[]).map(mapPatientFromDb);

  const rawStocks = (stocksRes.data ?? []) as DbBloodRow[];
  const totalBags = Math.max(
    1,
    rawStocks.reduce((acc, s) => acc + s.bags, 0)
  );
  const bloodStocks: BloodStockItem[] = rawStocks.map((s) => ({
    type: s.blood_type,
    bags: s.bags,
    percentage: Math.round((s.bags / totalBags) * 100),
    color: s.color,
    critical: s.bags < 10,
  }));

  const donorEvents: DonorEventItem[] = ((eventsRes.data ?? []) as DbDonorRow[]).map((e, idx) => {
    const fallback = PMI_DONOR_EVENTS.find((p) => p.id === e.id) ?? PMI_DONOR_EVENTS[idx % PMI_DONOR_EVENTS.length];
    return {
      id: e.id,
      title: e.title,
      location: e.location,
      district: e.district,
      lat: fallback?.lat ?? -7.2595,
      lng: fallback?.lng ?? 112.7475,
      dateDay: e.date_day,
      dateLabel: e.date_label,
      targetBlood: e.target_blood,
      registeredCount: e.registered_count,
      status: e.status,
    };
  });

  const missions: LiveDispatchMission[] = ((missionsRes.data ?? []) as DbMissionRow[]).map((m) => {
    const vehicleType = m.kind === "blood" ? "pmi" : "ambulance";
    const realSpeedKmh = m.kind === "blood" ? 50 : 56;
    const nodePath = Array.isArray(m.node_path) ? m.node_path : [];
    return {
      id: m.id,
      code: m.code,
      courierName: m.courier_name,
      kind: m.kind,
      vehicleType,
      fromId: m.from_id,
      toId: m.to_id,
      fromName: m.from_name,
      toName: m.to_name,
      cargoLabel: m.cargo_label,
      nodePath,
      routeCacheKey: nodePath.join("->"),
      distanceKm: m.distance_km,
      weightedCost: m.weighted_cost,
      realSpeedKmh,
      etaMinutes: m.eta_minutes,
      startedAt: Date.now() - 2500,
      durationMs: Math.max(15000, Math.round((m.distance_km / realSpeedKmh) * 3600 * 1000)),
      status: m.status,
    };
  });

  const activities: ActivityHistoryItem[] = ((logsRes.data ?? []) as DbLogRow[]).map((l) => ({
    id: l.id,
    title: l.title,
    subtitle: l.subtitle,
    timestamp: new Date(l.created_at).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    category: l.category,
    structureUsed: l.structure_used,
  }));

  const facilityBloodBags: Record<string, number> = {};
  (facRes.data ?? []).forEach((f: { id: string; blood_stock_bags: number }) => {
    facilityBloodBags[f.id] = f.blood_stock_bags;
  });

  return {
    patients,
    bloodStocks,
    donorEvents,
    missions,
    activities,
    facilityBloodBags,
  };
}

async function hasAuthenticatedSession(): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

export async function persistPatientUpsert(patient: PatientRecord): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !(await hasAuthenticatedSession())) return;
  await client.from("patients").upsert({
    ...mapPatientToDb(patient),
    updated_at: new Date().toISOString(),
  });
}

export async function persistBloodStockUpdate(bloodType: BloodGroup, bags: number): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !(await hasAuthenticatedSession())) return;
  await client
    .from("blood_stocks")
    .update({ bags, updated_at: new Date().toISOString() })
    .eq("blood_type", bloodType);
}

export async function persistFacilityBloodBags(
  facilityId: string,
  bloodStockBags: number
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !(await hasAuthenticatedSession())) return;
  await client
    .from("facilities")
    .update({ blood_stock_bags: bloodStockBags, updated_at: new Date().toISOString() })
    .eq("id", facilityId);
}

export async function persistDonorEventCount(
  eventId: string,
  registeredCount: number
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !(await hasAuthenticatedSession())) return;
  await client
    .from("donor_events")
    .update({ registered_count: registeredCount, updated_at: new Date().toISOString() })
    .eq("id", eventId);
}

export async function persistDispatchMission(mission: LiveDispatchMission): Promise<void> {
  if (mission.kind === "citizen") return; // Citizen NPC trips are ephemeral live map agents
  const client = getSupabaseClient();
  if (!client || !(await hasAuthenticatedSession())) return;
  await client.from("dispatch_missions").upsert({
    id: mission.id,
    code: mission.code,
    courier_name: mission.courierName,
    kind: mission.kind,
    from_id: mission.fromId,
    to_id: mission.toId,
    from_name: mission.fromName,
    to_name: mission.toName,
    cargo_label: mission.cargoLabel,
    node_path: mission.nodePath,
    distance_km: mission.distanceKm,
    weighted_cost: mission.weightedCost,
    eta_minutes: mission.etaMinutes,
    status: mission.status,
  });
}

export async function persistActivityLog(
  log: ActivityHistoryItem,
  actorEmail?: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !(await hasAuthenticatedSession())) return;
  await client.from("activity_logs").insert({
    id: log.id,
    title: log.title,
    subtitle: log.subtitle,
    category: log.category,
    structure_used: log.structureUsed,
    actor_email: actorEmail ?? null,
  });
}

export function subscribeToWorldRealtime(onChange: () => void): (() => void) | null {
  const client = getSupabaseClient();
  if (!client) return null;

  const channel: RealtimeChannel = client
    .channel("suramed-world-sync")
    .on("postgres_changes", { event: "*", schema: "public", table: "patients" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "blood_stocks" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "donor_events" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "dispatch_missions" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "activity_logs" }, onChange)
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}

export function mergeFacilityBloodBags(
  base: HospitalFacility[],
  bagsMap: Record<string, number>
): HospitalFacility[] {
  return base.map((fac) =>
    bagsMap[fac.id] !== undefined ? { ...fac, bloodStockBags: bagsMap[fac.id] } : fac
  );
}

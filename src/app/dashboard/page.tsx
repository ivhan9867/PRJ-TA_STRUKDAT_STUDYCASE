"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Droplets,
  HeartPulse,
  LayoutGrid,
  LogOut,
  Map as MapIcon,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";
import {
  aggregateRegionRecursive,
  CustomCircularLinkedList,
  CustomDoublyLinkedList,
  CustomPriorityQueue,
  CustomStack,
  CustomWeightedGraph,
} from "@/core/structures";
import {
  ActivityHistoryItem,
  BloodStockItem,
  DEMO_ACCOUNTS,
  DemoAccount,
  DonorEventItem,
  HospitalFacility,
  INITIAL_ACTIVITY_LOG,
  PMI_BLOOD_STOCK,
  PMI_DONOR_EVENTS,
  SURABAYA_FACILITIES,
  SURABAYA_REGION_TREE,
} from "@/data/surabayaSeed";
import {
  createRandomSurabayaNpcPatient,
  DEMO_SEED_PATIENTS,
  INITIAL_PATIENTS,
  PatientRecord,
} from "@/data/patientRecords";
import {
  haversineKm,
  SURABAYA_NEIGHBORHOODS,
  SURABAYA_ROAD_SEGMENTS,
} from "@/data/surabayaRoadGeometry";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  isFirebaseConfigured,
  resolveFirebaseUserRole,
  signOutFirebase,
  waitForFirebaseAuthUser,
} from "@/lib/firebase/client";
import {
  fetchAuthenticatedProfile,
  fetchWorldSnapshot,
  mergeFacilityBloodBags,
  persistActivityLog,
  persistBloodStockUpdate,
  persistDispatchMission,
  persistDonorEventCount,
  persistFacilityBloodBags,
  persistPatientUpsert,
  signOutSupabase,
  subscribeToWorldRealtime,
} from "@/lib/supabase/repository";
import { OverviewPanel } from "@/components/dashboard/OverviewPanel";
import { NewDonorEventPayload, RightSidebar } from "@/components/dashboard/RightSidebar";
import {
  MedicalLetterModal,
  MedicalLetterType,
} from "@/components/dashboard/MedicalLetterModal";
import type {
  NewHospitalPayload,
  NewPatientPayload,
} from "@/components/dashboard/HospitalOperationsPanel";
import {
  ActiveTrafficIncident,
  computeRealTravelDurationMs,
  computeSimTravelDurationMs,
  DashboardTab,
  LiveDispatchMission,
  SimSpeedMultiplier,
  SimulationEventItem,
  UndoEntry,
  VEHICLE_REAL_SPEED_KMH,
} from "@/components/dashboard/types";

const loadSandbox3DMap = () => import("@/components/dashboard/Sandbox3DMap");
const loadHospitalOperationsPanel = () =>
  import("@/components/dashboard/HospitalOperationsPanel");

const Sandbox3DMap = dynamic(
  () => loadSandbox3DMap().then((m) => m.Sandbox3DMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[460px] bg-[#0F1B33] flex flex-col items-center justify-center gap-3 text-sm font-bold text-slate-200">
        <span className="w-9 h-9 rounded-full border-2 border-[#38BDF8] border-t-transparent animate-spin" />
        <span>Memuat Peta 3D Kota Surabaya (13 RS + PMI)...</span>
      </div>
    ),
  }
);

const HospitalOperationsPanel = dynamic(
  () => loadHospitalOperationsPanel().then((m) => m.HospitalOperationsPanel)
);

const RegistrationPanel = dynamic(
  () => import("@/components/dashboard/RegistrationPanel").then((m) => m.RegistrationPanel)
);

const PmiPanel = dynamic(
  () => import("@/components/dashboard/PmiPanel").then((m) => m.PmiPanel)
);

const DsInspectorPanel = dynamic(
  () => import("@/components/dashboard/DsInspectorPanel").then((m) => m.DsInspectorPanel)
);

function buildRandomCitizenNpcMission(
  facilitiesList: HospitalFacility[],
  options?: { initialProgress?: number; forceEmergency?: boolean }
): LiveDispatchMission | null {
  const hospitals = facilitiesList.filter((f) => f.type === "RS");
  if (hospitals.length === 0) return null;

  const nb = SURABAYA_NEIGHBORHOODS[Math.floor(Math.random() * SURABAYA_NEIGHBORHOODS.length)];
  const candidateId =
    nb.nearestFacilityIds[Math.floor(Math.random() * nb.nearestFacilityIds.length)];
  const targetRs =
    hospitals.find((h) => h.id === candidateId) ??
    hospitals[Math.floor(Math.random() * hospitals.length)];

  const { patient, vehicle } = createRandomSurabayaNpcPatient(
    targetRs.id,
    nb.name,
    options?.forceEmergency
  );

  const originCoord: [number, number] = [
    nb.lng + (Math.random() - 0.5) * 0.008,
    nb.lat + (Math.random() - 0.5) * 0.006,
  ];
  const destCoord: [number, number] = [targetRs.lng, targetRs.lat];

  const estRoadKm = Math.max(
    0.8,
    Number((haversineKm(originCoord, destCoord) * 1.32).toFixed(2))
  );
  const realSpeedKmh = VEHICLE_REAL_SPEED_KMH[vehicle];
  const realDurationMs = computeRealTravelDurationMs(estRoadKm, realSpeedKmh);
  const realEtaMin = Math.max(2, Math.round((estRoadKm / realSpeedKmh) * 60));

  const codePrefix = vehicle === "motor" ? "MTR" : vehicle === "car" ? "MBL" : "AMB";
  const id = `npc-${Date.now()}-${Math.floor(Math.random() * 9999)}`;

  return {
    id,
    code: `${codePrefix}-${Math.floor(100 + Math.random() * 899)}`,
    courierName: patient.name,
    kind: "citizen",
    vehicleType: vehicle,
    fromId: nb.id,
    toId: targetRs.id,
    fromName: nb.name,
    toName: targetRs.shortName,
    cargoLabel: `${patient.triage} · ${patient.diagnosis.split("(")[0].trim()}`,
    nodePath: [],
    originCoord,
    destCoord,
    routeCacheKey: `pt:${nb.id}:${targetRs.id}:${Math.floor(originCoord[0] * 1000)}:${Math.floor(originCoord[1] * 1000)}`,
    distanceKm: estRoadKm,
    weightedCost: estRoadKm,
    realSpeedKmh,
    etaMinutes: realEtaMin,
    initialProgress: options?.initialProgress ?? 0,
    startedAt: Date.now(),
    durationMs: realDurationMs,
    status: "In Transit",
    pendingPatient: patient,
  };
}

const SURABAYA_ACCIDENT_HOTSPOTS: Array<{
  id: string;
  roadName: string;
  district: string;
  coord: [number, number];
  pairLabel: string;
}> = [
  {
    id: "acc-darmo",
    roadName: "Jl. Raya Darmo",
    district: "Tegalsari, Surabaya Pusat",
    coord: [112.7405, -7.2855],
    pairLabel: "Tabrakan Motor & Mobil",
  },
  {
    id: "acc-kertajaya",
    roadName: "Jl. Raya Kertajaya",
    district: "Gubeng, Surabaya Timur",
    coord: [112.7605, -7.2785],
    pairLabel: "Kecelakaan Beruntun 2 Motor",
  },
  {
    id: "acc-ayani",
    roadName: "Jl. Ahmad Yani",
    district: "Wonocolo, Surabaya Selatan",
    coord: [112.7358, -7.3168],
    pairLabel: "Tabrakan Mobil & Motor",
  },
  {
    id: "acc-sungkono",
    roadName: "Jl. Mayjen Sungkono",
    district: "Dukuh Pakis, Surabaya Barat",
    coord: [112.7075, -7.2896],
    pairLabel: "Kecelakaan Tunggal Motor",
  },
  {
    id: "acc-kenjeran",
    roadName: "Jl. Raya Kenjeran",
    district: "Tambaksari, Surabaya Utara",
    coord: [112.7692, -7.2492],
    pairLabel: "Tabrakan Motor di Simpang",
  },
  {
    id: "acc-merr",
    roadName: "Jl. Dr. Ir. H. Soekarno (MERR)",
    district: "Mulyorejo, Surabaya Timur",
    coord: [112.7812, -7.2795],
    pairLabel: "Tabrakan Mobil & Pengendara",
  },
];

const DONOR_CITIZEN_NAMES = [
  "Raka Pratama",
  "Nadia Putri",
  "Bagas Wijaya",
  "Intan Permata",
  "Dimas Saputra",
  "Salsabila Azzahra",
  "Fajar Nugroho",
  "Larasati Dewi",
  "Hendra Kusuma",
  "Aulia Rahma",
];

function buildDonorCitizenMission(
  activeEvent: DonorEventItem,
  stocks: BloodStockItem[],
  initialProgress = 0
): LiveDispatchMission {
  const nb = SURABAYA_NEIGHBORHOODS[Math.floor(Math.random() * SURABAYA_NEIGHBORHOODS.length)];
  const vehicle = Math.random() < 0.65 ? "motor" : "car";
  const donorName = DONOR_CITIZEN_NAMES[Math.floor(Math.random() * DONOR_CITIZEN_NAMES.length)];

  const sorted = [...stocks].sort((a, b) => a.bags - b.bags);
  const chosenBlood =
    Math.random() < 0.65
      ? sorted[0]?.type ?? "O+"
      : stocks[Math.floor(Math.random() * stocks.length)]?.type ?? "A+";
  const bags = Math.random() < 0.35 ? 2 : 1;

  const originCoord: [number, number] = [
    nb.lng + (Math.random() - 0.5) * 0.008,
    nb.lat + (Math.random() - 0.5) * 0.006,
  ];
  const destCoord: [number, number] = [activeEvent.lng, activeEvent.lat];
  const estRoadKm = Math.max(
    0.7,
    Number((haversineKm(originCoord, destCoord) * 1.28).toFixed(2))
  );
  const realSpeedKmh = VEHICLE_REAL_SPEED_KMH[vehicle];
  const realDurationMs = computeRealTravelDurationMs(estRoadKm, realSpeedKmh);
  const realEtaMin = Math.max(2, Math.round((estRoadKm / realSpeedKmh) * 60));

  return {
    id: `dnr-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    code: `DNR-${Math.floor(100 + Math.random() * 899)}`,
    courierName: `Pendonor ${donorName}`,
    kind: "donor_to_event",
    vehicleType: vehicle,
    fromId: nb.id,
    toId: "pmi",
    fromName: nb.name,
    toName: activeEvent.location.split(",")[0],
    cargoLabel: `Donor Darah Gol. ${chosenBlood}`,
    nodePath: [],
    originCoord,
    destCoord,
    routeCacheKey: `dnr:${nb.id}:${activeEvent.id}:${Math.floor(originCoord[0] * 1000)}`,
    distanceKm: estRoadKm,
    weightedCost: estRoadKm,
    realSpeedKmh,
    etaMinutes: realEtaMin,
    initialProgress,
    startedAt: Date.now(),
    durationMs: realDurationMs,
    status: "In Transit",
    bloodType: chosenBlood,
    bloodBags: bags,
  };
}

function createInitialEnRouteNpcWave(
  facilitiesList: HospitalFacility[],
  initialEvent?: DonorEventItem,
  stocks: BloodStockItem[] = PMI_BLOOD_STOCK
): LiveDispatchMission[] {
  const wave: LiveDispatchMission[] = [];
  const staggeredProgress = [0.64, 0.48, 0.32, 0.16];
  for (let i = 0; i < staggeredProgress.length; i++) {
    const m = buildRandomCitizenNpcMission(facilitiesList, {
      initialProgress: staggeredProgress[i],
      forceEmergency: i === 0,
    });
    if (m) wave.push(m);
  }
  if (initialEvent) {
    wave.push(buildDonorCitizenMission(initialEvent, stocks, 0.28));
  }
  return wave;
}

const SURABAYA_FACILITY_ID_SET = new Set(SURABAYA_FACILITIES.map((f) => f.id));
const CUSTOM_FACILITIES_STORAGE_KEY = "suramed_custom_facilities_v1";
const CUSTOM_DONOR_EVENTS_STORAGE_KEY = "suramed_donor_events_v1";

interface PersistedFacilityState {
  overrides: Record<
    string,
    { icuTotal?: number; igdCapacity?: number; facilitiesList?: string[] }
  >;
  customHospitals: HospitalFacility[];
}

function saveCustomFacilitiesState(list: HospitalFacility[]) {
  if (typeof window === "undefined") return;
  try {
    const overrides: PersistedFacilityState["overrides"] = {};
    const customHospitals: HospitalFacility[] = [];
    list.forEach((f) => {
      if (!SURABAYA_FACILITY_ID_SET.has(f.id)) {
        customHospitals.push(f);
      } else {
        const seed = SURABAYA_FACILITIES.find((s) => s.id === f.id);
        if (
          seed &&
          (f.icuTotal !== seed.icuTotal ||
            f.igdCapacity !== seed.igdCapacity ||
            f.facilitiesList !== undefined)
        ) {
          overrides[f.id] = {
            icuTotal: f.icuTotal,
            igdCapacity: f.igdCapacity,
            facilitiesList: f.facilitiesList,
          };
        }
      }
    });
    const payload: PersistedFacilityState = { overrides, customHospitals };
    localStorage.setItem(CUSTOM_FACILITIES_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

interface ToastBanner {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

function getRoleGreeting(user: DemoAccount): string {
  const cleanName = user.name.replace(/^(dr\.|Ns\.)\s+/i, "").trim();
  switch (user.role) {
    case "super_admin":
      return cleanName.toLowerCase().includes("admin")
        ? `Selamat datang, ${cleanName}`
        : `Selamat datang, Admin ${cleanName}`;
    case "operator_rs":
      return `Halo Nakes ${cleanName}`;
    case "operator_pmi":
      return `Halo Petugas PMI ${cleanName}`;
    default:
      return `Halo ${cleanName}`;
  }
}

function DashboardContent() {
  const router = useRouter();

  const [authReady, setAuthReady] = useState(false);
  const [activeUser, setActiveUser] = useState<DemoAccount>(DEMO_ACCOUNTS[3]);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [simRunning, setSimRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState<SimSpeedMultiplier>(1);
  const [simClockMinutes, setSimClockMinutes] = useState<number>(0); // Starts at 00:00 (Dini Hari) and ticks +1 min automatically!

  const [baseFacilities, setBaseFacilities] = useState<HospitalFacility[]>(SURABAYA_FACILITIES);
  const [patients, setPatients] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [selectedRsId, setSelectedRsId] = useState<string>("soetomo");
  const [bloodStocks, setBloodStocks] = useState<BloodStockItem[]>(PMI_BLOOD_STOCK);
  const [donorEvents, setDonorEvents] = useState<DonorEventItem[]>(PMI_DONOR_EVENTS);
  const [selectedEventDay, setSelectedEventDay] = useState<number>(18);
  const [activities, setActivities] = useState<ActivityHistoryItem[]>(INITIAL_ACTIVITY_LOG);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [jammedEdgeIds, setJammedEdgeIds] = useState<string[]>(["soetomo-premier"]);
  const [missions, setMissions] = useState<LiveDispatchMission[]>([]);
  const [activeIncident, setActiveIncident] = useState<ActiveTrafficIncident | null>(null);
  const donorArrivalsBatchRef = useRef(0);
  const activeIncidentRef = useRef<ActiveTrafficIncident | null>(null);
  activeIncidentRef.current = activeIncident;
  const [simEvents, setSimEvents] = useState<SimulationEventItem[]>([
    {
      id: "ev-init-1",
      kind: "citizen",
      vehicleType: "ambulance",
      title: "Layanan Live Mapping RS Surabaya Aktif",
      detail: "Pemantauan 13 RS rujukan, ambulans, dan Mobil Unit Donor PMI Surabaya sedang berlangsung",
      timestamp: "Live",
      targetFacilityId: "soetomo",
    },
  ]);
  const [lastRouteText, setLastRouteText] = useState<string>(
    "PMI Embong Ploso → RS Dr. Soetomo (2.3 km · 14 Node Surabaya)"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [activeLetter, setActiveLetter] = useState<{
    patient: PatientRecord;
    type: MedicalLetterType;
  } | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback(
    (text: string, actionLabel?: string, onAction?: () => void) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), text, actionLabel, onAction });
      toastTimerRef.current = setTimeout(() => setToast(null), 3200);
    },
    []
  );

  // Continuous 24-Hour Surabaya Clock starting at 00:00 (+1 minute per tick, scaled by 1x/2x/3x!)
  useEffect(() => {
    if (!simRunning) return;
    const tickIntervalMs = Math.max(280, Math.round(1000 / Math.max(1, simSpeed)));
    const clockTimer = setInterval(() => {
      setSimClockMinutes((prev) => (prev + 1) % 1440);
    }, tickIntervalMs);
    return () => clearInterval(clockTimer);
  }, [simRunning, simSpeed]);

  // Spawn initial en-route Surabaya NPC wave + 1 visible Donor NPC on client mount,
  // and hydrate any saved Super Admin custom facilities / PMI donor events
  useEffect(() => {
    let hydratedFacilities = SURABAYA_FACILITIES;
    let hydratedEvents = PMI_DONOR_EVENTS;

    if (typeof window !== "undefined") {
      try {
        const rawFac = localStorage.getItem(CUSTOM_FACILITIES_STORAGE_KEY);
        if (rawFac) {
          const parsed = JSON.parse(rawFac) as PersistedFacilityState;
          const overrides = parsed.overrides ?? {};
          const customs = Array.isArray(parsed.customHospitals) ? parsed.customHospitals : [];
          hydratedFacilities = [
            ...SURABAYA_FACILITIES.map((f) => {
              const ov = overrides[f.id];
              return ov
                ? {
                    ...f,
                    icuTotal: ov.icuTotal ?? f.icuTotal,
                    icuFree: ov.icuTotal ?? f.icuFree,
                    igdCapacity: ov.igdCapacity ?? f.igdCapacity,
                    facilitiesList: ov.facilitiesList ?? f.facilitiesList,
                  }
                : f;
            }),
            ...customs.filter((c) => c && c.id && !SURABAYA_FACILITY_ID_SET.has(c.id)),
          ];
          setBaseFacilities(hydratedFacilities);
        }
      } catch {
        // ignore malformed storage
      }

      try {
        const rawEv = localStorage.getItem(CUSTOM_DONOR_EVENTS_STORAGE_KEY);
        if (rawEv) {
          const parsedEv = JSON.parse(rawEv) as DonorEventItem[];
          if (Array.isArray(parsedEv) && parsedEv.length > 0) {
            hydratedEvents = parsedEv;
            setDonorEvents(parsedEv);
          }
        }
      } catch {
        // ignore malformed storage
      }
    }

    setMissions(
      createInitialEnRouteNpcWave(hydratedFacilities, hydratedEvents[0], PMI_BLOOD_STOCK)
    );
  }, []);

  useEffect(() => {
    let active = true;

    // Strip any attempted ?role=... URL query parameter immediately (zero demo shortcuts allowed)
    if (typeof window !== "undefined" && window.location.search.includes("role=")) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("role");
      window.history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    }

    const loadSession = async () => {
      // 1. Verify active Firebase Authentication session (Google / Email+Password)
      if (isFirebaseConfigured) {
        const fbUser = await waitForFirebaseAuthUser();
        if (active && fbUser) {
          const userEmail = fbUser.email ?? "";
          const resolvedRole = resolveFirebaseUserRole(userEmail, "public");
          const matchedTemplate =
            DEMO_ACCOUNTS.find((a) => a.role === resolvedRole) ?? DEMO_ACCOUNTS[3];
          const verifiedProfile: DemoAccount = {
            ...matchedTemplate,
            id: fbUser.uid,
            name: fbUser.displayName || userEmail.split("@")[0] || "Pengguna",
            email: userEmail,
            role: resolvedRole,
          };
          if (typeof window !== "undefined") {
            localStorage.setItem("suramed_user", JSON.stringify(verifiedProfile));
          }
          setActiveUser(verifiedProfile);
          setAuthReady(true);
          return;
        }
      }

      // 2. Verify active Supabase Authentication session
      if (isSupabaseConfigured) {
        const authProfile = await fetchAuthenticatedProfile();
        if (active && authProfile) {
          setActiveUser(authProfile);
          setAuthReady(true);
          return;
        }
      }

      // 3. Allow official staff session (Super Admin, Nakes, PMI) ONLY when verified via /login in this tab
      if (typeof window !== "undefined") {
        const hasStaffSession = sessionStorage.getItem("suramed_admin_session") === "verified";
        const saved = localStorage.getItem("suramed_user");
        if (hasStaffSession && saved) {
          try {
            const parsed = JSON.parse(saved) as DemoAccount;
            const isValidStaff =
              (parsed.id === "usr-superadmin-temp" && parsed.role === "super_admin") ||
              (parsed.id === "usr-nakes-suramed" && parsed.role === "operator_rs") ||
              (parsed.id === "usr-pmi-suramed" && parsed.role === "operator_pmi");
            if (active && isValidStaff) {
              setActiveUser(parsed);
              setAuthReady(true);
              return;
            }
          } catch {
            // ignore malformed localStorage
          }
        }
        localStorage.removeItem("suramed_user");
        sessionStorage.removeItem("suramed_admin_session");
      }

      // Strict Auth Guard: unauthenticated visitors MUST sign in through /login
      if (active) {
        router.replace("/login");
      }
    };

    void loadSession();
    return () => {
      active = false;
    };
  }, [router]);

  // Connect Supabase PostgreSQL Realtime
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let mounted = true;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const syncFromSupabase = async () => {
      const snapshot = await fetchWorldSnapshot();
      if (!mounted || !snapshot) return;
      if (snapshot.bloodStocks.length > 0) setBloodStocks(snapshot.bloodStocks);
      if (snapshot.donorEvents.length > 0) {
        const sbyEvents = snapshot.donorEvents.filter((e) =>
          e.district.toLowerCase().includes("surabaya")
        );
        if (sbyEvents.length > 0) setDonorEvents(sbyEvents);
      }
      if (Object.keys(snapshot.facilityBloodBags).length > 0) {
        const filteredBags: Record<string, number> = {};
        Object.entries(snapshot.facilityBloodBags).forEach(([k, v]) => {
          if (SURABAYA_FACILITY_ID_SET.has(k)) filteredBags[k] = v;
        });
        if (Object.keys(filteredBags).length > 0) {
          setBaseFacilities((prev) => mergeFacilityBloodBags(prev, filteredBags));
        }
      }
    };

    void syncFromSupabase();

    const unsubscribe = subscribeToWorldRealtime(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void syncFromSupabase();
      }, 300);
    });

    return () => {
      mounted = false;
      if (debounceTimer) clearTimeout(debounceTimer);
      unsubscribe?.();
    };
  }, []);

  const facilities = useMemo<HospitalFacility[]>(() => {
    const grouped = new Map<
      string,
      { igd: number; icu: number; pharm: number; hasCritical: boolean }
    >();
    for (let i = 0; i < patients.length; i++) {
      const p = patients[i];
      let g = grouped.get(p.hospitalId);
      if (!g) {
        g = { igd: 0, icu: 0, pharm: 0, hasCritical: false };
        grouped.set(p.hospitalId, g);
      }
      if (p.stage === "IGD") g.igd += 1;
      else if (p.stage === "ICU") g.icu += 1;
      else if (p.stage === "Farmasi") g.pharm += 1;

      if ((p.stage === "IGD" || p.stage === "ICU") && (p.needsBlood || p.triage === "Merah")) {
        g.hasCritical = true;
      }
    }

    return baseFacilities.map((fac) => {
      if (fac.type === "PMI") {
        const totalBags = bloodStocks.reduce((acc, b) => acc + b.bags, 0);
        return { ...fac, bloodStockBags: totalBags };
      }
      const stats = grouped.get(fac.id);
      const igdCount = stats?.igd ?? 0;
      const icuOccupied = stats?.icu ?? 0;
      const pharmCount = stats?.pharm ?? 0;
      const icuFree = Math.max(0, fac.icuTotal - icuOccupied);
      const hasCritical = stats?.hasCritical ?? false;
      const status: HospitalFacility["status"] =
        icuFree === 0 || fac.bloodStockBags <= 3 || hasCritical
          ? "kritis"
          : icuFree <= 2 || igdCount >= 2
            ? "padat"
            : "normal";

      return {
        ...fac,
        icuFree,
        igdQueueCount: igdCount,
        pharmacyQueueCount: pharmCount,
        status,
      };
    });
  }, [baseFacilities, patients, bloodStocks]);

  const { cityGraph, totalGraphEdges } = useMemo(() => {
    const g = new CustomWeightedGraph();
    let edgeCounter = 0;
    SURABAYA_ROAD_SEGMENTS.forEach((seg) => {
      const traffic = jammedEdgeIds.includes(seg.id) ? 2.6 : 1.0;
      g.addEdge(seg.from, seg.to, seg.distanceKm, traffic);
      edgeCounter += 1;
    });

    // Auto-connect any Super Admin custom added hospitals to their 2 nearest Surabaya nodes!
    const customHospitals = baseFacilities.filter(
      (f) => f.type === "RS" && !SURABAYA_FACILITY_ID_SET.has(f.id)
    );
    customHospitals.forEach((customRs) => {
      const nearest = SURABAYA_FACILITIES.map((seed) => ({
        id: seed.id,
        distKm: Math.max(
          0.6,
          Number((haversineKm([customRs.lng, customRs.lat], [seed.lng, seed.lat]) * 1.28).toFixed(2))
        ),
      }))
        .sort((a, b) => a.distKm - b.distKm)
        .slice(0, 2);

      nearest.forEach((nb) => {
        g.addEdge(customRs.id, nb.id, nb.distKm, 1.0);
        edgeCounter += 1;
      });
    });

    return { cityGraph: g, totalGraphEdges: edgeCounter };
  }, [jammedEdgeIds, baseFacilities]);

  const treeStats = useMemo(() => {
    const lookup: Record<string, { freeBeds: number; totalBeds: number; igdWaiting: number }> = {};
    const extraRs: HospitalFacility[] = [];
    facilities.forEach((f) => {
      if (f.type === "RS") {
        lookup[f.id] = {
          freeBeds: f.icuFree,
          totalBeds: f.icuTotal,
          igdWaiting: f.igdQueueCount,
        };
        if (!SURABAYA_FACILITY_ID_SET.has(f.id)) {
          extraRs.push(f);
        }
      }
    });
    const base = aggregateRegionRecursive(SURABAYA_REGION_TREE, lookup);
    if (extraRs.length === 0) return base;
    return {
      ...base,
      freeBeds: base.freeBeds + extraRs.reduce((acc, f) => acc + f.icuFree, 0),
      totalBeds: base.totalBeds + extraRs.reduce((acc, f) => acc + f.icuTotal, 0),
      igdWaiting: base.igdWaiting + extraRs.reduce((acc, f) => acc + f.igdQueueCount, 0),
    };
  }, [facilities]);

  const totalPmiBags = useMemo(
    () => bloodStocks.reduce((acc, item) => acc + item.bags, 0),
    [bloodStocks]
  );

  const hospitalsOnly = useMemo(
    () =>
      facilities.filter(
        (f) =>
          f.type === "RS" &&
          (searchTerm.trim() === "" ||
            f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            f.shortName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            f.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
            f.region.toLowerCase().includes(searchTerm.toLowerCase()))
      ),
    [facilities, searchTerm]
  );

  const selectedHospital = useMemo(
    () => facilities.find((f) => f.id === selectedRsId && f.type === "RS") ?? facilities[1],
    [facilities, selectedRsId]
  );

  const selectedEvent = useMemo(
    () => donorEvents.find((ev) => ev.dateDay === selectedEventDay) ?? donorEvents[0],
    [donorEvents, selectedEventDay]
  );

  const activeIgdIcuCount = useMemo(
    () => patients.filter((p) => p.stage === "IGD" || p.stage === "ICU").length,
    [patients]
  );

  const activePharmacyCount = useMemo(
    () => patients.filter((p) => p.stage === "Farmasi").length,
    [patients]
  );

  const activeVehiclesSummary = useMemo(() => {
    let motor = 0;
    let car = 0;
    let ambulance = 0;
    let pmi = 0;
    missions.forEach((m) => {
      if (m.status !== "In Transit") return;
      if (m.vehicleType === "motor") motor++;
      else if (m.vehicleType === "car") car++;
      else if (m.vehicleType === "ambulance") ambulance++;
      else if (m.vehicleType === "pmi") pmi++;
    });
    return { motor, car, ambulance, pmi, total: motor + car + ambulance + pmi };
  }, [missions]);

  const criticalAlerts = useMemo(() => {
    const list: Array<{ title: string; detail: string; actionTab: DashboardTab }> = [];
    bloodStocks.forEach((b) => {
      if (b.bags < 10) {
        list.push({
          title: `Stok Gol. ${b.type} Kritis (${b.bags} ktg)`,
          detail: "Segera adakan donor darah atau tambah stok PMI",
          actionTab: "pmi_ds",
        });
      }
    });
    facilities.forEach((f) => {
      if (f.type === "RS" && f.icuFree === 0) {
        list.push({
          title: `Bed ICU ${f.shortName} PENUH`,
          detail: "Gunakan rujukan Graph Dijkstra ke RS Surabaya terdekat",
          actionTab: "hospital",
        });
      }
    });
    return list;
  }, [bloodStocks, facilities]);

  // Stable refs
  const patientsRef = useRef(patients);
  const facilitiesRef = useRef(facilities);
  const baseFacilitiesRef = useRef(baseFacilities);
  const bloodStocksRef = useRef(bloodStocks);
  const donorEventsRef = useRef(donorEvents);
  const selectedEventRef = useRef(selectedEvent);
  const cityGraphRef = useRef(cityGraph);
  const undoStackRef = useRef(undoStack);
  const missionsRef = useRef(missions);
  const simRunningRef = useRef(simRunning);

  patientsRef.current = patients;
  facilitiesRef.current = facilities;
  baseFacilitiesRef.current = baseFacilities;
  bloodStocksRef.current = bloodStocks;
  donorEventsRef.current = donorEvents;
  selectedEventRef.current = selectedEvent;
  cityGraphRef.current = cityGraph;
  undoStackRef.current = undoStack;
  missionsRef.current = missions;
  simRunningRef.current = simRunning;

  const canControlSandbox = activeUser.role === "super_admin";
  const canOperateHospital = activeUser.role === "super_admin" || activeUser.role === "operator_rs";
  const canOperatePmi = activeUser.role === "super_admin" || activeUser.role === "operator_pmi";
  const canAccessNakesTab = canOperateHospital;
  const canAccessPmiTab = activeUser.role !== "public";
  const canUndo = activeUser.role !== "public";

  // Enforce RBAC tab restriction whenever user role changes or restricted tab is requested
  useEffect(() => {
    if (activeTab === "hospital" && !canAccessNakesTab) {
      setActiveTab("overview");
    } else if (activeTab === "pmi_ds" && !canAccessPmiTab) {
      setActiveTab("overview");
    } else if (activeTab === "register" && activeUser.role === "operator_pmi") {
      setActiveTab("overview");
    }
  }, [activeTab, activeUser.role, canAccessNakesTab, canAccessPmiTab]);

  const pushUndo = useCallback((label: string, revert: () => void) => {
    setUndoStack((prev) => {
      const stack = new CustomStack<UndoEntry>();
      prev.forEach((item) => stack.push(item));
      stack.push({ id: `u-${Date.now()}`, label, revert });
      return stack.toArrayTopFirst().reverse();
    });
  }, []);

  const pushSimEvent = useCallback(
    (
      kind: SimulationEventItem["kind"],
      title: string,
      detail: string,
      targetFacilityId?: string,
      vehicleType?: SimulationEventItem["vehicleType"]
    ) => {
      const nowStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setSimEvents((prev) => [
        {
          id: `se-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          kind,
          vehicleType,
          title,
          detail,
          timestamp: nowStr,
          targetFacilityId,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const handleUndo = useCallback(() => {
    const currStack = undoStackRef.current;
    if (currStack.length === 0) return;
    const stack = new CustomStack<UndoEntry>();
    currStack.forEach((item) => stack.push(item));
    const popped = stack.pop();
    if (!popped) return;
    setUndoStack(stack.toArrayTopFirst().reverse());
    popped.revert();
    showToast(`Undo (Stack POP): ${popped.label}`);
    setActivities((acts) => [
      {
        id: `act-${Date.now()}`,
        title: `Undo (Stack POP): ${popped.label}`,
        subtitle: "State dikembalikan O(1)",
        timestamp: "Baru saja",
        category: "IGD",
        structureUsed: "Stack",
      },
      ...acts.slice(0, 14),
    ]);
  }, [showToast]);

  // --- LIVE CIRCULAR LINKED LIST DONOR CYCLE (Repeat Next / Prev) ---
  const handleCycleDonorEvent = useCallback((direction: "next" | "prev") => {
    const list = donorEventsRef.current;
    if (list.length === 0) return;
    const cll = new CustomCircularLinkedList<DonorEventItem>();
    list.forEach((ev) => cll.append(ev));

    // Align circular pointer to currently selected event day
    const currDay = selectedEventRef.current?.dateDay;
    for (let i = 0; i < list.length; i++) {
      if (cll.getCurrent()?.dateDay === currDay) break;
      cll.advance();
    }

    const nextEv = direction === "next" ? cll.advance() : cll.prev();
    if (nextEv) {
      setSelectedEventDay(nextEv.dateDay);
    }
  }, []);

  // --- LIVE DOUBLY LINKED LIST CARE PATHWAY MUTATION ---
  const handleAddCarePathwayStep = useCallback((patientId: string, newStep: string) => {
    const trimmed = newStep.trim();
    if (!trimmed) return;
    const target = patientsRef.current.find((p) => p.id === patientId);
    if (!target) return;

    const dll = new CustomDoublyLinkedList<string>(target.carePathway);
    while (dll.moveNext()) {
      // move to tail
    }
    dll.insertAfterCursor(trimmed);
    const nextPathway = dll.toArrayWithCursor().map((n) => n.data);
    const updated = { ...target, carePathway: nextPathway };
    setPatients((curr) => curr.map((p) => (p.id === patientId ? updated : p)));
    void persistPatientUpsert(updated);
  }, []);

  const handleRemoveCarePathwayStep = useCallback((patientId: string, stepIndex: number) => {
    const target = patientsRef.current.find((p) => p.id === patientId);
    if (!target || target.carePathway.length <= 1) return;

    const dll = new CustomDoublyLinkedList<string>(target.carePathway);
    for (let i = 0; i < stepIndex; i++) {
      dll.moveNext();
    }
    dll.removeAtCursor();
    const nextPathway = dll.toArrayWithCursor().map((n) => n.data);
    const updated = { ...target, carePathway: nextPathway };
    setPatients((curr) => curr.map((p) => (p.id === patientId ? updated : p)));
    void persistPatientUpsert(updated);
  }, []);

  // --- REAL-LIFE PATIENT & HOSPITAL OPERATIONS ---
  const handleRegisterPatient = useCallback(
    (hospitalId: string, payload: NewPatientPayload) => {
      const currBase = baseFacilitiesRef.current;
      const targetRs = currBase.find((f) => f.id === hospitalId) ?? currBase[1];
      const priorityRank: 1 | 2 | 3 =
        payload.triage === "Merah" ? 1 : payload.triage === "Kuning" ? 2 : 3;
      const newRec: PatientRecord = {
        id: `RM-${Math.floor(2700 + Math.random() * 700)}`,
        name: payload.name,
        age: payload.age,
        gender: payload.gender,
        nikMasked: `3578••••••••${Math.floor(1000 + Math.random() * 8999)}`,
        bloodType: payload.bloodType,
        hospitalId,
        triage: payload.triage,
        priorityRank,
        stage: "IGD",
        complaint: payload.complaint,
        diagnosis: payload.diagnosis,
        vitals: {
          bp: payload.bp,
          hr: payload.triage === "Merah" ? 114 : 88,
          spo2: payload.spo2,
          temp: 37.8,
        },
        doctorName: "dr. Hendra Wijaya, Sp.PD",
        needsBlood: payload.needsBlood,
        dischargeEligible: payload.triage === "Hijau",
        prescription: ["Infus Ringer Laktat 500ml", "Observasi Klinis IGD"],
        carePathway: ["Registrasi Manual IGD", `Triase ${payload.triage}`],
        admittedAt: "Baru saja",
        // Protect manual registrations from being auto-consumed by background NPC ticks!
        isManual: true,
      };

      const prevPatients = patientsRef.current;
      setPatients((curr) => [newRec, ...curr]);
      void persistPatientUpsert(newRec);
      pushUndo(`Registrasi ${newRec.name} ke IGD ${targetRs.shortName}`, () =>
        setPatients(prevPatients)
      );
      showToast(`Struk terbit: ${newRec.name} masuk Priority Queue ${targetRs.shortName}`);
      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Registrasi IGD · ${newRec.name}`,
        subtitle: `${targetRs.shortName} · Triase ${newRec.triage}`,
        timestamp: "Baru saja",
        category: "IGD",
        structureUsed: "Priority Queue",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
      void persistActivityLog(logEntry);
      return newRec;
    },
    [pushUndo, showToast]
  );

  const handleAdmitToIcu = useCallback(
    (patientId: string) => {
      const prevPatients = patientsRef.current;
      const target = prevPatients.find((p) => p.id === patientId);
      if (!target) return;
      const rsIcuUsed = prevPatients.filter(
        (p) => p.hospitalId === target.hospitalId && p.stage === "ICU"
      ).length;
      const bedCode = `ICU-${String(rsIcuUsed + 1).padStart(2, "0")}`;
      const dll = new CustomDoublyLinkedList<string>(target.carePathway);
      while (dll.moveNext()) {}
      dll.insertAfterCursor(`Masuk ${bedCode}`);
      const updatedRec: PatientRecord = {
        ...target,
        stage: "ICU",
        bedCode,
        carePathway: dll.toArrayWithCursor().map((n) => n.data),
      };

      setPatients((curr) => curr.map((p) => (p.id === patientId ? updatedRec : p)));
      void persistPatientUpsert(updatedRec);
      pushUndo(`Masuk ${bedCode}: ${target.name}`, () => setPatients(prevPatients));
      showToast(`${target.name} ditempatkan di ${bedCode}`);
      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `${target.name} → ${bedCode}`,
        subtitle: "Dipindahkan dari IGD ke Ruang ICU",
        timestamp: "Baru saja",
        category: "IGD",
        structureUsed: "Stack",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, showToast]
  );

  const handleMoveToPharmacy = useCallback(
    (patientId: string) => {
      const prevPatients = patientsRef.current;
      const target = prevPatients.find((p) => p.id === patientId);
      if (!target) return;
      const updatedRec: PatientRecord = {
        ...target,
        stage: "Farmasi",
        bedCode: undefined,
        dischargeEligible: true,
        carePathway: [...target.carePathway, "Antrean Resep Farmasi"],
      };

      setPatients((curr) => curr.map((p) => (p.id === patientId ? updatedRec : p)));
      void persistPatientUpsert(updatedRec);
      pushUndo(`Pindah ke Farmasi: ${target.name}`, () => setPatients(prevPatients));
      showToast(`${target.name} masuk FIFO Queue Farmasi`);
      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Resep Farmasi · ${target.name}`,
        subtitle: "Masuk FIFO Queue Instalasi Farmasi",
        timestamp: "Baru saja",
        category: "Farmasi",
        structureUsed: "Stack",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, showToast]
  );

  const handleToggleDischargeEligibility = useCallback((patientId: string) => {
    const target = patientsRef.current.find((p) => p.id === patientId);
    if (!target) return;
    const updatedRec: PatientRecord = {
      ...target,
      dischargeEligible: !target.dischargeEligible,
    };
    setPatients((curr) => curr.map((p) => (p.id === patientId ? updatedRec : p)));
    void persistPatientUpsert(updatedRec);
  }, []);

  const handleCompleteDischarge = useCallback(
    (patientId: string) => {
      const prevPatients = patientsRef.current;
      const target = prevPatients.find((p) => p.id === patientId);
      if (!target) return;
      const updatedRec: PatientRecord = {
        ...target,
        stage: "Dipulangkan",
        bedCode: undefined,
        dischargeEligible: true,
        carePathway: [...target.carePathway, "Surat Izin Pulang Terbit"],
      };
      setPatients((curr) => curr.map((p) => (p.id === patientId ? updatedRec : p)));
      void persistPatientUpsert(updatedRec);
      pushUndo(`Pulangkan ${target.name}`, () => setPatients(prevPatients));
      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Surat Izin Pulang · ${target.name}`,
        subtitle: "Pasien stabil & obat diserahkan",
        timestamp: "Baru saja",
        category: "Farmasi",
        structureUsed: "Stack",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo]
  );

  const handleDispatchBlood = useCallback(
    (
      targetRsId: string,
      bloodType: BloodStockItem["type"] = "O-",
      bags = 2,
      silent = false
    ) => {
      const safeBags = Math.min(30, Math.max(1, Math.round(bags) || 2));
      const currFacilities = facilitiesRef.current;
      const target = currFacilities.find((f) => f.id === targetRsId && f.type === "RS");
      if (!target) return;

      const prevStocks = bloodStocksRef.current;
      const currStockBags = prevStocks.find((b) => b.type === bloodType)?.bags ?? 0;
      if (currStockBags < safeBags) {
        if (!silent) {
          showToast(
            `Stok Gol. ${bloodType} di PMI tersisa ${currStockBags} kantong (butuh ${safeBags}). Tambah stok custom atau tunggu Event Donor.`
          );
        }
        return;
      }

      const res = cityGraphRef.current.dijkstra("pmi", targetRsId);
      const routeNames = res.path
        .map((id) => currFacilities.find((f) => f.id === id)?.shortName ?? id)
        .join(" → ");
      setLastRouteText(`${routeNames} (${res.distanceKm} km · bobot ${res.cost})`);

      const prevBase = baseFacilitiesRef.current;
      const nextPmiBags = currStockBags - safeBags;

      setBloodStocks((curr) =>
        curr.map((b) =>
          b.type === bloodType
            ? { ...b, bags: nextPmiBags, critical: nextPmiBags < 10 }
            : b
        )
      );
      void persistBloodStockUpdate(bloodType, nextPmiBags);

      const realSpeedKmh = VEHICLE_REAL_SPEED_KMH.pmi;
      const realDurationMs = computeRealTravelDurationMs(res.distanceKm, realSpeedKmh);
      const newMission: LiveDispatchMission = {
        id: `pmi-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        code: `PMI-0${Math.floor(Math.random() * 8) + 1}`,
        courierName: "Mobil Darah PMI",
        kind: "blood",
        vehicleType: "pmi",
        fromId: "pmi",
        toId: targetRsId,
        fromName: "PMI Embong Ploso",
        toName: target.shortName,
        cargoLabel: `${safeBags} Kantong ${bloodType} Darurat`,
        nodePath: res.path,
        routeCacheKey: res.path.join("->"),
        distanceKm: res.distanceKm,
        weightedCost: res.cost,
        realSpeedKmh,
        etaMinutes: Math.max(2, Math.round((res.distanceKm / realSpeedKmh) * 60)),
        startedAt: Date.now(),
        durationMs: realDurationMs,
        status: "In Transit",
        bloodType,
        bloodBags: safeBags,
      };

      setMissions((prev) => [newMission, ...prev.slice(0, 14)]);
      setSelectedRsId(targetRsId);
      void persistDispatchMission(newMission);
      pushSimEvent(
        "blood",
        `🩸 PMI → ${target.shortName} (${safeBags}x ${bloodType})`,
        `Dijkstra ${res.distanceKm} km: ${routeNames}`,
        targetRsId,
        "pmi"
      );
      if (!silent) {
        showToast(
          `Mobil PMI kirim ${safeBags}x ${bloodType} ke ${target.shortName} (${res.distanceKm} km)`,
          "Lihat Peta 3D",
          () => setActiveTab("map")
        );
      }

      pushUndo(`Kirim ${safeBags}x ${bloodType} ke ${target.shortName}`, () => {
        setBloodStocks(prevStocks);
        setBaseFacilities(prevBase);
      });

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Kirim ${safeBags} Kantong ${bloodType} → ${target.shortName}`,
        subtitle: `Rute Dijkstra: ${routeNames}`,
        timestamp: "Baru saja",
        category: "PMI",
        structureUsed: "Graph Dijkstra",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 14)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, pushSimEvent, showToast]
  );

  const handleAddHospitalBloodCustom = useCallback(
    (hospitalId: string, bloodType: BloodStockItem["type"], bags: number) => {
      const safeBags = Math.min(50, Math.max(1, Math.round(bags) || 1));
      const prevBase = baseFacilitiesRef.current;
      const target = prevBase.find((f) => f.id === hospitalId && f.type === "RS");
      if (!target) return;

      const nextBags = target.bloodStockBags + safeBags;
      setBaseFacilities((curr) =>
        curr.map((f) => (f.id === hospitalId ? { ...f, bloodStockBags: nextBags } : f))
      );
      void persistFacilityBloodBags(hospitalId, nextBags);

      pushUndo(`Tambah +${safeBags} ktg (${bloodType}) di ${target.shortName}`, () =>
        setBaseFacilities(prevBase)
      );
      showToast(`+${safeBags} kantong Gol. ${bloodType} ditambahkan ke stok ${target.shortName}`);

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Tambah Darah RS · ${target.shortName}`,
        subtitle: `+${safeBags} kantong Gol. ${bloodType} (Total ${nextBags} ktg)`,
        timestamp: "Baru saja",
        category: "PMI",
        structureUsed: "Stack",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 14)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, showToast]
  );

  const handleUpdateHospitalCapacity = useCallback(
    (
      hospitalId: string,
      updates: { icuTotal?: number; igdCapacity?: number; facilitiesList?: string[] }
    ) => {
      const prevBase = baseFacilitiesRef.current;
      const target = prevBase.find((f) => f.id === hospitalId && f.type === "RS");
      if (!target) return;

      const nextBase = prevBase.map((f) =>
        f.id === hospitalId
          ? {
              ...f,
              icuTotal: updates.icuTotal ?? f.icuTotal,
              igdCapacity: updates.igdCapacity ?? f.igdCapacity,
              facilitiesList: updates.facilitiesList ?? f.facilitiesList,
            }
          : f
      );
      setBaseFacilities(nextBase);
      saveCustomFacilitiesState(nextBase);

      pushUndo(`Perbarui fasilitas ${target.shortName}`, () => {
        setBaseFacilities(prevBase);
        saveCustomFacilitiesState(prevBase);
      });
      showToast(`Fasilitas & kapasitas ${target.shortName} tersimpan permanen`);

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Update Fasilitas · ${target.shortName}`,
        subtitle: `ICU ${updates.icuTotal ?? target.icuTotal} bed · IGD ${updates.igdCapacity ?? target.igdCapacity ?? 10} slot`,
        timestamp: "Baru saja",
        category: "IGD",
        structureUsed: "Stack",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 14)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, showToast]
  );

  const handleAddNewHospital = useCallback(
    (payload: NewHospitalPayload) => {
      const regionCoords: Record<HospitalFacility["region"], [number, number]> = {
        Pusat: [112.748, -7.266],
        Timur: [112.782, -7.282],
        Selatan: [112.736, -7.316],
        Barat: [112.685, -7.278],
        Utara: [112.754, -7.236],
      };
      const [baseLng, baseLat] = regionCoords[payload.region];
      const newId = `rs-custom-${Date.now()}`;
      const newHospital: HospitalFacility = {
        id: newId,
        name: payload.name,
        shortName: payload.shortName,
        type: "RS",
        region: payload.region,
        district: payload.district,
        lat: baseLat + (Math.random() - 0.5) * 0.012,
        lng: baseLng + (Math.random() - 0.5) * 0.012,
        canvasX: 400,
        canvasY: 220,
        icuTotal: payload.icuTotal,
        icuFree: payload.icuTotal,
        igdCapacity: payload.igdCapacity,
        igdQueueCount: 0,
        pharmacyQueueCount: 0,
        bloodStockBags: payload.bloodStockBags,
        facilitiesList: payload.facilitiesList,
        status: "normal",
      };

      const prevBase = baseFacilitiesRef.current;
      const nextBase = [...prevBase, newHospital];
      setBaseFacilities(nextBase);
      saveCustomFacilitiesState(nextBase);
      setSelectedRsId(newId);

      pushUndo(`Tambah RS ${newHospital.shortName}`, () => {
        setBaseFacilities(prevBase);
        saveCustomFacilitiesState(prevBase);
      });
      showToast(
        `${newHospital.name} ditambahkan & otomatis terhubung ke rute Dijkstra (${newHospital.icuTotal} bed ICU)`
      );

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `RS Baru Ditambahkan · ${newHospital.shortName}`,
        subtitle: `Surabaya ${newHospital.region} · ${newHospital.icuTotal} ICU · Auto-Edge Dijkstra`,
        timestamp: "Baru saja",
        category: "IGD",
        structureUsed: "Graph Dijkstra",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 14)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, showToast]
  );

  const handleAddDonorEvent = useCallback(
    (payload: NewDonorEventPayload) => {
      const prevEvents = donorEventsRef.current;
      const newEv: DonorEventItem = {
        id: `ev-custom-${Date.now()}`,
        title: payload.title,
        location: payload.location,
        district: "Kota Surabaya",
        lat: -7.275 + (Math.random() - 0.5) * 0.035,
        lng: 112.742 + (Math.random() - 0.5) * 0.04,
        dateDay: payload.dateDay,
        dateLabel: `${payload.dateDay} Des 2026`,
        targetBlood: payload.targetBlood,
        registeredCount: 1,
        status: "Aktif",
      };
      const nextEvents = [
        ...prevEvents.filter((e) => e.dateDay !== payload.dateDay),
        newEv,
      ].sort((a, b) => a.dateDay - b.dateDay);

      setDonorEvents(nextEvents);
      setSelectedEventDay(payload.dateDay);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(CUSTOM_DONOR_EVENTS_STORAGE_KEY, JSON.stringify(nextEvents));
        } catch {
          // ignore storage errors
        }
      }

      pushUndo(`Tambah Event Donor Tgl ${payload.dateDay} Des`, () => {
        setDonorEvents(prevEvents);
        if (typeof window !== "undefined") {
          localStorage.setItem(CUSTOM_DONOR_EVENTS_STORAGE_KEY, JSON.stringify(prevEvents));
        }
      });
      showToast(`Event donor "${payload.title}" dijadwalkan pada ${payload.dateDay} Des 2026`);

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Event Donor Baru · ${payload.dateDay} Des`,
        subtitle: `${payload.title} (${payload.location})`,
        timestamp: "Baru saja",
        category: "PMI",
        structureUsed: "Circular LL",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 14)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, showToast]
  );

  const handleAddPmiBloodCustom = useCallback(
    (bloodType: BloodStockItem["type"], bags: number) => {
      const safeBags = Math.min(30, Math.max(1, Math.round(bags) || 1));
      const prevStocks = bloodStocksRef.current;
      const targetStock = prevStocks.find((b) => b.type === bloodType);
      if (!targetStock) return;

      const nextBags = Math.min(99, targetStock.bags + safeBags);
      setBloodStocks((curr) =>
        curr.map((b) =>
          b.type === bloodType ? { ...b, bags: nextBags, critical: nextBags < 10 } : b
        )
      );
      void persistBloodStockUpdate(bloodType, nextBags);

      pushUndo(`Tambah +${safeBags} ktg ${bloodType} di UDD PMI`, () => setBloodStocks(prevStocks));
      showToast(`+${safeBags} kantong Gol. ${bloodType} ditambahkan ke bank darah UDD PMI`);

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Stok UDD PMI · +${safeBags} ktg ${bloodType}`,
        subtitle: `Total stok ${bloodType} kini ${nextBags} kantong`,
        timestamp: "Baru saja",
        category: "PMI",
        structureUsed: "Stack",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 14)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, showToast]
  );

  const handleRequestBloodForPatient = useCallback(
    (patient: PatientRecord, bloodType: BloodStockItem["type"], bags = 2) => {
      const safeBags = Math.min(20, Math.max(1, Math.round(bags) || 2));
      const currStockBags = bloodStocksRef.current.find((b) => b.type === bloodType)?.bags ?? 0;
      if (currStockBags < safeBags) {
        showToast(
          `Stok Gol. ${bloodType} di PMI tersisa ${currStockBags} kantong (butuh ${safeBags}). Tambah stok atau tunggu donor.`
        );
        return;
      }
      handleDispatchBlood(patient.hospitalId, bloodType, safeBags, false);
      const updatedRec: PatientRecord = {
        ...patient,
        needsBlood: false,
        carePathway: [...patient.carePathway, `Permintaan ${safeBags}x Darah ${bloodType} PMI`],
      };
      setPatients((curr) => curr.map((p) => (p.id === patient.id ? updatedRec : p)));
      void persistPatientUpsert(updatedRec);
    },
    [handleDispatchBlood, showToast]
  );

  const handleReferPatient = useCallback(
    (patientId: string, openModal = true) => {
      const prevPatients = patientsRef.current;
      const currFacilities = facilitiesRef.current;
      const patient = prevPatients.find((p) => p.id === patientId);
      if (!patient) return;
      const origin = currFacilities.find((f) => f.id === patient.hospitalId);
      if (!origin) return;

      let best: { target: HospitalFacility; path: string[]; cost: number; distanceKm: number } | null =
        null;

      currFacilities.forEach((cand) => {
        if (cand.type !== "RS" || cand.id === patient.hospitalId || cand.icuFree <= 0) return;
        const res = cityGraphRef.current.dijkstra(patient.hospitalId, cand.id);
        if (!best || res.cost < best.cost) {
          best = { target: cand, path: res.path, cost: res.cost, distanceKm: res.distanceKm };
        }
      });

      if (!best) {
        showToast("Semua bed ICU di 13 RS Surabaya sedang penuh!");
        return;
      }
      const chosen = best as {
        target: HospitalFacility;
        path: string[];
        cost: number;
        distanceKm: number;
      };

      const routeNames = chosen.path
        .map((id) => currFacilities.find((f) => f.id === id)?.shortName ?? id)
        .join(" → ");
      setLastRouteText(`Rujukan: ${routeNames} (${chosen.distanceKm} km)`);

      const updatedPatient: PatientRecord = {
        ...patient,
        stage: "Dirujuk",
        bedCode: undefined,
        referredToHospitalId: chosen.target.id,
        referredToHospitalName: chosen.target.name,
        referralRoute: `${routeNames} (${chosen.distanceKm} km)`,
        carePathway: [...patient.carePathway, `Ambulans Rujukan → ${chosen.target.shortName}`],
      };

      setPatients((curr) => curr.map((p) => (p.id === patientId ? updatedPatient : p)));
      void persistPatientUpsert(updatedPatient);
      if (openModal) {
        pushUndo(`Rujuk ${patient.name} ke ${chosen.target.shortName}`, () =>
          setPatients(prevPatients)
        );
      }

      const realSpeedKmh = VEHICLE_REAL_SPEED_KMH.ambulance;
      const realDurationMs = computeRealTravelDurationMs(chosen.distanceKm, realSpeedKmh);
      const referralMission: LiveDispatchMission = {
        id: `ref-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        code: `RJK-0${Math.floor(Math.random() * 8) + 1}`,
        courierName: `Ambulans Rujukan (${patient.name})`,
        kind: "referral",
        vehicleType: "ambulance",
        fromId: origin.id,
        toId: chosen.target.id,
        fromName: origin.shortName,
        toName: chosen.target.shortName,
        cargoLabel: `Rujukan Darurat ICU`,
        nodePath: chosen.path,
        routeCacheKey: chosen.path.join("->"),
        distanceKm: chosen.distanceKm,
        weightedCost: chosen.cost,
        realSpeedKmh,
        etaMinutes: Math.max(2, Math.round((chosen.distanceKm / realSpeedKmh) * 60)),
        startedAt: Date.now(),
        durationMs: realDurationMs,
        status: "In Transit",
        pendingPatient: {
          ...updatedPatient,
          hospitalId: chosen.target.id,
          stage: "ICU",
        },
      };

      setMissions((prev) => [referralMission, ...prev.slice(0, 14)]);
      void persistDispatchMission(referralMission);
      if (openModal) {
        setActiveLetter({ patient: updatedPatient, type: "referral" });
        showToast(
          `Ambulans rujuk ${patient.name} → ${chosen.target.shortName}`,
          "Lihat Peta 3D",
          () => setActiveTab("map")
        );
      }
      pushSimEvent(
        "referral",
        `🚑 Rujukan ${patient.name} → ${chosen.target.shortName}`,
        `Dijkstra ${chosen.distanceKm} km: ${routeNames}`,
        chosen.target.id,
        "ambulance"
      );

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Rujukan Ambulans · ${patient.name}`,
        subtitle: `${origin.shortName} → ${chosen.target.shortName}`,
        timestamp: "Baru saja",
        category: "Rujukan",
        structureUsed: "Graph Dijkstra",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, pushSimEvent, showToast]
  );

  const handleActivateNextDonorEvent = useCallback(() => {
    handleCycleDonorEvent("next");
    showToast(
      "Mobil Unit Donor PMI berpindah ke lokasi event berikutnya di Peta 3D",
      "Lihat Peta 3D",
      () => setActiveTab("map")
    );
  }, [handleCycleDonorEvent, showToast]);

  const handleSignOut = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("suramed_user");
      sessionStorage.removeItem("suramed_admin_session");
    }
    void signOutFirebase();
    void signOutSupabase();
  }, []);

  const handleSpawnRandomNpc = useCallback(
    (forceEmergency = false) => {
      const m = buildRandomCitizenNpcMission(facilitiesRef.current, { forceEmergency });
      if (!m) return;
      setMissions((prev) => [m, ...prev.filter((x) => x.status === "In Transit").slice(0, 14)]);
      const emoji =
        m.vehicleType === "motor" ? "🏍️" : m.vehicleType === "car" ? "🚗" : "🚑";
      pushSimEvent(
        "citizen",
        `${emoji} ${m.courierName} → ${m.toName}`,
        `Dari ${m.fromName} (${m.distanceKm} km · ${m.realSpeedKmh} km/j)`,
        m.toId,
        m.vehicleType
      );
    },
    [pushSimEvent]
  );

  const handleSpawnDonorNpc = useCallback(() => {
    const currEvent = selectedEventRef.current;
    if (!currEvent) return;
    const m = buildDonorCitizenMission(currEvent, bloodStocksRef.current, 0);
    setMissions((prev) => [m, ...prev.filter((x) => x.status === "In Transit").slice(0, 15)]);
    pushSimEvent(
      "donor",
      `♥ ${m.courierName} → ${m.toName}`,
      `Berangkat naik ${m.vehicleType === "motor" ? "Motor" : "Mobil"} (${m.cargoLabel})`,
      "pmi",
      m.vehicleType
    );
    showToast(
      `${m.courierName} melaju ke Tenda Donor ${currEvent.location.split(",")[0]} (${m.cargoLabel})`,
      "Lihat Peta 3D",
      () => setActiveTab("map")
    );
  }, [pushSimEvent, showToast]);

  const handleTriggerTrafficAccident = useCallback((silent = false) => {
    const hospitals = facilitiesRef.current.filter((f) => f.type === "RS");
    if (hospitals.length === 0) return;

    const spot =
      SURABAYA_ACCIDENT_HOTSPOTS[Math.floor(Math.random() * SURABAYA_ACCIDENT_HOTSPOTS.length)];

    // Find nearest Surabaya hospital by real geographic distance
    let nearestRs = hospitals[0];
    let bestDist = Infinity;
    hospitals.forEach((h) => {
      const d = haversineKm([h.lng, h.lat], spot.coord);
      if (d < bestDist) {
        bestDist = d;
        nearestRs = h;
      }
    });

    const { patient: victim } = createRandomSurabayaNpcPatient(
      nearestRs.id,
      spot.roadName,
      true
    );
    const traumaVictim: PatientRecord = {
      ...victim,
      triage: "Merah",
      priorityRank: 1,
      diagnosis: `Trauma Laka Lantas (${spot.roadName})`,
      complaint: `${spot.pairLabel}, luka terbuka & syok ringan`,
      needsBlood: Math.random() < 0.65,
      carePathway: [`Laka Lantas (${spot.roadName})`, `Ambulans 112 dari ${nearestRs.shortName}`],
    };

    const incidentId = `inc-${Date.now()}`;
    const newIncident: ActiveTrafficIncident = {
      id: incidentId,
      roadName: spot.roadName,
      district: spot.district,
      coord: spot.coord,
      nearestHospitalId: nearestRs.id,
      nearestHospitalName: nearestRs.shortName,
      victimName: traumaVictim.name,
      vehiclePairLabel: spot.pairLabel,
      phase: "ambulance_en_route",
      createdAt: Date.now(),
    };
    setActiveIncident(newIncident);

    const estRoadKm = Math.max(0.8, Number((bestDist * 1.32).toFixed(2)));
    const realSpeedKmh = VEHICLE_REAL_SPEED_KMH.ambulance;
    const realDurationMs = computeRealTravelDurationMs(estRoadKm, realSpeedKmh);
    const realEtaMin = Math.max(2, Math.round((estRoadKm / realSpeedKmh) * 60));

    const rescueMission: LiveDispatchMission = {
      id: `rsc1-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      code: `112-${Math.floor(10 + Math.random() * 89)}`,
      courierName: `Ambulans 112 (${nearestRs.shortName})`,
      kind: "rescue_to_scene",
      vehicleType: "ambulance",
      fromId: nearestRs.id,
      toId: incidentId,
      fromName: nearestRs.shortName,
      toName: spot.roadName,
      cargoLabel: `Respon Laka Lantas: ${traumaVictim.name}`,
      nodePath: [],
      originCoord: [nearestRs.lng, nearestRs.lat],
      destCoord: spot.coord,
      routeCacheKey: `rsc1:${nearestRs.id}:${spot.id}`,
      distanceKm: estRoadKm,
      weightedCost: estRoadKm,
      realSpeedKmh,
      etaMinutes: realEtaMin,
      initialProgress: 0,
      startedAt: Date.now(),
      durationMs: realDurationMs,
      status: "In Transit",
      incidentId,
      pendingPatient: traumaVictim,
    };

    setMissions((prev) => [rescueMission, ...prev.filter((x) => x.status === "In Transit").slice(0, 15)]);
    pushSimEvent(
      "accident",
      `⚠ Laka Lantas: ${spot.roadName}`,
      `${spot.pairLabel}. Ambulans 112 dari ${nearestRs.shortName} melaju (${estRoadKm} km)`,
      nearestRs.id,
      "ambulance"
    );
    if (!silent) {
      showToast(
        `Laka Lantas di ${spot.roadName}, Ambulans 112 melaju dari ${nearestRs.shortName}`,
        "Lihat Peta 3D",
        () => setActiveTab("map")
      );
    }
  }, [pushSimEvent, showToast]);

  const handleMissionProgressSync = useCallback((progressById: Record<string, number>) => {
    setMissions((prev) =>
      prev.map((m) => {
        const nextP = progressById[m.id];
        if (typeof nextP === "number" && nextP > (m.initialProgress ?? 0)) {
          return { ...m, initialProgress: Math.min(0.99, nextP) };
        }
        return m;
      })
    );
  }, []);

  // Fix Reset 0: preserves current Play/Pause state AND clears stale Undo Stack!
  const handleResetEmptySim = useCallback(() => {
    setPatients([]);
    setUndoStack([]);
    setActiveIncident(null);
    setSimClockMinutes(0);
    setBaseFacilities(SURABAYA_FACILITIES);
    setBloodStocks(PMI_BLOOD_STOCK);
    if (simRunningRef.current) {
      setMissions(
        createInitialEnRouteNpcWave(
          SURABAYA_FACILITIES,
          selectedEventRef.current,
          PMI_BLOOD_STOCK
        )
      );
    } else {
      setMissions([]);
    }
    showToast(
      simRunningRef.current
        ? "Reset 0: 13 RS dikosongkan & gelombang NPC baru melaju"
        : "Reset 0: 13 RS & jalanan dikosongkan (simulasi tetap dijeda)"
    );
    pushSimEvent(
      "citizen",
      "Reset Simulasi: 13 RS Surabaya Kosong (0 Pasien)",
      simRunningRef.current
        ? "Gelombang baru warga NPC & pendonor PMI berangkat di Surabaya"
        : "Simulasi dalam keadaan dijeda (klik Play untuk mulai)",
      "soetomo",
      "car"
    );
  }, [pushSimEvent, showToast]);

  const handleLoadDemoSeed = useCallback(() => {
    setPatients(DEMO_SEED_PATIENTS);
    showToast("10 pasien sintetis Surabaya dimuat ke RS");
    pushSimEvent(
      "emergency",
      "Demo Cepat Dimuat (+10 Pasien Surabaya)",
      "Data sintetis tersebar di Soetomo, Siloam, Ramelan, RSUA, Premier, National, Haji, BDH, Soewandhie",
      "soetomo",
      "ambulance"
    );
  }, [pushSimEvent, showToast]);

  const handleTriggerEmergency = useCallback(() => {
    handleSpawnRandomNpc(true);
    // Pick an available blood type across all 5 groups instead of hardcoding O-!
    const availableStock =
      bloodStocksRef.current.find((b) => b.bags >= 2) ?? bloodStocksRef.current[0];
    const targetHospitals = ["soetomo", "siloam", "ramelan", "rsua", "haji"];
    const targetRsId = targetHospitals[Math.floor(Math.random() * targetHospitals.length)];
    const targetRsName =
      facilitiesRef.current.find((f) => f.id === targetRsId)?.shortName ?? "RS Dr. Soetomo";
    if (availableStock && availableStock.bags >= 2) {
      handleDispatchBlood(targetRsId, availableStock.type);
    }
    pushSimEvent(
      "emergency",
      `⚡ Lonjakan Darurat DBD (${targetRsName})`,
      `Ambulans 112 melaju ke IGD & Mobil PMI kirim Gol. ${availableStock?.type ?? "O+"} via Dijkstra`,
      targetRsId,
      "ambulance"
    );
  }, [handleSpawnRandomNpc, handleDispatchBlood, pushSimEvent]);

  const handleMissionArrived = useCallback(
    (missionId: string) => {
      const arrived = missionsRef.current.find((m) => m.id === missionId);
      if (!arrived) return;

      setMissions((curr) => curr.filter((m) => m.id !== missionId));

      if (arrived.kind === "rescue_to_scene" && arrived.pendingPatient) {
        // Phase 2: Ambulance reached crash site -> evacuate victim BACK to nearest RS!
        const originRs = facilitiesRef.current.find((f) => f.id === arrived.fromId);
        const crashCoord = arrived.destCoord;
        if (originRs && crashCoord) {
          setActiveIncident((prev) =>
            prev && prev.id === arrived.incidentId ? { ...prev, phase: "evacuating" } : prev
          );
          const realSpeedKmh = VEHICLE_REAL_SPEED_KMH.ambulance;
          const evacMission: LiveDispatchMission = {
            id: `rsc2-${Date.now()}-${Math.floor(Math.random() * 999)}`,
            code: arrived.code,
            courierName: `Evakuasi 112 (${arrived.pendingPatient.name})`,
            kind: "rescue_to_rs",
            vehicleType: "ambulance",
            fromId: arrived.incidentId ?? "scene",
            toId: originRs.id,
            fromName: arrived.toName,
            toName: originRs.shortName,
            cargoLabel: `Evakuasi Triase Merah → ${originRs.shortName}`,
            nodePath: [],
            originCoord: crashCoord,
            destCoord: [originRs.lng, originRs.lat],
            routeCacheKey: `rsc2:${arrived.incidentId}:${originRs.id}`,
            distanceKm: arrived.distanceKm,
            weightedCost: arrived.distanceKm,
            realSpeedKmh,
            etaMinutes: arrived.etaMinutes,
            initialProgress: 0,
            startedAt: Date.now(),
            durationMs: arrived.durationMs,
            status: "In Transit",
            incidentId: arrived.incidentId,
            pendingPatient: {
              ...arrived.pendingPatient,
              carePathway: [
                ...arrived.pendingPatient.carePathway,
                "Dievakuasi Ambulans 112 di Lokasi",
              ],
            },
          };
          setMissions((curr) => [evacMission, ...curr.slice(0, 15)]);
          pushSimEvent(
            "accident",
            `🚑 Korban Dievakuasi dari ${arrived.toName}`,
            `Ambulans 112 membawa ${arrived.pendingPatient.name} (P1 Merah) ke ${originRs.shortName}`,
            originRs.id,
            "ambulance"
          );
        }
        return;
      }

      if (arrived.kind === "rescue_to_rs" && arrived.pendingPatient) {
        // Phase 3: Victim arrived at Hospital IGD -> Clear accident & admit to Priority Queue IGD!
        setActiveIncident((prev) => (prev?.id === arrived.incidentId ? null : prev));
        const incoming = {
          ...arrived.pendingPatient,
          carePathway: [...arrived.pendingPatient.carePathway, `Tiba IGD ${arrived.toName}`],
        };
        setPatients((curr) => [incoming, ...curr.slice(0, 48)]);
        pushSimEvent(
          "arrival",
          `✓ Korban Laka Tiba di ${arrived.toName}`,
          `${incoming.name} langsung masuk Prioritas 1 (Triase Merah) IGD`,
          arrived.toId,
          "ambulance"
        );
        setActivities((prev) => [
          {
            id: `act-${Date.now()}`,
            title: `Evakuasi 112 Tiba · ${incoming.name}`,
            subtitle: `Masuk IGD P1 ${arrived.toName} dari ${arrived.fromName}`,
            timestamp: "Baru saja",
            category: "IGD",
            structureUsed: "Priority Queue",
          },
          ...prev.slice(0, 5),
        ]);
        return;
      }

      if (arrived.kind === "donor_to_event") {
        // Citizen donor arrived at Event Donor PMI tent -> replenish blood stock & periodically send PMI van back to Embong Ploso!
        const bType = arrived.bloodType ?? "O+";
        const addedBags = arrived.bloodBags ?? 1;
        const currEvent = selectedEventRef.current;
        const currStockObj = bloodStocksRef.current.find((b) => b.type === bType);
        const nextBags = Math.min(45, (currStockObj?.bags ?? 10) + addedBags);

        setBloodStocks((curr) =>
          curr.map((b) =>
            b.type === bType ? { ...b, bags: nextBags, critical: nextBags < 10 } : b
          )
        );
        void persistBloodStockUpdate(bType, nextBags);

        if (currEvent) {
          const nextReg = currEvent.registeredCount + 1;
          setDonorEvents((curr) =>
            curr.map((ev) => (ev.id === currEvent.id ? { ...ev, registeredCount: nextReg } : ev))
          );
          void persistDonorEventCount(currEvent.id, nextReg);

          donorArrivalsBatchRef.current += 1;
          if (donorArrivalsBatchRef.current >= 2) {
            donorArrivalsBatchRef.current = 0;
            const pmiFac = facilitiesRef.current.find((f) => f.id === "pmi");
            if (pmiFac) {
              const distKm = Math.max(
                0.7,
                Number(
                  (haversineKm([currEvent.lng, currEvent.lat], [pmiFac.lng, pmiFac.lat]) * 1.28).toFixed(
                    2
                  )
                )
              );
              const speedKmh = VEHICLE_REAL_SPEED_KMH.pmi;
              const restockMission: LiveDispatchMission = {
                id: `rst-${Date.now()}-${Math.floor(Math.random() * 999)}`,
                code: `PMI-MU`,
                courierName: `Mobil Unit PMI (${currEvent.location.split(",")[0]})`,
                kind: "pmi_restock",
                vehicleType: "pmi",
                fromId: currEvent.id,
                toId: "pmi",
                fromName: currEvent.location.split(",")[0],
                toName: "UDD PMI Embong Ploso",
                cargoLabel: `Setoran Hasil Donor (+${addedBags + 1} ktg ${bType})`,
                nodePath: [],
                originCoord: [currEvent.lng, currEvent.lat],
                destCoord: [pmiFac.lng, pmiFac.lat],
                routeCacheKey: `rst:${currEvent.id}:pmi`,
                distanceKm: distKm,
                weightedCost: distKm,
                realSpeedKmh: speedKmh,
                etaMinutes: Math.max(2, Math.round((distKm / speedKmh) * 60)),
                initialProgress: 0,
                startedAt: Date.now(),
                durationMs: computeRealTravelDurationMs(distKm, speedKmh),
                status: "In Transit",
                bloodType: bType,
                bloodBags: addedBags + 1,
              };
              setMissions((curr) => [restockMission, ...curr.slice(0, 15)]);
            }
          }
        }

        pushSimEvent(
          "donor",
          `✓ ${arrived.courierName} Selesai Donor`,
          `+${addedBags} kantong Gol. ${bType} terkumpul di Tenda PMI ${arrived.toName}`,
          "pmi",
          "pmi"
        );
        setActivities((prev) => [
          {
            id: `act-${Date.now()}`,
            title: `Donor Tiba · ${arrived.courierName}`,
            subtitle: `+${addedBags} kantong Gol. ${bType} di ${arrived.toName}`,
            timestamp: "Baru saja",
            category: "PMI",
            structureUsed: "Circular LL",
          },
          ...prev.slice(0, 5),
        ]);
        return;
      }

      if (arrived.kind === "pmi_restock") {
        const bType = arrived.bloodType ?? "O+";
        const bonusBags = arrived.bloodBags ?? 2;
        const currStockObj = bloodStocksRef.current.find((b) => b.type === bType);
        const nextBags = Math.min(48, (currStockObj?.bags ?? 12) + bonusBags);
        setBloodStocks((curr) =>
          curr.map((b) =>
            b.type === bType ? { ...b, bags: nextBags, critical: nextBags < 10 } : b
          )
        );
        void persistBloodStockUpdate(bType, nextBags);
        pushSimEvent(
          "blood",
          `✓ Mobil Unit PMI Tiba di Embong Ploso`,
          `+${bonusBags} kantong Gol. ${bType} masuk bank darah UDD PMI`,
          "pmi",
          "pmi"
        );
        return;
      }

      if (arrived.kind === "citizen" && arrived.pendingPatient) {
        const incoming = arrived.pendingPatient;
        setPatients((curr) => [incoming, ...curr.slice(0, 48)]);
        pushSimEvent(
          "arrival",
          `✓ Tiba di ${arrived.toName}: ${incoming.name}`,
          `Masuk Priority Queue IGD (Triase ${incoming.triage} · ${incoming.diagnosis.split("(")[0].trim()})`,
          arrived.toId,
          arrived.vehicleType
        );
        setActivities((prev) => [
          {
            id: `act-${Date.now()}`,
            title: `NPC Tiba · ${incoming.name} → ${arrived.toName}`,
            subtitle: `Naik ${arrived.vehicleType.toUpperCase()} dari ${arrived.fromName} · Triase ${incoming.triage}`,
            timestamp: "Baru saja",
            category: "IGD",
            structureUsed: "Priority Queue",
          },
          ...prev.slice(0, 5),
        ]);
      } else if (arrived.kind === "referral" && arrived.pendingPatient) {
        const transferred = arrived.pendingPatient;
        setPatients((curr) => {
          const destIcuCount = curr.filter(
            (p) => p.hospitalId === arrived.toId && p.stage === "ICU"
          ).length;
          const destFac = facilitiesRef.current.find((f) => f.id === arrived.toId);
          const hasBed = destFac ? destIcuCount < destFac.icuTotal : true;
          const arrivedRec: PatientRecord = {
            ...transferred,
            id: `${transferred.id}-R`,
            hospitalId: arrived.toId,
            stage: hasBed ? "ICU" : "IGD",
            bedCode: hasBed ? `ICU-${String(destIcuCount + 1).padStart(2, "0")}` : undefined,
            carePathway: [...transferred.carePathway, `Diterima di ${arrived.toName}`],
          };
          return [arrivedRec, ...curr.slice(0, 48)];
        });
        pushSimEvent(
          "arrival",
          `✓ Rujukan Tiba di ${arrived.toName}`,
          `${arrived.courierName} diterima di unit ICU/IGD`,
          arrived.toId,
          "ambulance"
        );
      } else if (arrived.kind === "blood") {
        const deliveredBags = arrived.bloodBags ?? 2;
        setBaseFacilities((curr) =>
          curr.map((f) =>
            f.id === arrived.toId ? { ...f, bloodStockBags: f.bloodStockBags + deliveredBags } : f
          )
        );
        const destFac = facilitiesRef.current.find((f) => f.id === arrived.toId);
        if (destFac) void persistFacilityBloodBags(arrived.toId, destFac.bloodStockBags + deliveredBags);
        pushSimEvent(
          "arrival",
          `✓ Darah PMI Tiba di ${arrived.toName}`,
          `${arrived.cargoLabel} diterima (+${deliveredBags} kantong stok RS)`,
          arrived.toId,
          "pmi"
        );
      }
    },
    [pushSimEvent]
  );

  const handleToggleRoadJam = useCallback(
    (edgeId: string) => {
      setJammedEdgeIds((prev) => {
        const removing = prev.includes(edgeId);
        const seg = SURABAYA_ROAD_SEGMENTS.find((s) => s.id === edgeId);
        pushSimEvent(
          "traffic",
          removing ? `Lancar: ${seg?.roadName ?? edgeId}` : `Macet: ${seg?.roadName ?? edgeId}`,
          removing
            ? "Bobot jalur kembali normal (1.0x)"
            : "Bobot jalur naik 2.6x, sistem mencari rute alternatif Surabaya",
          seg?.to
        );
        return removing ? prev.filter((id) => id !== edgeId) : [...prev, edgeId];
      });
    },
    [pushSimEvent]
  );

  const handleToggleSim = useCallback(() => setSimRunning((v) => !v), []);
  const handleOpenHospitalClinical = useCallback(
    (id: string) => {
      setSelectedRsId(id);
      setActiveTab(canAccessNakesTab ? "hospital" : "map");
    },
    [canAccessNakesTab]
  );
  const handleOpenLetter = useCallback((patient: PatientRecord, type: MedicalLetterType) => {
    setActiveLetter({ patient, type });
  }, []);

  // --- AUTONOMOUS SURABAYA NPC ENGINE (Uses CustomPriorityQueue & Protects Manual Patients!) ---
  useEffect(() => {
    if (!simRunning) return;

    const spawnIntervalMs = Math.max(4500, Math.round(16000 / Math.max(1, simSpeed)));
    const spawnTimer = setInterval(() => {
      const activeCount = missionsRef.current.filter((m) => m.status === "In Transit").length;
      if (activeCount < 6) {
        handleSpawnRandomNpc(false);
      }
    }, spawnIntervalMs);

    const clinicalIntervalMs = Math.max(3200, Math.round(24000 / Math.max(1, simSpeed)));
    const clinicalTimer = setInterval(() => {
      const currPatients = patientsRef.current;
      const currFacilities = facilitiesRef.current;
      if (currPatients.length === 0) return;

      // Use manual CustomPriorityQueue (Binary Min-Heap) to pick highest-priority NPC patient!
      const pq = new CustomPriorityQueue<{ priority: number; seq: number; rec: PatientRecord }>();
      currPatients.forEach((p, idx) => {
        if (p.stage === "IGD" && !p.isManual) {
          pq.enqueue({ priority: p.priorityRank, seq: idx, rec: p });
        }
      });

      const nextTop = pq.dequeue();
      if (nextTop) {
        const targetP = nextTop.rec;
        const rs = currFacilities.find((f) => f.id === targetP.hospitalId);
        if (rs) {
          if (targetP.triage === "Hijau") {
            setPatients((curr) =>
              curr.map((p) =>
                p.id === targetP.id
                  ? {
                      ...p,
                      stage: "Farmasi",
                      dischargeEligible: true,
                      carePathway: [...p.carePathway, "Antrean Resep Farmasi"],
                    }
                  : p
              )
            );
            return;
          }

          if (rs.icuFree > 0) {
            const usedCount = currPatients.filter(
              (p) => p.hospitalId === rs.id && p.stage === "ICU"
            ).length;
            const bedCode = `ICU-${String(usedCount + 1).padStart(2, "0")}`;
            setPatients((curr) =>
              curr.map((p) =>
                p.id === targetP.id
                  ? {
                      ...p,
                      stage: "ICU",
                      bedCode,
                      carePathway: [...p.carePathway, `Ditempatkan ${bedCode}`],
                    }
                  : p
              )
            );
            if (targetP.needsBlood) {
              const pmiAlreadyEnRoute = missionsRef.current.some(
                (m) => m.kind === "blood" && m.toId === rs.id && m.status === "In Transit"
              );
              const stockBags =
                bloodStocksRef.current.find((b) => b.type === targetP.bloodType)?.bags ?? 0;
              if (!pmiAlreadyEnRoute && stockBags >= 2) {
                handleDispatchBlood(rs.id, targetP.bloodType, 2, true);
              }
            }
            return;
          } else {
            handleReferPatient(targetP.id, false);
            return;
          }
        }
      }

      const pharmPatient = currPatients.find((p) => p.stage === "Farmasi" && !p.isManual);
      if (pharmPatient && Math.random() < 0.65) {
        setPatients((curr) =>
          curr.map((p) =>
            p.id === pharmPatient.id
              ? {
                  ...p,
                  stage: "Dipulangkan",
                  carePathway: [...p.carePathway, "Selesai & Pulang"],
                }
              : p
          )
        );
        return;
      }

      const icuPatients = currPatients.filter((p) => p.stage === "ICU" && !p.isManual);
      if (icuPatients.length >= 6) {
        const oldestIcu = icuPatients[icuPatients.length - 1];
        setPatients((curr) =>
          curr.map((p) =>
            p.id === oldestIcu.id
              ? {
                  ...p,
                  stage: "Farmasi",
                  bedCode: undefined,
                  needsBlood: false,
                  dischargeEligible: true,
                  carePathway: [...p.carePathway, "Stabil → Farmasi"],
                }
              : p
          )
        );
      }
    }, clinicalIntervalMs);

    // Visible Donor NPCs riding to the active Event Donor PMI tent on the 3D Map!
    const donorSpawnIntervalMs = Math.max(5500, Math.round(28000 / Math.max(1, simSpeed)));
    const donorEventTimer = setInterval(() => {
      const currEvent = selectedEventRef.current;
      const activeDonors = missionsRef.current.filter(
        (m) => m.kind === "donor_to_event" && m.status === "In Transit"
      ).length;
      if (!currEvent || activeDonors >= 3) return;

      const m = buildDonorCitizenMission(currEvent, bloodStocksRef.current, 0);
      setMissions((prev) => [m, ...prev.filter((x) => x.status === "In Transit").slice(0, 15)]);
      pushSimEvent(
        "donor",
        `♥ ${m.courierName} → ${m.toName}`,
        `Menuju Tenda Donor PMI (${m.cargoLabel})`,
        "pmi",
        m.vehicleType
      );
    }, donorSpawnIntervalMs);

    // Occasional organic Surabaya Traffic Incident ("Laka Lantas") + automatic 112 Ambulance rescue (quiet, no spam toast!)
    const accidentIntervalMs = Math.max(24000, Math.round(75000 / Math.max(1, simSpeed)));
    const accidentTimer = setInterval(() => {
      if (!activeIncidentRef.current && Math.random() < 0.72) {
        handleTriggerTrafficAccident(true);
      }
    }, accidentIntervalMs);

    return () => {
      clearInterval(spawnTimer);
      clearInterval(clinicalTimer);
      clearInterval(donorEventTimer);
      clearInterval(accidentTimer);
    };
  }, [
    simRunning,
    simSpeed,
    handleSpawnRandomNpc,
    handleDispatchBlood,
    handleReferPatient,
    handleTriggerTrafficAccident,
    pushSimEvent,
  ]);

  // Background Vehicle Travel Clock when user is viewing non-map tabs (vehicles never freeze!)
  useEffect(() => {
    if (!simRunning || activeTab === "map") return;
    const tickMs = 1000;
    const timer = setInterval(() => {
      const arrivedIds: string[] = [];
      setMissions((prev) =>
        prev.map((m) => {
          if (m.status !== "In Transit") return m;
          const simDurationMs = computeSimTravelDurationMs(m.distanceKm, m.realSpeedKmh, simSpeed);
          const nextP = Math.min(1, (m.initialProgress ?? 0) + tickMs / simDurationMs);
          if (nextP >= 1) {
            arrivedIds.push(m.id);
          }
          return { ...m, initialProgress: nextP };
        })
      );
      arrivedIds.forEach((id) => handleMissionArrived(id));
    }, tickMs);
    return () => clearInterval(timer);
  }, [simRunning, simSpeed, activeTab, handleMissionArrived]);

  const isFullScreenMap = activeTab === "map";

  const allNavItems: Array<{
    id: DashboardTab;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutGrid;
    badge?: string;
    allowed: boolean;
  }> = [
    { id: "overview", label: "Overview", mobileLabel: "Overview", icon: LayoutGrid, allowed: true },
    {
      id: "register",
      label: "Registrasi Pasien",
      mobileLabel: "Daftar",
      icon: Ticket,
      allowed: activeUser.role !== "operator_pmi",
    },
    {
      id: "hospital",
      label: "Layanan Nakes",
      mobileLabel: "Nakes",
      icon: Building2,
      badge: activeIgdIcuCount > 0 ? String(activeIgdIcuCount) : undefined,
      allowed: canAccessNakesTab,
    },
    {
      id: "map",
      label: "Live Mapping RS",
      mobileLabel: "Peta RS",
      icon: MapIcon,
      badge: activeVehiclesSummary.total > 0 ? String(activeVehiclesSummary.total) : "3D",
      allowed: true,
    },
    {
      id: "pmi_ds",
      label: "PMI & Analitik",
      mobileLabel: "PMI",
      icon: Droplets,
      badge: activePharmacyCount > 0 ? String(activePharmacyCount) : undefined,
      allowed: canAccessPmiTab,
    },
  ];
  const navItems = allNavItems.filter((item) => item.allowed);

  const visibleCriticalAlerts = useMemo(
    () =>
      criticalAlerts.map((al) => ({
        ...al,
        actionTab:
          al.actionTab === "hospital" && !canAccessNakesTab
            ? "map"
            : al.actionTab === "pmi_ds" && !canAccessPmiTab
              ? "map"
              : al.actionTab,
      })),
    [criticalAlerts, canAccessNakesTab, canAccessPmiTab]
  );

  const activeLetterHospital = useMemo(() => {
    if (!activeLetter) return selectedHospital;
    return (
      facilities.find((f) => f.id === activeLetter.patient.hospitalId) ?? selectedHospital
    );
  }, [activeLetter, facilities, selectedHospital]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F8FD] flex flex-col items-center justify-center gap-3 text-sm font-semibold text-slate-500">
        <span className="w-8 h-8 rounded-full border-2 border-[#009EB8] border-t-transparent animate-spin" />
        <span>Memverifikasi sesi akun SuraMed...</span>
      </div>
    );
  }

  return (
    <div
      className={
        isFullScreenMap
          ? "h-[100dvh] w-full bg-[#0A1328] flex flex-col lg:flex-row overflow-hidden"
          : "min-h-[100dvh] w-full bg-[#F4F8FD] flex flex-col lg:flex-row overflow-x-hidden"
      }
    >
      {/* MOBILE COMPACT TOP BAR */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 flex items-center justify-between gap-2 shrink-0">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white flex items-center justify-center shadow-sm">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-sm tracking-tight text-slate-900">
              Sura<span className="text-[#009EB8]">Med</span>
            </span>
            <span className="block text-[9px] font-bold tracking-wider text-slate-400 uppercase">
              Surabaya Medical
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          {canUndo && undoStack.length > 0 && (
            <button
              onClick={handleUndo}
              title="Urungkan aksi terakhir"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{undoStack.length}</span>
            </button>
          )}

          <Link
            href="/login"
            onClick={() => {
              handleSignOut();
              void signOutSupabase();
            }}
            title="Keluar akun"
            className="p-2 rounded-lg text-rose-500 bg-rose-50 hover:bg-rose-100 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* DESKTOP LEFT LABELED SIDEBAR (Viewport-Locked + Scrollable Nav + Focused Keluar Footer) */}
      <aside className="hidden lg:flex lg:w-[240px] bg-white border-r border-slate-200/80 px-4 py-5 flex-col gap-4 shrink-0 z-20 sticky top-0 h-screen overflow-hidden">
        <div className="flex flex-col gap-5 w-full flex-1 min-h-0">
          <Link href="/" className="flex items-center gap-2.5 px-1 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00A8C8] to-[#0F4C81] text-white flex items-center justify-center shadow-card-sky group-hover:scale-105 transition">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-base tracking-tight text-[#0B3960]">
                Sura<span className="text-[#1B84F2]">Med</span>
              </span>
              <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Surabaya Medical
              </span>
            </div>
          </Link>

          <nav className="flex flex-col gap-1.5 flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  onMouseEnter={() => {
                    if (item.id === "map") void loadSandbox3DMap();
                    else if (item.id === "hospital") void loadHospitalOperationsPanel();
                  }}
                  onFocus={() => {
                    if (item.id === "map") void loadSandbox3DMap();
                    else if (item.id === "hospital") void loadHospitalOperationsPanel();
                  }}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-[#EEF6FF] text-[#0F4C81] shadow-2xs ring-1 ring-sky-200/80"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[#1B84F2]" : "text-slate-400"
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        isActive ? "bg-[#1B84F2] text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clean Sidebar Bottom Controls (Focused Only on Keluar — Zero Beranda Clutter) */}
        <div className="flex flex-col gap-2 pt-3.5 border-t border-slate-100 shrink-0">
          <div className="px-3 py-2 rounded-xl text-[11px] font-bold bg-emerald-50/75 text-emerald-700 border border-emerald-200/80 flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Layanan Aktif · Surabaya</span>
          </div>

          {canUndo && (
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/70 transition cursor-pointer disabled:opacity-40"
            >
              <span className="inline-flex items-center gap-2">
                <RotateCcw className="w-3.5 h-3.5" />
                Urungkan Aksi
              </span>
              <span className="font-mono">{undoStack.length}</span>
            </button>
          )}

          <Link
            href="/login"
            onClick={() => {
              handleSignOut();
              void signOutSupabase();
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      {isFullScreenMap ? (
        <main className="w-full h-[calc(100dvh-112px)] lg:h-screen lg:flex-1 min-w-0 overflow-hidden relative shrink-0">
          <Sandbox3DMap
            facilities={facilities}
            patients={patients}
            bloodStocks={bloodStocks}
            activeDonorEvent={selectedEvent}
            activeIncident={activeIncident}
            selectedRsId={selectedRsId}
            simRunning={simRunning}
            simSpeed={simSpeed}
            simClockMinutes={simClockMinutes}
            canControlSandbox={canControlSandbox}
            canOperateHospital={canOperateHospital}
            canOperatePmi={canOperatePmi}
            missions={missions}
            simEvents={simEvents}
            jammedEdgeIds={jammedEdgeIds}
            onSelectFacility={setSelectedRsId}
            onOpenHospitalClinical={handleOpenHospitalClinical}
            onDispatchBlood={(rsId, bt) => handleDispatchBlood(rsId, bt, 2, false)}
            onSpawnDonorNpc={handleSpawnDonorNpc}
            onActivateNextDonorEvent={handleActivateNextDonorEvent}
            onToggleSim={handleToggleSim}
            onChangeSimSpeed={setSimSpeed}
            onSetSimClockMinutes={setSimClockMinutes}
            onSpawnRandomNpc={() => handleSpawnRandomNpc(false)}
            onTriggerTrafficAccident={() => handleTriggerTrafficAccident(false)}
            onResetEmptySim={handleResetEmptySim}
            onLoadDemoSeed={handleLoadDemoSeed}
            onTriggerEmergency={handleTriggerEmergency}
            onToggleRoadJam={handleToggleRoadJam}
            onMissionArrived={handleMissionArrived}
            onMissionProgressSync={handleMissionProgressSync}
          />
        </main>
      ) : (
        <div className="flex-1 min-w-0 flex flex-col xl:flex-row pb-24 lg:pb-0">
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 space-y-5 sm:space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs sm:text-sm text-slate-500 font-semibold">
                    {getRoleGreeting(activeUser)}
                  </p>
                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">
                    {activeUser.roleLabel}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B3960] tracking-tight mt-0.5">
                  {activeTab === "overview" && "Ringkasan Layanan Surabaya"}
                  {activeTab === "register" && "Registrasi Pasien & Struk Antrean"}
                  {activeTab === "hospital" && "Layanan Nakes & Monitoring ICU"}
                  {activeTab === "pmi_ds" && "UDD PMI Surabaya & Analitik Sistem"}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                {showSearch && (
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari RS atau wilayah Surabaya..."
                    className="px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B84F2]/30 focus:border-[#1B84F2] w-40 sm:w-56 transition"
                  />
                )}
                {activeUser.role !== "operator_pmi" && (
                  <button
                    onClick={() => setActiveTab("register")}
                    title="Registrasi Pasien Baru"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200/80 text-xs font-bold text-[#0F4C81] hover:border-[#1B84F2]/50 hover:bg-[#EEF6FF] shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Registrasi</span>
                  </button>
                )}
                <button
                  onClick={() => setShowSearch((v) => !v)}
                  title="Cari Rumah Sakit Surabaya"
                  aria-label="Cari Rumah Sakit Surabaya"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#EEF6FF] text-[#0F4C81] hover:bg-[#DCEEFF] border border-sky-200/70 shadow-xs flex items-center justify-center transition cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </header>

            <div key={activeTab} className="animate-tab-enter">
              {activeTab === "overview" && (
                <OverviewPanel
                  treeStats={treeStats}
                  totalPmiBags={totalPmiBags}
                  hospitalsOnly={hospitalsOnly}
                  bloodStocks={bloodStocks}
                  canOperateHospital={canOperateHospital}
                  canAccessPmi={canAccessPmiTab}
                  onSwitchTab={setActiveTab}
                  onSelectHospital={setSelectedRsId}
                />
              )}

              {activeTab === "register" && activeUser.role !== "operator_pmi" && (
                <RegistrationPanel
                  facilities={facilities}
                  patients={patients}
                  selectedRsId={selectedRsId}
                  searchTerm={searchTerm}
                  canOperateHospital={canOperateHospital}
                  onSelectHospital={setSelectedRsId}
                  onRegisterPatient={handleRegisterPatient}
                  onGoToNakesDashboard={handleOpenHospitalClinical}
                  onGoTo3DMap={() => setActiveTab("map")}
                />
              )}

              {activeTab === "hospital" && canAccessNakesTab && (
                <HospitalOperationsPanel
                  facilities={facilities}
                  selectedHospital={selectedHospital}
                  patients={patients}
                  searchTerm={searchTerm}
                  canOperateHospital={canOperateHospital}
                  canOperatePmi={canOperatePmi}
                  canManageFacilities={canControlSandbox}
                  onSelectHospital={setSelectedRsId}
                  onAdmitToIcu={handleAdmitToIcu}
                  onMoveToPharmacy={handleMoveToPharmacy}
                  onToggleDischargeEligibility={handleToggleDischargeEligibility}
                  onCompleteDischarge={handleCompleteDischarge}
                  onReferPatient={(id) => handleReferPatient(id, true)}
                  onRequestBloodForPatient={handleRequestBloodForPatient}
                  onAddHospitalBloodCustom={handleAddHospitalBloodCustom}
                  onRequestHospitalBloodCustom={(rsId, bt, bags) =>
                    handleDispatchBlood(rsId, bt, bags, false)
                  }
                  onUpdateHospitalCapacity={handleUpdateHospitalCapacity}
                  onAddNewHospital={handleAddNewHospital}
                  onAddCarePathwayStep={handleAddCarePathwayStep}
                  onRemoveCarePathwayStep={handleRemoveCarePathwayStep}
                  onOpenLetter={handleOpenLetter}
                  onGoTo3DMap={() => setActiveTab("map")}
                />
              )}

              {activeTab === "pmi_ds" && canAccessPmiTab && (
                <div className="space-y-5">
                  <PmiPanel
                    bloodStocks={bloodStocks}
                    hospitalsOnly={hospitalsOnly}
                    activeDonorEvent={selectedEvent}
                    canOperatePmi={canOperatePmi}
                    onActivateNextDonorEvent={handleActivateNextDonorEvent}
                    onSpawnDonorNpc={handleSpawnDonorNpc}
                    onAddPmiBloodCustom={handleAddPmiBloodCustom}
                    onDispatchBlood={(rsId, bt, bags) => handleDispatchBlood(rsId, bt, bags, false)}
                    onGoTo3DMap={() => setActiveTab("map")}
                  />
                  <DsInspectorPanel
                    treeStats={treeStats}
                    lastRouteText={lastRouteText}
                    facilities={facilities}
                    cityGraph={cityGraph}
                    edgeCount={totalGraphEdges}
                    undoStack={undoStack}
                    donorEvents={donorEvents}
                    onUndoGlobal={handleUndo}
                  />
                </div>
              )}
            </div>
          </main>

          {activeTab === "overview" && (
            <RightSidebar
              activeUser={activeUser}
              donorEvents={donorEvents}
              selectedEventDay={selectedEventDay}
              selectedEvent={selectedEvent}
              activities={activities}
              undoStack={undoStack}
              criticalAlerts={visibleCriticalAlerts}
              canUndo={canUndo}
              canAccessPmi={canAccessPmiTab}
              canManageEvents={canOperatePmi}
              onSelectEventDay={setSelectedEventDay}
              onCycleDonorEvent={handleCycleDonorEvent}
              onAddDonorEvent={handleAddDonorEvent}
              onUndo={handleUndo}
              onSwitchTab={setActiveTab}
              onSignOut={handleSignOut}
            />
          )}
        </div>
      )}

      {/* CLEAN NON-COLLIDING FLOATING TOAST FEEDBACK */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-4 right-4 left-4 sm:left-auto z-50 max-w-sm bg-slate-900/95 backdrop-blur-md text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-slate-700/80 flex items-center justify-between gap-2.5 text-xs font-semibold animate-tab-enter">
          <span className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{toast.text}</span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {toast.actionLabel &&
              toast.onAction &&
              !(isFullScreenMap && toast.actionLabel === "Lihat Peta 3D") && (
                <button
                  onClick={() => {
                    toast.onAction?.();
                    setToast(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#1B84F2] hover:bg-[#136FD3] text-white text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
                >
                  {toast.actionLabel}
                </button>
              )}
            <button
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM TAB BAR */}
      <nav
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/96 backdrop-blur-md border-t border-slate-200/80 px-1.5 py-1.5 grid gap-1 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] ${
          navItems.length === 3
            ? "grid-cols-3"
            : navItems.length === 4
              ? "grid-cols-4"
              : "grid-cols-5"
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition cursor-pointer ${
                isActive ? "bg-[#EAF6FE] text-[#1A84BC]" : "text-slate-500"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-extrabold leading-none">{item.mobileLabel}</span>
              {item.badge && (
                <span
                  className={`absolute top-1 right-2 px-1 py-0.2 rounded-full text-[9px] font-extrabold ${
                    isActive ? "bg-[#2B9FD9] text-white" : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Printable Official Medical Document Modal */}
      <MedicalLetterModal
        patient={activeLetter?.patient ?? null}
        letterType={activeLetter?.type ?? "discharge"}
        hospital={activeLetterHospital}
        onClose={() => setActiveLetter(null)}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F8FD] flex items-center justify-center text-sm font-semibold text-slate-500">
          Memuat Dashboard SuraMed-Flow Surabaya...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Database,
  Droplets,
  HeartPulse,
  Home,
  LayoutGrid,
  LogOut,
  Map as MapIcon,
  Pause,
  Play,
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
  UserRole,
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
import { RightSidebar } from "@/components/dashboard/RightSidebar";
import {
  MedicalLetterModal,
  MedicalLetterType,
} from "@/components/dashboard/MedicalLetterModal";
import type { NewPatientPayload } from "@/components/dashboard/HospitalOperationsPanel";
import {
  computeRealTravelDurationMs,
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

function createInitialEnRouteNpcWave(facilitiesList: HospitalFacility[]): LiveDispatchMission[] {
  const wave: LiveDispatchMission[] = [];
  const staggeredProgress = [0.68, 0.52, 0.36, 0.22, 0.1];
  for (let i = 0; i < staggeredProgress.length; i++) {
    const m = buildRandomCitizenNpcMission(facilitiesList, {
      initialProgress: staggeredProgress[i],
      forceEmergency: i === 0,
    });
    if (m) wave.push(m);
  }
  return wave;
}

const SURABAYA_FACILITY_ID_SET = new Set(SURABAYA_FACILITIES.map((f) => f.id));

interface ToastBanner {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const roleFromQuery = searchParams.get("role") as UserRole | null;

  const [activeUser, setActiveUser] = useState<DemoAccount>(DEMO_ACCOUNTS[0]);
  const [isAuthSession, setIsAuthSession] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [simRunning, setSimRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState<SimSpeedMultiplier>(3);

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
  const [simEvents, setSimEvents] = useState<SimulationEventItem[]>([
    {
      id: "ev-init-1",
      kind: "citizen",
      vehicleType: "ambulance",
      title: "Simulasi Organik Surabaya Aktif (3x Real-Time)",
      detail: "13 RS mulai kosong (0 pasien) — 5 warga NPC sedang melaju menuju RS via jalan nyata",
      timestamp: "Live",
      targetFacilityId: "soetomo",
    },
  ]);
  const [lastRouteText, setLastRouteText] = useState<string>(
    "PMI Embong Ploso → RS Dr. Soetomo (2.3 km · 14 Node Surabaya)"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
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
      toastTimerRef.current = setTimeout(() => setToast(null), 4500);
    },
    []
  );

  // Spawn initial en-route Surabaya NPC wave strictly on client mount (0 SSR hydration mismatch!)
  useEffect(() => {
    setMissions(createInitialEnRouteNpcWave(SURABAYA_FACILITIES));
  }, []);

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      if (isSupabaseConfigured) {
        const authProfile = await fetchAuthenticatedProfile();
        if (active && authProfile) {
          setActiveUser(authProfile);
          setIsAuthSession(true);
          return;
        }
      }
      if (roleFromQuery) {
        const matched = DEMO_ACCOUNTS.find((a) => a.role === roleFromQuery);
        if (active && matched) {
          setActiveUser(matched);
          setIsAuthSession(false);
          return;
        }
      }
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("suramed_user");
        if (saved) {
          try {
            if (active) setActiveUser(JSON.parse(saved));
          } catch {
            // ignore malformed localStorage
          }
        }
      }
    };

    void loadSession();
    return () => {
      active = false;
    };
  }, [roleFromQuery]);

  // Connect Supabase PostgreSQL Realtime
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let mounted = true;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const syncFromSupabase = async () => {
      const snapshot = await fetchWorldSnapshot();
      if (!mounted || !snapshot) return;
      setDbConnected(true);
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

  const cityGraph = useMemo(() => {
    const g = new CustomWeightedGraph();
    SURABAYA_ROAD_SEGMENTS.forEach((seg) => {
      const traffic = jammedEdgeIds.includes(seg.id) ? 2.6 : 1.0;
      g.addEdge(seg.from, seg.to, seg.distanceKm, traffic);
    });
    return g;
  }, [jammedEdgeIds]);

  const treeStats = useMemo(() => {
    const lookup: Record<string, { freeBeds: number; totalBeds: number; igdWaiting: number }> = {};
    facilities.forEach((f) => {
      if (f.type === "RS") {
        lookup[f.id] = {
          freeBeds: f.icuFree,
          totalBeds: f.icuTotal,
          igdWaiting: f.igdQueueCount,
        };
      }
    });
    return aggregateRegionRecursive(SURABAYA_REGION_TREE, lookup);
  }, [facilities]);

  const totalPmiBags = useMemo(
    () => bloodStocks.reduce((acc, item) => acc + item.bags, 0),
    [bloodStocks]
  );

  const pmiONegBags = useMemo(
    () => bloodStocks.find((b) => b.type === "O-")?.bags ?? 0,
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
      ...acts.slice(0, 5),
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
    (targetRsId: string, bloodType: BloodStockItem["type"] = "O-") => {
      const currFacilities = facilitiesRef.current;
      const target = currFacilities.find((f) => f.id === targetRsId && f.type === "RS");
      if (!target) return;

      const prevStocks = bloodStocksRef.current;
      const currStockBags = prevStocks.find((b) => b.type === bloodType)?.bags ?? 0;
      if (currStockBags < 2) {
        showToast(`Stok Gol. ${bloodType} habis (${currStockBags} ktg) — daftar donor dulu!`);
        return;
      }

      const res = cityGraphRef.current.dijkstra("pmi", targetRsId);
      const routeNames = res.path
        .map((id) => currFacilities.find((f) => f.id === id)?.shortName ?? id)
        .join(" → ");
      setLastRouteText(`${routeNames} (${res.distanceKm} km · bobot ${res.cost})`);

      const prevBase = baseFacilitiesRef.current;
      const nextPmiBags = currStockBags - 2;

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
        cargoLabel: `2 Kantong ${bloodType} Darurat`,
        nodePath: res.path,
        routeCacheKey: res.path.join("->"),
        distanceKm: res.distanceKm,
        weightedCost: res.cost,
        realSpeedKmh,
        etaMinutes: Math.max(2, Math.round((res.distanceKm / realSpeedKmh) * 60)),
        startedAt: Date.now(),
        durationMs: realDurationMs,
        status: "In Transit",
      };

      setMissions((prev) => [newMission, ...prev.slice(0, 14)]);
      setSelectedRsId(targetRsId);
      void persistDispatchMission(newMission);
      pushSimEvent(
        "blood",
        `🩸 PMI → ${target.shortName} (2x ${bloodType})`,
        `Dijkstra ${res.distanceKm} km: ${routeNames}`,
        targetRsId,
        "pmi"
      );
      showToast(
        `Mobil PMI kirim 2x ${bloodType} → ${target.shortName} (${res.distanceKm} km)`,
        "Lihat Peta 3D",
        () => setActiveTab("map")
      );

      pushUndo(`Kirim 2x ${bloodType} ke ${target.shortName}`, () => {
        setBloodStocks(prevStocks);
        setBaseFacilities(prevBase);
      });

      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Kirim 2 Kantong ${bloodType} → ${target.shortName}`,
        subtitle: `Rute Dijkstra: ${routeNames}`,
        timestamp: "Baru saja",
        category: "PMI",
        structureUsed: "Graph Dijkstra",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo, pushSimEvent, showToast]
  );

  const handleRequestBloodForPatient = useCallback(
    (patient: PatientRecord, bloodType: BloodStockItem["type"]) => {
      const currStockBags = bloodStocksRef.current.find((b) => b.type === bloodType)?.bags ?? 0;
      if (currStockBags < 2) {
        showToast(`Stok Gol. ${bloodType} di PMI habis! Tambahkan via Donor dulu.`);
        return;
      }
      handleDispatchBlood(patient.hospitalId, bloodType);
      const updatedRec: PatientRecord = {
        ...patient,
        needsBlood: false,
        carePathway: [...patient.carePathway, `Permintaan Darah ${bloodType} PMI`],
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

  const handleRegisterDonor = useCallback(() => {
    const prevEvents = donorEventsRef.current;
    const prevStocks = bloodStocksRef.current;
    const currSelectedEvent = selectedEventRef.current;
    const nextRegCount = currSelectedEvent.registeredCount + 1;
    const nextONeg = (prevStocks.find((b) => b.type === "O-")?.bags ?? 7) + 3;

    setDonorEvents((curr) =>
      curr.map((ev) =>
        ev.id === currSelectedEvent.id ? { ...ev, registeredCount: nextRegCount } : ev
      )
    );
    setBloodStocks((curr) =>
      curr.map((b) =>
        b.type === "O-" ? { ...b, bags: nextONeg, critical: nextONeg < 10 } : b
      )
    );
    void persistDonorEventCount(currSelectedEvent.id, nextRegCount);
    void persistBloodStockUpdate("O-", nextONeg);
    pushUndo(`Daftar Donor di ${currSelectedEvent.title}`, () => {
      setDonorEvents(prevEvents);
      setBloodStocks(prevStocks);
    });
    showToast(`Berhasil daftar donor (+3 kantong O- ditambahkan ke PMI)`);
    const logEntry: ActivityHistoryItem = {
      id: `act-${Date.now()}`,
      title: `Pendonor Baru · ${currSelectedEvent.title}`,
      subtitle: "+3 kantong O- ditambahkan ke stok PMI",
      timestamp: "Baru saja",
      category: "PMI",
      structureUsed: "Circular LL",
    };
    setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
    void persistActivityLog(logEntry);
  }, [pushUndo, showToast]);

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

  // Fix Reset 0: preserves current Play/Pause state AND clears stale Undo Stack!
  const handleResetEmptySim = useCallback(() => {
    setPatients([]);
    setUndoStack([]);
    setBaseFacilities(SURABAYA_FACILITIES);
    setBloodStocks(PMI_BLOOD_STOCK);
    if (simRunningRef.current) {
      setMissions(createInitialEnRouteNpcWave(SURABAYA_FACILITIES));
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
        ? "Gelombang baru 5 warga NPC berangkat dari pemukiman Surabaya"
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
    handleDispatchBlood("soetomo", "O-");
    pushSimEvent(
      "emergency",
      "⚡ Lonjakan Darurat DBD Surabaya",
      "Ambulans 112 melaju ke IGD + Mobil Darah PMI kirim O- via Dijkstra",
      "soetomo",
      "ambulance"
    );
  }, [handleSpawnRandomNpc, handleDispatchBlood, pushSimEvent]);

  const handleMissionArrived = useCallback(
    (missionId: string) => {
      const arrived = missionsRef.current.find((m) => m.id === missionId);
      if (!arrived) return;

      setMissions((curr) => curr.filter((m) => m.id !== missionId));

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
        setBaseFacilities((curr) =>
          curr.map((f) =>
            f.id === arrived.toId ? { ...f, bloodStockBags: f.bloodStockBags + 2 } : f
          )
        );
        const destFac = facilitiesRef.current.find((f) => f.id === arrived.toId);
        if (destFac) void persistFacilityBloodBags(arrived.toId, destFac.bloodStockBags + 2);
        pushSimEvent(
          "arrival",
          `✓ Darah PMI Tiba di ${arrived.toName}`,
          `${arrived.cargoLabel} diterima (+2 kantong stok RS)`,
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
            ? "Bobot Graph kembali normal (1.0x)"
            : "Bobot naik 2.6x — Dijkstra mencari jalur alternatif Surabaya",
          seg?.to
        );
        return removing ? prev.filter((id) => id !== edgeId) : [...prev, edgeId];
      });
    },
    [pushSimEvent]
  );

  const handleToggleSim = useCallback(() => setSimRunning((v) => !v), []);
  const handleOpenHospitalClinical = useCallback((id: string) => {
    setSelectedRsId(id);
    setActiveTab("hospital");
  }, []);
  const handleOpenLetter = useCallback((patient: PatientRecord, type: MedicalLetterType) => {
    setActiveLetter({ patient, type });
  }, []);

  // --- AUTONOMOUS SURABAYA NPC ENGINE (Uses CustomPriorityQueue & Protects Manual Patients!) ---
  useEffect(() => {
    if (!simRunning) return;

    const spawnIntervalMs = Math.max(2200, Math.round(18000 / Math.max(1, simSpeed)));
    const spawnTimer = setInterval(() => {
      const activeCount = missionsRef.current.filter((m) => m.status === "In Transit").length;
      if (activeCount < 11) {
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
                handleDispatchBlood(rs.id, targetP.bloodType);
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

    return () => {
      clearInterval(spawnTimer);
      clearInterval(clinicalTimer);
    };
  }, [simRunning, simSpeed, handleSpawnRandomNpc, handleDispatchBlood, handleReferPatient]);

  const isFullScreenMap = activeTab === "map";

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutGrid;
    badge?: string;
  }> = [
    { id: "overview", label: "Overview", mobileLabel: "Overview", icon: LayoutGrid },
    { id: "register", label: "Registrasi Pasien", mobileLabel: "Daftar", icon: Ticket },
    {
      id: "hospital",
      label: "Dashboard Nakes",
      mobileLabel: "Nakes",
      icon: Building2,
      badge: activeIgdIcuCount > 0 ? String(activeIgdIcuCount) : undefined,
    },
    {
      id: "map",
      label: "Live 3D Surabaya",
      mobileLabel: "Peta 3D",
      icon: MapIcon,
      badge: activeVehiclesSummary.total > 0 ? String(activeVehiclesSummary.total) : "3D",
    },
    {
      id: "pmi_ds",
      label: "PMI & Lab SD",
      mobileLabel: "PMI/SD",
      icon: Droplets,
      badge: activePharmacyCount > 0 ? String(activePharmacyCount) : undefined,
    },
  ];

  const activeLetterHospital = useMemo(() => {
    if (!activeLetter) return selectedHospital;
    return (
      facilities.find((f) => f.id === activeLetter.patient.hospitalId) ?? selectedHospital
    );
  }, [activeLetter, facilities, selectedHospital]);

  const dbBadgeLabel = isAuthSession
    ? "PostgreSQL Auth Sync"
    : dbConnected
      ? "Supabase Live (Demo)"
      : "Sandbox Lokal";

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
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#52C4EB] to-[#2B9FD9] text-white flex items-center justify-center shadow-sm">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-sm tracking-tight text-slate-900">
              Sura<span className="text-[#2B9FD9]">Med</span>
            </span>
            <span className="block text-[9px] font-bold tracking-wider text-slate-400 uppercase">
              Surabaya 3D
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          {canControlSandbox ? (
            <button
              onClick={handleToggleSim}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                simRunning
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}
            >
              {simRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {simRunning ? `${simSpeed}x` : "Pause"}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
              <ShieldCheck className="w-3 h-3" />
              Pantau
            </span>
          )}

          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo (Stack LIFO)"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold bg-slate-50 text-slate-700 border border-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{undoStack.length}</span>
          </button>

          <Link
            href="/login"
            onClick={() => void signOutSupabase()}
            title="Ganti Role"
            className="p-2 rounded-lg text-rose-500 bg-rose-50 hover:bg-rose-100 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* DESKTOP LEFT LABELED SIDEBAR (Widened to 240px so ZERO nav text truncates!) */}
      <aside className="hidden lg:flex lg:w-[240px] bg-white border-r border-slate-200/80 px-4 py-5 flex-col justify-between gap-4 shrink-0 z-20 sticky top-0 h-screen">
        <div className="flex flex-col gap-5 w-full">
          <Link href="/" className="flex items-center gap-2.5 px-1 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#52C4EB] to-[#2B9FD9] text-white flex items-center justify-center shadow-card-sky group-hover:scale-105 transition">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                Sura<span className="text-[#2B9FD9]">Med</span>
              </span>
              <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                13 RS · Surabaya
              </span>
            </div>
          </Link>

          <nav className="flex flex-col gap-1.5">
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
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-[#EAF6FE] text-[#1A84BC] shadow-sm ring-1 ring-sky-200/80"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                        isActive ? "bg-[#2B9FD9] text-white" : "bg-slate-100 text-slate-500"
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

        {/* Sidebar Bottom Controls */}
        <div className="flex flex-col gap-2 pt-4 border-t border-slate-100">
          {canControlSandbox ? (
            <button
              onClick={handleToggleSim}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-extrabold border transition cursor-pointer ${
                simRunning
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {simRunning ? "Auto-NPC Live" : "NPC Dijeda"}
              </span>
              <span className="font-mono">{simSpeed}x</span>
            </button>
          ) : (
            <div className="px-3 py-2 rounded-xl text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Mode Pantau
              </span>
              <span className="font-mono">{simSpeed}x</span>
            </div>
          )}

          <div
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
              isAuthSession
                ? "bg-emerald-50/80 text-emerald-700 border-emerald-200"
                : dbConnected
                  ? "bg-sky-50/80 text-sky-700 border-sky-200"
                  : "bg-amber-50/80 text-amber-700 border-amber-200"
            }`}
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{dbBadgeLabel}</span>
          </div>

          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/70 transition cursor-pointer disabled:opacity-40"
          >
            <span className="inline-flex items-center gap-2">
              <RotateCcw className="w-3.5 h-3.5" />
              Undo (Stack)
            </span>
            <span className="font-mono">{undoStack.length}</span>
          </button>

          <div className="flex items-center gap-1.5 pt-0.5">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition"
            >
              <Home className="w-3.5 h-3.5" />
              Beranda
            </Link>
            <Link
              href="/login"
              onClick={() => void signOutSupabase()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Role
            </Link>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      {isFullScreenMap ? (
        <main className="w-full h-[calc(100dvh-112px)] lg:h-screen lg:flex-1 min-w-0 overflow-hidden relative shrink-0">
          <Sandbox3DMap
            facilities={facilities}
            patients={patients}
            selectedRsId={selectedRsId}
            pmiONegBags={pmiONegBags}
            simRunning={simRunning}
            simSpeed={simSpeed}
            canControlSandbox={canControlSandbox}
            canOperatePmi={canOperatePmi}
            missions={missions}
            simEvents={simEvents}
            jammedEdgeIds={jammedEdgeIds}
            onSelectFacility={setSelectedRsId}
            onOpenHospitalClinical={handleOpenHospitalClinical}
            onDispatchBlood={handleDispatchBlood}
            onToggleSim={handleToggleSim}
            onChangeSimSpeed={setSimSpeed}
            onSpawnRandomNpc={() => handleSpawnRandomNpc(false)}
            onResetEmptySim={handleResetEmptySim}
            onLoadDemoSeed={handleLoadDemoSeed}
            onTriggerEmergency={handleTriggerEmergency}
            onToggleRoadJam={handleToggleRoadJam}
            onMissionArrived={handleMissionArrived}
          />
        </main>
      ) : (
        <div className="flex-1 min-w-0 flex flex-col xl:flex-row pb-24 lg:pb-0">
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 space-y-5 sm:space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Halo {activeUser.name},
                  </p>
                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">
                    {activeUser.roleLabel}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  {activeTab === "overview" && "Command Center Kota Surabaya"}
                  {activeTab === "register" && "Registrasi Pasien & Struk Antrean"}
                  {activeTab === "hospital" && "Dashboard Nakes — Triase, Bed & Monitoring"}
                  {activeTab === "pmi_ds" && "UDD PMI, Donor & Lab 6 Struktur Data"}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                {showSearch && (
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari RS / Wilayah SBY..."
                    className="px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-300 w-40 sm:w-56"
                  />
                )}
                <button
                  onClick={() => setActiveTab("register")}
                  title="Registrasi Pasien Baru"
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full bg-white border border-slate-200/80 text-xs font-bold text-slate-700 hover:border-sky-300 hover:text-[#2B9FD9] shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Registrasi</span>
                </button>
                <button
                  onClick={() => setShowSearch((v) => !v)}
                  title="Cari Rumah Sakit Surabaya"
                  aria-label="Cari Rumah Sakit Surabaya"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#B9E2F8] text-[#1A84BC] hover:bg-[#9FD8F6] shadow-sm flex items-center justify-center transition cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </header>

            {activeTab === "overview" && (
              <OverviewPanel
                simRunning={simRunning}
                simSpeed={simSpeed}
                activeVehicles={activeVehiclesSummary}
                totalPatientsCount={patients.length}
                canControlSandbox={canControlSandbox}
                treeStats={treeStats}
                totalPmiBags={totalPmiBags}
                hospitalsOnly={hospitalsOnly}
                bloodStocks={bloodStocks}
                onToggleSim={handleToggleSim}
                onChangeSimSpeed={setSimSpeed}
                onResetEmptySim={handleResetEmptySim}
                onLoadDemoSeed={handleLoadDemoSeed}
                onSwitchTab={setActiveTab}
                onSelectHospital={setSelectedRsId}
              />
            )}

            {activeTab === "register" && (
              <RegistrationPanel
                facilities={facilities}
                patients={patients}
                selectedRsId={selectedRsId}
                searchTerm={searchTerm}
                onSelectHospital={setSelectedRsId}
                onRegisterPatient={handleRegisterPatient}
                onGoToNakesDashboard={handleOpenHospitalClinical}
              />
            )}

            {activeTab === "hospital" && (
              <HospitalOperationsPanel
                facilities={facilities}
                selectedHospital={selectedHospital}
                patients={patients}
                searchTerm={searchTerm}
                canOperateHospital={canOperateHospital}
                canOperatePmi={canOperatePmi}
                onSelectHospital={setSelectedRsId}
                onAdmitToIcu={handleAdmitToIcu}
                onMoveToPharmacy={handleMoveToPharmacy}
                onToggleDischargeEligibility={handleToggleDischargeEligibility}
                onCompleteDischarge={handleCompleteDischarge}
                onReferPatient={(id) => handleReferPatient(id, true)}
                onRequestBloodForPatient={handleRequestBloodForPatient}
                onAddCarePathwayStep={handleAddCarePathwayStep}
                onRemoveCarePathwayStep={handleRemoveCarePathwayStep}
                onOpenLetter={handleOpenLetter}
                onGoTo3DMap={() => setActiveTab("map")}
              />
            )}

            {activeTab === "pmi_ds" && (
              <div className="space-y-5">
                <PmiPanel
                  bloodStocks={bloodStocks}
                  hospitalsOnly={hospitalsOnly}
                  canOperatePmi={canOperatePmi}
                  onRegisterDonor={handleRegisterDonor}
                  onDispatchBlood={handleDispatchBlood}
                  onGoTo3DMap={() => setActiveTab("map")}
                />
                <DsInspectorPanel
                  treeStats={treeStats}
                  lastRouteText={lastRouteText}
                  facilities={facilities}
                  cityGraph={cityGraph}
                  edgeCount={SURABAYA_ROAD_SEGMENTS.length}
                  undoStack={undoStack}
                  donorEvents={donorEvents}
                  onUndoGlobal={handleUndo}
                />
              </div>
            )}
          </main>

          {activeTab === "overview" && (
            <RightSidebar
              activeUser={activeUser}
              donorEvents={donorEvents}
              selectedEventDay={selectedEventDay}
              selectedEvent={selectedEvent}
              activities={activities}
              undoStack={undoStack}
              criticalAlerts={criticalAlerts}
              onSelectEventDay={setSelectedEventDay}
              onCycleDonorEvent={handleCycleDonorEvent}
              onRegisterDonor={handleRegisterDonor}
              onUndo={handleUndo}
              onSwitchTab={setActiveTab}
            />
          )}
        </div>
      )}

      {/* FLOATING TOAST FEEDBACK */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto z-50 max-w-md bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center justify-between gap-3 text-xs font-bold">
          <span className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{toast.text}</span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {toast.actionLabel && toast.onAction && (
              <button
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#2B9FD9] text-white text-[11px] font-extrabold cursor-pointer"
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
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/96 backdrop-blur-md border-t border-slate-200/80 px-1.5 py-1.5 grid grid-cols-5 gap-1 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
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

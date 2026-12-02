"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  Database,
  Droplets,
  HeartPulse,
  Home,
  LayoutGrid,
  LogOut,
  Map as MapIcon,
  Plus,
  RotateCcw,
  Search,
  Ticket,
} from "lucide-react";
import {
  aggregateRegionRecursive,
  CustomStack,
  CustomWeightedGraph,
} from "@/core/structures";
import {
  ActivityHistoryItem,
  BloodStockItem,
  DEMO_ACCOUNTS,
  DemoAccount,
  HospitalFacility,
  INITIAL_ACTIVITY_LOG,
  PMI_BLOOD_STOCK,
  PMI_DONOR_EVENTS,
  SURABAYA_FACILITIES,
  SURABAYA_REGION_TREE,
  UserRole,
} from "@/data/surabayaSeed";
import { INITIAL_PATIENTS, PatientRecord } from "@/data/patientRecords";
import { SURABAYA_ROAD_SEGMENTS } from "@/data/surabayaRoadGeometry";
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
  DashboardTab,
  LiveDispatchMission,
  SimulationEventItem,
  UndoEntry,
} from "@/components/dashboard/types";

const loadSandbox3DMap = () => import("@/components/dashboard/Sandbox3DMap");
const loadHospitalOperationsPanel = () =>
  import("@/components/dashboard/HospitalOperationsPanel");

const Sandbox3DMap = dynamic(
  () => loadSandbox3DMap().then((m) => m.Sandbox3DMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[calc(100vh-68px)] lg:h-screen bg-[#E9EEF4] flex flex-col items-center justify-center gap-3 text-sm font-bold text-slate-600">
        <span className="w-9 h-9 rounded-full border-2 border-[#2B9FD9] border-t-transparent animate-spin" />
        <span>Memuat Peta 3D Real Surabaya (MapLibre WebGL)...</span>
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

const INITIAL_MISSIONS: LiveDispatchMission[] = [
  {
    id: "m-init-1",
    code: "PMI-AMB-01",
    courierName: "Kurir Darah PMI #01",
    kind: "blood",
    fromId: "pmi",
    toId: "soetomo",
    fromName: "PMI Embong Ploso",
    toName: "RS Dr. Soetomo",
    cargoLabel: "2 Kantong O- Darurat",
    nodePath: ["pmi", "soetomo"],
    distanceKm: 2.6,
    weightedCost: 2.6,
    etaMinutes: 5,
    startedAt: Date.now() - 3500,
    durationMs: 14000,
    status: "In Transit",
  },
  {
    id: "m-init-2",
    code: "RS-RJK-02",
    courierName: "Ambulans Rujukan Tol Sumo",
    kind: "referral",
    fromId: "mojokerto",
    toId: "ramelan",
    fromName: "RSUD Mojokerto",
    toName: "RSAL Ramelan",
    cargoLabel: "Rujukan Trauma Tol Sumo",
    nodePath: ["mojokerto", "ramelan"],
    distanceKm: 48.5,
    weightedCost: 53.35,
    etaMinutes: 36,
    startedAt: Date.now() - 2500,
    durationMs: 22000,
    status: "In Transit",
  },
  {
    id: "m-init-3",
    code: "PMI-REG-03",
    courierName: "Kurir Regional PMI → Malang",
    kind: "blood",
    fromId: "pmi",
    toId: "malang",
    fromName: "PMI Embong Ploso",
    toName: "RSSA Malang",
    cargoLabel: "2 Kantong O- via Tol Malang",
    nodePath: ["pmi", "ramelan", "jemursari", "malang"],
    distanceKm: 94.1,
    weightedCost: 107.54,
    etaMinutes: 64,
    startedAt: Date.now() - 1800,
    durationMs: 28000,
    status: "In Transit",
  },
];

const INITIAL_SIM_EVENTS: SimulationEventItem[] = [
  {
    id: "ev-sim-1",
    kind: "blood",
    title: "PMI → RS Dr. Soetomo (2x O-)",
    detail: "Kurir #01 melaju via Jl. Embong Ploso–Moestopo (2.6 km)",
    timestamp: "Live",
    targetFacilityId: "soetomo",
  },
  {
    id: "ev-sim-2",
    kind: "referral",
    title: "Rujukan Tol Sumo · Mojokerto → Ramelan",
    detail: "Ambulans ICU dari RSUD Mojokerto menuju Surabaya (48.5 km)",
    timestamp: "Live",
    targetFacilityId: "mojokerto",
  },
  {
    id: "ev-sim-3",
    kind: "blood",
    title: "Suplai Regional · PMI → RSSA Malang",
    detail: "Distribusi O- via Tol Surabaya–Malang (Dijkstra 94.1 km)",
    timestamp: "Live",
    targetFacilityId: "malang",
  },
];

function DashboardContent() {
  const searchParams = useSearchParams();
  const roleFromQuery = searchParams.get("role") as UserRole | null;

  const [activeUser, setActiveUser] = useState<DemoAccount>(DEMO_ACCOUNTS[0]);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [simRunning, setSimRunning] = useState(false);

  const [baseFacilities, setBaseFacilities] = useState<HospitalFacility[]>(SURABAYA_FACILITIES);
  const [patients, setPatients] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [selectedRsId, setSelectedRsId] = useState<string>("soetomo");
  const [bloodStocks, setBloodStocks] = useState<BloodStockItem[]>(PMI_BLOOD_STOCK);
  const [donorEvents, setDonorEvents] = useState(PMI_DONOR_EVENTS);
  const [selectedEventDay, setSelectedEventDay] = useState<number>(18);
  const [activities, setActivities] = useState<ActivityHistoryItem[]>(INITIAL_ACTIVITY_LOG);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [jammedEdgeIds, setJammedEdgeIds] = useState<string[]>(["soetomo-premier"]);
  const [missions, setMissions] = useState<LiveDispatchMission[]>(INITIAL_MISSIONS);
  const [simEvents, setSimEvents] = useState<SimulationEventItem[]>(INITIAL_SIM_EVENTS);
  const [lastRouteText, setLastRouteText] = useState<string>(
    "PMI Embong Ploso → RS Dr. Soetomo (2.6 bobot)"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [activeLetter, setActiveLetter] = useState<{
    patient: PatientRecord;
    type: MedicalLetterType;
  } | null>(null);

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      if (isSupabaseConfigured) {
        const authProfile = await fetchAuthenticatedProfile();
        if (active && authProfile) {
          setActiveUser(authProfile);
          return;
        }
      }
      if (roleFromQuery) {
        const matched = DEMO_ACCOUNTS.find((a) => a.role === roleFromQuery);
        if (active && matched) {
          setActiveUser(matched);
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

  // Hydrate live PostgreSQL state & subscribe to Multi-User Supabase Realtime
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let mounted = true;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const syncFromSupabase = async () => {
      const snapshot = await fetchWorldSnapshot();
      if (!mounted || !snapshot) return;
      setDbConnected(true);
      if (snapshot.patients.length > 0) {
        setPatients((prev) => {
          const remoteIds = new Set(snapshot.patients.map((p) => p.id));
          const localPending = prev.filter(
            (p) => !remoteIds.has(p.id) && p.admittedAt === "Baru saja"
          );
          return [...localPending, ...snapshot.patients];
        });
      }
      if (snapshot.bloodStocks.length > 0) setBloodStocks(snapshot.bloodStocks);
      if (snapshot.donorEvents.length > 0) setDonorEvents(snapshot.donorEvents);
      if (snapshot.missions.length > 0) setMissions(snapshot.missions);
      if (snapshot.activities.length > 0) setActivities(snapshot.activities);
      if (Object.keys(snapshot.facilityBloodBags).length > 0) {
        setBaseFacilities((prev) => mergeFacilityBloodBags(prev, snapshot.facilityBloodBags));
      }
    };

    void syncFromSupabase();

    const unsubscribe = subscribeToWorldRealtime(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void syncFromSupabase();
      }, 250);
    });

    return () => {
      mounted = false;
      if (debounceTimer) clearTimeout(debounceTimer);
      unsubscribe?.();
    };
  }, []);

  // Synchronize live facility counts directly from actual PatientRecord[] state in O(P + F)!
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
        icuFree <= 1 || fac.bloodStockBags <= 4 || hasCritical
          ? "kritis"
          : igdCount >= 2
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

  const hospitalsOnly = useMemo(
    () =>
      facilities.filter(
        (f) =>
          f.type === "RS" &&
          (searchTerm.trim() === "" ||
            f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            f.district.toLowerCase().includes(searchTerm.toLowerCase()))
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

  const patientsRef = useRef(patients);
  const facilitiesRef = useRef(facilities);
  const baseFacilitiesRef = useRef(baseFacilities);
  const bloodStocksRef = useRef(bloodStocks);
  const donorEventsRef = useRef(donorEvents);
  const selectedEventRef = useRef(selectedEvent);
  const cityGraphRef = useRef(cityGraph);
  const undoStackRef = useRef(undoStack);

  patientsRef.current = patients;
  facilitiesRef.current = facilities;
  baseFacilitiesRef.current = baseFacilities;
  bloodStocksRef.current = bloodStocks;
  donorEventsRef.current = donorEvents;
  selectedEventRef.current = selectedEvent;
  cityGraphRef.current = cityGraph;
  undoStackRef.current = undoStack;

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
      targetFacilityId?: string
    ) => {
      const nowStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setSimEvents((prev) => [
        {
          id: `se-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          kind,
          title,
          detail,
          timestamp: nowStr,
          targetFacilityId,
        },
        ...prev.slice(0, 7),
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
  }, []);

  // --- REAL-LIFE PATIENT OPERATIONS ---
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
        vitals: { bp: payload.bp, hr: payload.triage === "Merah" ? 114 : 88, spo2: payload.spo2, temp: 37.8 },
        doctorName: "dr. Hendra Wijaya, Sp.PD",
        needsBlood: payload.needsBlood,
        dischargeEligible: payload.triage === "Hijau",
        prescription: ["Infus Ringer Laktat 500ml", "Observasi Klinis IGD"],
        carePathway: ["Registrasi IGD", `Triase ${payload.triage}`],
        admittedAt: "Baru saja",
      };

      const prevPatients = patientsRef.current;
      setPatients((curr) => [newRec, ...curr]);
      void persistPatientUpsert(newRec);
      pushUndo(`Registrasi ${newRec.name} ke IGD ${targetRs.shortName}`, () =>
        setPatients(prevPatients)
      );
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
    [pushUndo]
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
      const updatedRec: PatientRecord = {
        ...target,
        stage: "ICU",
        bedCode,
        carePathway: [...target.carePathway, `Masuk ${bedCode}`],
      };

      setPatients((curr) => curr.map((p) => (p.id === patientId ? updatedRec : p)));
      void persistPatientUpsert(updatedRec);
      pushUndo(`Masuk ${bedCode}: ${target.name}`, () => setPatients(prevPatients));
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
    [pushUndo]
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
    [pushUndo]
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

      const res = cityGraphRef.current.dijkstra("pmi", targetRsId);
      const routeNames = res.path
        .map((id) => currFacilities.find((f) => f.id === id)?.shortName ?? id)
        .join(" → ");
      setLastRouteText(`${routeNames} (${res.cost} bobot)`);

      const prevStocks = bloodStocksRef.current;
      const prevBase = baseFacilitiesRef.current;
      const nextPmiBags = Math.max(
        0,
        (prevStocks.find((b) => b.type === bloodType)?.bags ?? 0) - 2
      );
      const nextRsBags = target.bloodStockBags + 2;

      setBloodStocks((curr) =>
        curr.map((b) => (b.type === bloodType ? { ...b, bags: nextPmiBags } : b))
      );
      setBaseFacilities((curr) =>
        curr.map((f) => (f.id === targetRsId ? { ...f, bloodStockBags: nextRsBags } : f))
      );
      void persistBloodStockUpdate(bloodType, nextPmiBags);
      void persistFacilityBloodBags(targetRsId, nextRsBags);

      const newMission: LiveDispatchMission = {
        id: `m-${Date.now()}`,
        code: `PMI-AMB-0${Math.floor(Math.random() * 7) + 3}`,
        courierName: "Kurir Darah PMI",
        kind: "blood",
        fromId: "pmi",
        toId: targetRsId,
        fromName: "PMI Embong Ploso",
        toName: target.shortName,
        cargoLabel: `2 Kantong ${bloodType} Darurat`,
        nodePath: res.path,
        distanceKm: res.distanceKm,
        weightedCost: res.cost,
        etaMinutes: Math.max(3, Math.round(res.cost * 1.6)),
        startedAt: Date.now(),
        durationMs: Math.max(9000, Math.round(res.cost * 2400)),
        status: "In Transit",
      };

      setMissions((prev) => [newMission, ...prev.slice(0, 3)]);
      setSelectedRsId(targetRsId);
      void persistDispatchMission(newMission);
      pushSimEvent(
        "blood",
        `Kirim 2x ${bloodType} → ${target.shortName}`,
        `Dijkstra (${res.distanceKm} km): ${routeNames}`,
        targetRsId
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
    [pushUndo]
  );

  const handleRequestBloodForPatient = useCallback(
    (patient: PatientRecord, bloodType: BloodStockItem["type"]) => {
      handleDispatchBlood(patient.hospitalId, bloodType);
      const updatedRec: PatientRecord = {
        ...patient,
        needsBlood: false,
        carePathway: [...patient.carePathway, `Suplai Darah ${bloodType} PMI`],
      };
      setPatients((curr) => curr.map((p) => (p.id === patient.id ? updatedRec : p)));
      void persistPatientUpsert(updatedRec);
    },
    [handleDispatchBlood]
  );

  const handleReferPatient = useCallback(
    (patientId: string) => {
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

      if (!best) return;
      const chosen = best as {
        target: HospitalFacility;
        path: string[];
        cost: number;
        distanceKm: number;
      };

      const routeNames = chosen.path
        .map((id) => currFacilities.find((f) => f.id === id)?.shortName ?? id)
        .join(" → ");
      setLastRouteText(`Rujukan: ${routeNames} (${chosen.cost} bobot)`);

      const updatedPatient: PatientRecord = {
        ...patient,
        stage: "Dirujuk",
        bedCode: undefined,
        referredToHospitalId: chosen.target.id,
        referredToHospitalName: chosen.target.name,
        referralRoute: `${routeNames} (${chosen.distanceKm} km)`,
        carePathway: [...patient.carePathway, `Surat Rujukan → ${chosen.target.shortName}`],
      };

      setPatients((curr) => curr.map((p) => (p.id === patientId ? updatedPatient : p)));
      void persistPatientUpsert(updatedPatient);
      pushUndo(`Rujuk ${patient.name} ke ${chosen.target.shortName}`, () =>
        setPatients(prevPatients)
      );

      const referralMission: LiveDispatchMission = {
        id: `ref-${Date.now()}`,
        code: `RS-RJK-0${Math.floor(Math.random() * 8) + 2}`,
        courierName: `Ambulans Rujukan (${patient.name})`,
        kind: "referral",
        fromId: origin.id,
        toId: chosen.target.id,
        fromName: origin.shortName,
        toName: chosen.target.shortName,
        cargoLabel: `Surat Rujukan ICU`,
        nodePath: chosen.path,
        distanceKm: chosen.distanceKm,
        weightedCost: chosen.cost,
        etaMinutes: Math.max(4, Math.round(chosen.cost * 1.5)),
        startedAt: Date.now(),
        durationMs: Math.max(9500, Math.round(chosen.cost * 2300)),
        status: "In Transit",
      };

      setMissions((prev) => [referralMission, ...prev.slice(0, 3)]);
      void persistDispatchMission(referralMission);
      setActiveLetter({ patient: updatedPatient, type: "referral" });
      pushSimEvent(
        "referral",
        `Rujukan ${patient.name} → ${chosen.target.shortName}`,
        `Dijkstra (${chosen.distanceKm} km): ${routeNames}`,
        chosen.target.id
      );
      const logEntry: ActivityHistoryItem = {
        id: `act-${Date.now()}`,
        title: `Surat Rujukan · ${patient.name}`,
        subtitle: `${origin.shortName} → ${chosen.target.shortName}`,
        timestamp: "Baru saja",
        category: "Rujukan",
        structureUsed: "Graph Dijkstra",
      };
      setActivities((prev) => [logEntry, ...prev.slice(0, 5)]);
      void persistActivityLog(logEntry);
    },
    [pushUndo]
  );

  const handleRegisterDonor = useCallback(() => {
    const prevEvents = donorEventsRef.current;
    const prevStocks = bloodStocksRef.current;
    const currSelectedEvent = selectedEventRef.current;
    const nextRegCount = currSelectedEvent.registeredCount + 1;
    const nextONeg = (prevStocks.find((b) => b.type === "O-")?.bags ?? 6) + 3;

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
  }, [pushUndo]);

  const handleTriggerEmergency = useCallback(() => {
    handleRegisterPatient("soetomo", {
      name: `Pasien DBD-${Math.floor(10 + Math.random() * 89)}`,
      age: 35,
      gender: "L",
      bloodType: "O-",
      triage: "Merah",
      complaint: "Demam berdarah syok, trombosit turun drastis",
      diagnosis: "DBD Grade III (Lonjakan Sintetis)",
      bp: "86/55",
      spo2: 91,
      needsBlood: true,
    });
    handleDispatchBlood("soetomo", "O-");
    pushSimEvent(
      "emergency",
      "Lonjakan DBD · IGD Dr. Soetomo",
      "Pasien Triase Merah masuk Priority Queue + Request Darah O- PMI",
      "soetomo"
    );
  }, [handleRegisterPatient, handleDispatchBlood, pushSimEvent]);

  const handleMissionArrived = useCallback(
    (missionId: string) => {
      setMissions((curr) =>
        curr.map((m) => (m.id === missionId ? { ...m, status: "Tiba di Tujuan" } : m))
      );
      const arrived = missions.find((m) => m.id === missionId);
      if (arrived) {
        pushSimEvent(
          "arrival",
          `Tiba: ${arrived.courierName}`,
          `${arrived.cargoLabel} diterima di ${arrived.toName}`,
          arrived.toId
        );
      }
    },
    [missions, pushSimEvent]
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
            : "Bobot naik 2.6x — Dijkstra mencari jalur alternatif",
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

  // Synthetic Sandbox Loop
  useEffect(() => {
    if (!simRunning) return;
    const names = ["Fajar Nugroho", "Dewi Lestari", "Yusuf Hidayat", "Putri Ayu", "Rendra Malik"];
    const rsIds = ["soetomo", "rsua", "ramelan", "jemursari", "premier", "husada"];
    const timer = setInterval(() => {
      const rsId = rsIds[Math.floor(Math.random() * rsIds.length)];
      const name = names[Math.floor(Math.random() * names.length)];
      const triage: "Merah" | "Kuning" = Math.random() < 0.4 ? "Merah" : "Kuning";
      const rec: PatientRecord = {
        id: `RM-${Math.floor(3000 + Math.random() * 900)}`,
        name: `${name} (Sim)`,
        age: Math.floor(20 + Math.random() * 45),
        gender: Math.random() > 0.5 ? "L" : "P",
        nikMasked: `3578••••••••${Math.floor(1000 + Math.random() * 8999)}`,
        bloodType: triage === "Merah" ? "O-" : "A+",
        hospitalId: rsId,
        triage,
        priorityRank: triage === "Merah" ? 1 : 2,
        stage: "IGD",
        complaint: "Kasus darurat sintetis sandbox",
        diagnosis: triage === "Merah" ? "DBD Syok (Simulasi)" : "Observasi Akut (Simulasi)",
        vitals: { bp: triage === "Merah" ? "90/60" : "122/78", hr: 104, spo2: 94, temp: 38.4 },
        doctorName: "dr. Jaga IGD",
        needsBlood: triage === "Merah",
        dischargeEligible: false,
        prescription: ["Infus RL 500ml", "Monitor Tanda Vital"],
        carePathway: ["Registrasi IGD (Auto)", `Triase ${triage}`],
        admittedAt: "Live",
      };
      setPatients((curr) => [rec, ...curr.slice(0, 28)]);
    }, 5000);
    return () => clearInterval(timer);
  }, [simRunning]);

  const canControlSandbox = activeUser.role === "super_admin";
  const canOperateHospital = activeUser.role === "super_admin" || activeUser.role === "operator_rs";
  const canOperatePmi = activeUser.role === "super_admin" || activeUser.role === "operator_pmi";
  const isFullScreenMap = activeTab === "map";

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    icon: typeof LayoutGrid;
    badge?: string;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "register", label: "Registrasi Pasien", icon: Ticket },
    {
      id: "hospital",
      label: "Dashboard Nakes",
      icon: Building2,
      badge: String(activeIgdIcuCount),
    },
    { id: "map", label: "Live 3D Sandbox", icon: MapIcon, badge: "3D" },
    {
      id: "pmi_ds",
      label: "PMI & Struktur Data",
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

  return (
    <div className="min-h-screen w-full bg-[#F4F8FD] flex flex-col lg:flex-row overflow-x-hidden">
      {/* LEFT LABELED NAVIGATION SIDEBAR (Clean, Spacious, Zero Guessing!) */}
      <aside className="bg-white lg:w-[216px] border-b lg:border-b-0 lg:border-r border-slate-200/80 px-3.5 py-3.5 lg:py-5 flex lg:flex-col justify-between gap-4 shrink-0 z-20">
        <div className="flex lg:flex-col items-center lg:items-stretch justify-between gap-4 w-full">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 px-1 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#52C4EB] to-[#2B9FD9] text-white flex items-center justify-center shadow-card-sky group-hover:scale-105 transition">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-base tracking-tight text-slate-900">
                Sura<span className="text-[#2B9FD9]">Med</span>
              </span>
              <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                SDG 3 · Surabaya
              </span>
            </div>
          </Link>

          {/* Navigation Menu with Clear Labels & Live Badges */}
          <nav className="flex lg:flex-col items-center lg:items-stretch gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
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
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-[#EAF6FE] text-[#1A84BC] shadow-sm ring-1 ring-sky-200/80"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        isActive
                          ? "bg-[#2B9FD9] text-white"
                          : "bg-slate-100 text-slate-500"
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

        {/* Sidebar Bottom Controls (DB Status + Undo Stack + Role + Landing Page) */}
        <div className="hidden lg:flex flex-col gap-2 pt-4 border-t border-slate-100">
          <div
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
              dbConnected
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
            }`}
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {dbConnected ? "PostgreSQL Live Sync" : "Mode Sandbox Lokal"}
            </span>
          </div>

          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/70 transition cursor-pointer disabled:opacity-40"
          >
            <span className="inline-flex items-center gap-2">
              <RotateCcw className="w-3.5 h-3.5" />
              Undo (Stack)
            </span>
            <span className="font-mono">{undoStack.length}</span>
          </button>

          <div className="flex items-center gap-1.5">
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
              Ganti Role
            </Link>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA: Full-Bleed Edge-to-Edge when 3D Sandbox is active! */}
      {isFullScreenMap ? (
        <main className="flex-1 min-w-0 h-[calc(100vh-68px)] lg:h-screen">
          <Sandbox3DMap
            facilities={facilities}
            patients={patients}
            selectedRsId={selectedRsId}
            simRunning={simRunning}
            canControlSandbox={canControlSandbox}
            canOperatePmi={canOperatePmi}
            missions={missions}
            simEvents={simEvents}
            jammedEdgeIds={jammedEdgeIds}
            onSelectFacility={setSelectedRsId}
            onOpenHospitalClinical={handleOpenHospitalClinical}
            onDispatchBlood={handleDispatchBlood}
            onToggleSim={handleToggleSim}
            onTriggerEmergency={handleTriggerEmergency}
            onToggleRoadJam={handleToggleRoadJam}
            onMissionArrived={handleMissionArrived}
          />
        </main>
      ) : (
        <div className="flex-1 min-w-0 flex flex-col xl:flex-row">
          <main className="flex-1 min-w-0 p-5 sm:p-7 space-y-6">
            {/* Clean Top Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-slate-500 font-medium">Halo {activeUser.name},</p>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">
                    {activeUser.roleLabel}
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  {activeTab === "overview" && "Selamat Datang Kembali!"}
                  {activeTab === "register" && "Registrasi Pasien & Struk Antrean"}
                  {activeTab === "hospital" && "Dashboard Nakes — Triase, Bed & Monitoring"}
                  {activeTab === "pmi_ds" && "UDD PMI, Donor & Lab 6 Struktur Data"}
                </h1>
              </div>

              <div className="flex items-center gap-2.5">
                {showSearch && (
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari RS / Kota..."
                    className="px-3.5 py-2 rounded-full bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-300 w-44 sm:w-56"
                  />
                )}
                <button
                  onClick={() => setActiveTab("register")}
                  title="Registrasi Pasien Baru"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200/80 text-xs font-bold text-slate-700 hover:border-sky-300 hover:text-[#2B9FD9] shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Registrasi</span>
                </button>
                <button
                  onClick={() => setShowSearch((v) => !v)}
                  title="Cari Rumah Sakit"
                  className="w-10 h-10 rounded-full bg-[#B9E2F8] text-[#1A84BC] hover:bg-[#9FD8F6] shadow-sm flex items-center justify-center transition cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </header>

            {activeTab === "overview" && (
              <OverviewPanel
                simRunning={simRunning}
                canControlSandbox={canControlSandbox}
                treeStats={treeStats}
                totalPmiBags={totalPmiBags}
                hospitalsOnly={hospitalsOnly}
                bloodStocks={bloodStocks}
                onToggleSim={handleToggleSim}
                onSwitchTab={setActiveTab}
                onSelectHospital={setSelectedRsId}
              />
            )}

            {activeTab === "register" && (
              <RegistrationPanel
                facilities={facilities}
                patients={patients}
                selectedRsId={selectedRsId}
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
                canOperateHospital={canOperateHospital}
                canOperatePmi={canOperatePmi}
                onSelectHospital={setSelectedRsId}
                onAdmitToIcu={handleAdmitToIcu}
                onMoveToPharmacy={handleMoveToPharmacy}
                onToggleDischargeEligibility={handleToggleDischargeEligibility}
                onCompleteDischarge={handleCompleteDischarge}
                onReferPatient={handleReferPatient}
                onRequestBloodForPatient={handleRequestBloodForPatient}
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
                />
                <DsInspectorPanel
                  treeStats={treeStats}
                  lastRouteText={lastRouteText}
                  facilityCount={facilities.length}
                  edgeCount={SURABAYA_ROAD_SEGMENTS.length}
                  undoStack={undoStack}
                  selectedEvent={selectedEvent}
                />
              </div>
            )}
          </main>

          {/* RIGHT SIDEBAR ONLY ON OVERVIEW (So Clinical / Pharmacy / PMI get wide clean layouts!) */}
          {activeTab === "overview" && (
            <RightSidebar
              activeUser={activeUser}
              donorEvents={donorEvents}
              selectedEventDay={selectedEventDay}
              selectedEvent={selectedEvent}
              activities={activities}
              undoStack={undoStack}
              onSelectEventDay={setSelectedEventDay}
              onRegisterDonor={handleRegisterDonor}
              onUndo={handleUndo}
              onSwitchTab={setActiveTab}
            />
          )}
        </div>
      )}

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
          Memuat Dashboard SuraMed-Flow...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

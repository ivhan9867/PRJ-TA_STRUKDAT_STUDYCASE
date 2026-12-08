"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Bike,
  Car,
  Clock,
  Compass,
  Crosshair,
  Droplets,
  FastForward,
  HeartPulse,
  MapPin,
  Minus,
  Moon,
  Navigation,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Truck,
  X,
  Zap,
} from "lucide-react";

function SunsetIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 10V2" />
      <path d="m4.93 10.93 1.41 1.41" />
      <path d="M2 18h2" />
      <path d="M20 18h2" />
      <path d="m19.07 10.93-1.41 1.41" />
      <path d="M22 22H2" />
      <path d="m16 6-4 4-4-4" />
      <path d="M16 18a4 4 0 0 0-8 0" />
    </svg>
  );
}
import { BloodStockItem, DonorEventItem, HospitalFacility } from "@/data/surabayaSeed";
import { PatientRecord, VehicleMode } from "@/data/patientRecords";
import { assetPath } from "@/lib/assetPath";
import {
  buildFacility3DComplexes,
  buildSurabayaArchitecturalCity,
  interpolateAlongPolyline,
  LngLat,
  splitPolylineAtProgress,
  SURABAYA_AMBIENT_STREETS,
  SURABAYA_BORDER_LINE,
  SURABAYA_CITY_BOUNDS,
  SURABAYA_INVERSE_MASK,
  SURABAYA_PARKS,
  SURABAYA_ROAD_SEGMENTS,
  SURABAYA_WATERWAYS,
} from "@/data/surabayaRoadGeometry";
import {
  getBestRouteSync,
  resolvePointToPointRoute,
  resolveRoadSnappedRoute,
} from "@/lib/routing/roadRouter";
import {
  ActiveTrafficIncident,
  computeSimTravelDurationMs,
  DispatchMissionKind,
  formatSimClock,
  getPhaseFromSimMinutes,
  LiveDispatchMission,
  SimSpeedMultiplier,
  SimulationEventItem,
  TimeOfDayMode,
} from "./types";

interface Sandbox3DMapProps {
  facilities: HospitalFacility[];
  patients: PatientRecord[];
  bloodStocks: BloodStockItem[];
  activeDonorEvent?: DonorEventItem;
  activeIncident?: ActiveTrafficIncident | null;
  selectedRsId: string;
  simRunning: boolean;
  simSpeed: SimSpeedMultiplier;
  simClockMinutes: number;
  canControlSandbox: boolean;
  canOperateHospital: boolean;
  canOperatePmi: boolean;
  missions: LiveDispatchMission[];
  simEvents: SimulationEventItem[];
  jammedEdgeIds: string[];
  onSelectFacility: (id: string) => void;
  onOpenHospitalClinical: (id: string) => void;
  onDispatchBlood: (rsId: string, bloodType?: BloodStockItem["type"]) => void;
  onSpawnDonorNpc: () => void;
  onActivateNextDonorEvent: () => void;
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: SimSpeedMultiplier) => void;
  onSetSimClockMinutes: (minutes: number) => void;
  onSpawnRandomNpc: () => void;
  onTriggerTrafficAccident: () => void;
  onResetEmptySim: () => void;
  onLoadDemoSeed: () => void;
  onTriggerEmergency: () => void;
  onToggleRoadJam: (edgeId: string) => void;
  onMissionArrived: (missionId: string) => void;
  onMissionProgressSync?: (progressById: Record<string, number>) => void;
}

const REGION_CAMERA_PRESETS: Record<
  string,
  { center: LngLat; zoom: number; pitch: number; bearing: number }
> = {
  "Surabaya (Semua)": { center: [112.718, -7.282], zoom: 12.15, pitch: 50, bearing: -12 },
  "Surabaya Pusat": { center: [112.751, -7.266], zoom: 14.5, pitch: 58, bearing: -18 },
  "Surabaya Timur": { center: [112.777, -7.284], zoom: 13.9, pitch: 56, bearing: -12 },
  "Surabaya Selatan": { center: [112.739, -7.314], zoom: 14.1, pitch: 56, bearing: -10 },
  "Surabaya Barat": { center: [112.662, -7.282], zoom: 13.3, pitch: 54, bearing: 10 },
  "Surabaya Utara": { center: [112.768, -7.248], zoom: 14.1, pitch: 56, bearing: -16 },
};

const COMPACT_PIN_NAMES: Record<string, string> = {
  pmi: "PMI",
  soetomo: "Soetomo",
  husada: "Husada",
  siloam: "Siloam",
  adihusada: "Adi Husada",
  rsua: "RSUA",
  haji: "Haji",
  premier: "Premier",
  ramelan: "Ramelan",
  jemursari: "Jemursari",
  national: "National",
  bdh: "BDH",
  soewandhie: "Soewandhie",
  mitrakenjeran: "Kenjeran",
};

/** Gentle pixel offsets at overview zoom so dense Central Surabaya pins never pile onto each other! */
const PIN_OVERVIEW_OFFSETS: Record<string, [number, number]> = {
  pmi: [-22, -4],
  siloam: [-18, 16],
  soetomo: [24, 14],
  husada: [28, -12],
  adihusada: [-26, -18],
  soewandhie: [12, -22],
};

const OPENFREEMAP_LIBERTY_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const SPEED_OPTIONS: SimSpeedMultiplier[] = [1, 2, 3];

interface AtmosphereConfig {
  maskColor: string;
  maskOpacity: number;
  borderColor: string;
  lightColor: string;
  lightIntensity: number;
  lightPos: [number, number, number];
  skyOverlay: string;
  routeGlowOpacity: number;
  routeGlowWidth: number;
}

const ATMOSPHERE: Record<TimeOfDayMode, AtmosphereConfig> = {
  morning: {
    maskColor: "#ECE3D6",
    maskOpacity: 0.72,
    borderColor: "#F59E0B",
    lightColor: "#FFD4A0",
    lightIntensity: 0.48,
    lightPos: [1.5, 105, 32],
    skyOverlay:
      "linear-gradient(to bottom, rgba(251,191,36,0.22) 0%, rgba(254,215,170,0.08) 22%, transparent 45%)",
    routeGlowOpacity: 0.3,
    routeGlowWidth: 9,
  },
  day: {
    maskColor: "#D8E4EE",
    maskOpacity: 0.74,
    borderColor: "#0EA5E9",
    lightColor: "#FFFFFF",
    lightIntensity: 0.42,
    lightPos: [1.2, 200, 62],
    skyOverlay: "none",
    routeGlowOpacity: 0.26,
    routeGlowWidth: 9,
  },
  afternoon: {
    maskColor: "#EEDACD",
    maskOpacity: 0.76,
    borderColor: "#F97316",
    lightColor: "#FFB07A",
    lightIntensity: 0.52,
    lightPos: [1.5, 255, 28],
    skyOverlay:
      "linear-gradient(to bottom, rgba(234,88,12,0.26) 0%, rgba(251,146,60,0.12) 24%, transparent 48%)",
    routeGlowOpacity: 0.38,
    routeGlowWidth: 11,
  },
  night: {
    maskColor: "#EEF4FF",
    maskOpacity: 0.88,
    borderColor: "#0284C7",
    lightColor: "#BAE6FD",
    lightIntensity: 0.55,
    lightPos: [1.3, 285, 44],
    skyOverlay:
      "linear-gradient(to bottom, rgba(6,13,34,0.72) 0%, rgba(12,24,54,0.26) 22%, transparent 46%)",
    routeGlowOpacity: 0.58,
    routeGlowWidth: 13,
  },
};

function buildDirectionalVehicleMarkup(v: VehicleMode, kind: DispatchMissionKind): string {
  const isDonor = kind === "donor_to_event";
  const donorPin = isDonor
    ? `<span style="position:absolute;top:-5px;right:-5px;width:11px;height:11px;border-radius:999px;background:#E11D48;border:1.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;font-size:7px;color:white;font-weight:900;">♥</span>`
    : "";

  if (v === "ambulance") {
    return `
      <div class="suramed-veh-rot" style="position:relative;width:26px;height:42px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 5px rgba(15,23,42,0.45));will-change:transform;">
        <svg width="26" height="42" viewBox="0 0 28 44" fill="none">
          <polygon points="5,8 2,1 11,1 10,8" fill="rgba(254,249,195,0.5)"/>
          <polygon points="23,8 26,1 17,1 18,8" fill="rgba(254,249,195,0.5)"/>
          <rect x="4" y="6" width="20" height="34" rx="5.5" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.4"/>
          <path d="M6.5 11.5C6.5 10.2 8 9 14 9C20 9 21.5 10.2 21.5 11.5L20.5 16H7.5L6.5 11.5Z" fill="#1E293B"/>
          <rect x="4.6" y="18" width="2" height="19" rx="1" fill="#DC2626"/>
          <rect x="21.4" y="18" width="2" height="19" rx="1" fill="#DC2626"/>
          <rect x="12.2" y="22.5" width="3.6" height="11" rx="0.8" fill="#DC2626"/>
          <rect x="8.5" y="26.2" width="11" height="3.6" rx="0.8" fill="#DC2626"/>
          <rect x="7" y="17.2" width="6.5" height="3.2" rx="1.2" fill="#EF4444" class="suramed-siren-red"/>
          <rect x="14.5" y="17.2" width="6.5" height="3.2" rx="1.2" fill="#38BDF8" class="suramed-siren-blue"/>
          <rect x="6" y="38.2" width="4.5" height="1.8" rx="0.8" fill="#EF4444"/>
          <rect x="17.5" y="38.2" width="4.5" height="1.8" rx="0.8" fill="#EF4444"/>
        </svg>
      </div>
    `;
  }

  if (v === "pmi") {
    return `
      <div class="suramed-veh-rot" style="position:relative;width:26px;height:42px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 5px rgba(15,23,42,0.45));will-change:transform;">
        <svg width="26" height="42" viewBox="0 0 28 44" fill="none">
          <polygon points="5,8 2,1 11,1 10,8" fill="rgba(254,249,195,0.45)"/>
          <polygon points="23,8 26,1 17,1 18,8" fill="rgba(254,249,195,0.45)"/>
          <rect x="4" y="6" width="20" height="34" rx="5.5" fill="#FFF1F2" stroke="#9F1239" stroke-width="1.5"/>
          <path d="M6.5 11.5C6.5 10.2 8 9 14 9C20 9 21.5 10.2 21.5 11.5L20.5 16H7.5L6.5 11.5Z" fill="#1E293B"/>
          <rect x="4.6" y="17.5" width="18.8" height="2.4" fill="#E11D48"/>
          <path d="M14 22.5C14 22.5 18.8 27.2 18.8 30.2C18.8 32.9 16.65 35 14 35C11.35 35 9.2 32.9 9.2 30.2C9.2 27.2 14 22.5 14 22.5Z" fill="#E11D48"/>
          <circle cx="14" cy="18.7" r="2.2" fill="#FDE047" class="suramed-siren-red"/>
          <rect x="6" y="38.2" width="4.5" height="1.8" rx="0.8" fill="#E11D48"/>
          <rect x="17.5" y="38.2" width="4.5" height="1.8" rx="0.8" fill="#E11D48"/>
        </svg>
      </div>
    `;
  }

  if (v === "car") {
    const bodyFill = isDonor ? "#F43F5E" : "#2563EB";
    const roofFill = isDonor ? "#FB7185" : "#60A5FA";
    return `
      <div style="position:relative;">
        <div class="suramed-veh-rot" style="width:22px;height:38px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.42));will-change:transform;">
          <svg width="22" height="38" viewBox="0 0 24 40" fill="none">
            <rect x="1.5" y="13.5" width="3" height="2.2" rx="1" fill="${bodyFill}"/>
            <rect x="19.5" y="13.5" width="3" height="2.2" rx="1" fill="${bodyFill}"/>
            <rect x="3.5" y="5.5" width="17" height="31" rx="6" fill="${bodyFill}" stroke="#FFFFFF" stroke-width="1.3"/>
            <path d="M5.8 13C6.2 10.6 8 9.5 12 9.5C16 9.5 17.8 10.6 18.2 13L17.2 17H6.8L5.8 13Z" fill="#0F172A"/>
            <rect x="6.8" y="17.5" width="10.4" height="10.5" rx="2.5" fill="${roofFill}"/>
            <path d="M6.8 28.5H17.2L18 32C17.5 33.4 15.8 34 12 34C8.2 34 6.5 33.4 6 32L6.8 28.5Z" fill="#0F172A"/>
            <rect x="5.5" y="34.8" width="3.5" height="1.6" rx="0.8" fill="#FCA5A5"/>
            <rect x="15" y="34.8" width="3.5" height="1.6" rx="0.8" fill="#FCA5A5"/>
          </svg>
        </div>
        ${donorPin}
      </div>
    `;
  }

  const motoFill = isDonor ? "#E11D48" : "#10B981";
  return `
    <div style="position:relative;">
      <div class="suramed-veh-rot" style="width:18px;height:30px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 3px rgba(15,23,42,0.42));will-change:transform;">
        <svg width="18" height="30" viewBox="0 0 20 32" fill="none">
          <rect x="8.3" y="4.5" width="3.4" height="6" rx="1.7" fill="#0F172A"/>
          <rect x="3.5" y="10" width="13" height="2.4" rx="1.2" fill="#E2E8F0" stroke="#0F172A" stroke-width="0.9"/>
          <rect x="6.5" y="10.5" width="7" height="16.5" rx="3.5" fill="${motoFill}" stroke="#FFFFFF" stroke-width="1.2"/>
          <circle cx="10" cy="17" r="4.2" fill="#0F172A" stroke="#FFFFFF" stroke-width="1.2"/>
          <path d="M7.6 15.2C8.3 14.3 11.7 14.3 12.4 15.2" stroke="#38BDF8" stroke-width="1.3" stroke-linecap="round"/>
          <rect x="8.2" y="26.5" width="3.6" height="1.8" rx="0.8" fill="#EF4444"/>
        </svg>
      </div>
      ${donorPin}
    </div>
  `;
}

function formatDurationShort(totalSeconds: number): string {
  const s = Math.max(1, Math.round(totalSeconds));
  if (s < 60) return `${s} dtk`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}m ${rem}d` : `${m} mnt`;
}

export const Sandbox3DMap = memo(function Sandbox3DMap({
  facilities,
  patients,
  bloodStocks,
  activeDonorEvent,
  activeIncident,
  selectedRsId,
  simRunning,
  simSpeed,
  simClockMinutes,
  canControlSandbox,
  canOperateHospital,
  canOperatePmi,
  missions,
  simEvents,
  jammedEdgeIds,
  onSelectFacility,
  onOpenHospitalClinical,
  onDispatchBlood,
  onSpawnDonorNpc,
  onActivateNextDonorEvent,
  onToggleSim,
  onChangeSimSpeed,
  onSetSimClockMinutes,
  onSpawnRandomNpc,
  onTriggerTrafficAccident,
  onResetEmptySim,
  onLoadDemoSeed,
  onTriggerEmergency,
  onToggleRoadJam,
  onMissionArrived,
  onMissionProgressSync,
}: Sandbox3DMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const facilityMarkersRef = useRef<maplibregl.Marker[]>([]);
  const incidentMarkerRef = useRef<maplibregl.Marker | null>(null);
  const vehicleMarkersRef = useRef<
    Map<string, { marker: maplibregl.Marker; rotEl: HTMLElement | null; vehicleType: VehicleMode }>
  >(new Map());
  const progressMapRef = useRef<Map<string, number>>(new Map());
  const arrivedIdsRef = useRef<Set<string>>(new Set());
  const missionsRef = useRef<LiveDispatchMission[]>(missions);
  const simRunningRef = useRef(simRunning);
  const simSpeedRef = useRef(simSpeed);
  const isNightRef = useRef(false);
  const activeMissionIdRef = useRef<string | null>(null);
  const fallbackActivatedRef = useRef(false);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);
  const etaTextRef = useRef<HTMLSpanElement | null>(null);
  const onMissionArrivedRef = useRef(onMissionArrived);
  const onMissionProgressSyncRef = useRef(onMissionProgressSync);
  onMissionArrivedRef.current = onMissionArrived;
  onMissionProgressSyncRef.current = onMissionProgressSync;

  const [is3D, setIs3D] = useState(true);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [usingRealOsm, setUsingRealOsm] = useState(true);
  const [routeSnapVersion, setRouteSnapVersion] = useState(0);
  const [activeRegion, setActiveRegion] = useState<string>("Surabaya (Semua)");
  const [focusedMissionId, setFocusedMissionId] = useState<string | null>(null);
  const [controlDrawerOpen, setControlDrawerOpen] = useState(false);
  const [selectedMapBlood, setSelectedMapBlood] = useState<BloodStockItem["type"]>("O+");
  const [bottomCardMode, setBottomCardMode] = useState<"dispatch" | "hospital" | "donor" | "hidden">(
    "dispatch"
  );

  missionsRef.current = missions;
  simRunningRef.current = simRunning;
  simSpeedRef.current = simSpeed;

  // Automatic 24-hour clock-driven phase (00:00 Dini Hari -> Pagi -> Siang -> Sore -> Malam!)
  const clockPhase = useMemo(() => getPhaseFromSimMinutes(simClockMinutes), [simClockMinutes]);
  const timeMode = clockPhase.mode;
  const clockDisplay = useMemo(() => formatSimClock(simClockMinutes), [simClockMinutes]);
  const isNight = timeMode === "night";
  isNightRef.current = isNight;
  const currentAtmo = ATMOSPHERE[timeMode];

  const selectedFacility = useMemo(
    () => facilities.find((f) => f.id === selectedRsId) ?? facilities[1],
    [facilities, selectedRsId]
  );

  const selectedHospitalPatients = useMemo(
    () => patients.filter((p) => p.hospitalId === selectedFacility.id),
    [patients, selectedFacility.id]
  );

  useEffect(() => {
    const needy = patients.find(
      (p) =>
        p.hospitalId === selectedFacility.id &&
        (p.stage === "ICU" || p.stage === "IGD") &&
        p.needsBlood
    );
    if (needy) {
      setSelectedMapBlood(needy.bloodType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFacility.id]);

  const activeMission = useMemo(() => {
    const activeTransit = missions.filter((m) => m.status === "In Transit");
    if (activeTransit.length === 0) return null;
    return activeTransit.find((m) => m.id === focusedMissionId) ?? activeTransit[0];
  }, [missions, focusedMissionId]);
  activeMissionIdRef.current = activeMission?.id ?? null;

  const initialMissionEta = useMemo(() => {
    if (!activeMission) return "";
    const p = progressMapRef.current.get(activeMission.id) ?? activeMission.initialProgress ?? 0;
    const simMs = computeSimTravelDurationMs(
      activeMission.distanceKm,
      activeMission.realSpeedKmh,
      simSpeed
    );
    const remSec = ((1 - p) * simMs) / 1000;
    return `ETA ${formatDurationShort(remSec)}`;
  }, [activeMission, simSpeed]);

  const vehicleCounts = useMemo(() => {
    let motor = 0;
    let car = 0;
    let ambulance = 0;
    let pmi = 0;
    let donor = 0;
    missions.forEach((m) => {
      if (m.status !== "In Transit") return;
      if (m.kind === "donor_to_event") donor++;
      if (m.vehicleType === "motor") motor++;
      else if (m.vehicleType === "car") car++;
      else if (m.vehicleType === "ambulance") ambulance++;
      else if (m.vehicleType === "pmi") pmi++;
    });
    return { motor, car, ambulance, pmi, donor, total: motor + car + ambulance + pmi };
  }, [missions]);

  const fallbackCityGeoJson = useMemo(
    () => buildSurabayaArchitecturalCity(facilities.map((f) => ({ lng: f.lng, lat: f.lat }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const ambientStreetsGeoJson = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features: SURABAYA_AMBIENT_STREETS.map((coords, i) => ({
        type: "Feature",
        properties: { id: `amb-${i}` },
        geometry: { type: "LineString", coordinates: coords },
      })),
    }),
    []
  );

  // Snap routes to real Surabaya streets via OSRM
  useEffect(() => {
    let cancelled = false;
    missions.forEach((m) => {
      if (m.nodePath.length >= 2) {
        void resolveRoadSnappedRoute(m.nodePath, facilities).then(() => {
          if (!cancelled) setRouteSnapVersion((v) => v + 1);
        });
      } else if (m.originCoord && m.destCoord) {
        void resolvePointToPointRoute(m.routeCacheKey, m.originCoord, m.destCoord).then(() => {
          if (!cancelled) setRouteSnapVersion((v) => v + 1);
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [missions, facilities]);

  const roadsGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    return {
      type: "FeatureCollection",
      features: SURABAYA_ROAD_SEGMENTS.map((seg) => ({
        type: "Feature",
        properties: {
          id: seg.id,
          roadName: seg.roadName,
          jammed: jammedEdgeIds.includes(seg.id),
          isHighway: Boolean(seg.isHighway),
        },
        geometry: { type: "LineString", coordinates: seg.coordinates },
      })),
    };
  }, [jammedEdgeIds]);

  const activeRoutesGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    void routeSnapVersion;
    return {
      type: "FeatureCollection",
      features: missions
        .filter((m) => m.status === "In Transit")
        .map((m) => {
          const { coords } = getBestRouteSync(
            m.routeCacheKey,
            m.nodePath,
            m.originCoord,
            m.destCoord
          );
          if (coords.length < 2) return null;
          return {
            type: "Feature" as const,
            properties: {
              id: m.id,
              vehicleType: m.kind === "donor_to_event" ? "pmi" : m.vehicleType,
              isFocused: activeMission?.id === m.id,
            },
            geometry: { type: "LineString" as const, coordinates: coords },
          };
        })
        .filter((f): f is NonNullable<typeof f> => f !== null),
    };
  }, [missions, activeMission, routeSnapVersion]);

  const facilityComplexesGeoJson = useMemo<GeoJSON.FeatureCollection>(
    () => buildFacility3DComplexes(facilities, selectedRsId, activeMission?.toId, isNight),
    [facilities, selectedRsId, activeMission, isNight]
  );

  // Initialize OpenFreeMap Liberty 3D map strictly bounded to Kota Surabaya
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl(assetPath("/maplibre-gl-worker.js"));

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OPENFREEMAP_LIBERTY_STYLE,
      center: REGION_CAMERA_PRESETS["Surabaya (Semua)"].center,
      zoom: REGION_CAMERA_PRESETS["Surabaya (Semua)"].zoom,
      pitch: REGION_CAMERA_PRESETS["Surabaya (Semua)"].pitch,
      bearing: REGION_CAMERA_PRESETS["Surabaya (Semua)"].bearing,
      maxBounds: SURABAYA_CITY_BOUNDS,
      maxPitch: 66,
      minZoom: 11.4,
      maxZoom: 18.0,
    });

    mapRef.current = map;

    map.on("zoomend", () => {
      setIsZoomedIn(map.getZoom() >= 13.7);
    });

    const addSimulationOverlayLayers = (isRealVectorStyle: boolean) => {
      const initCfg = ATMOSPHERE[getPhaseFromSimMinutes(simClockMinutes).mode];
      map.setLight({
        anchor: "viewport",
        color: initCfg.lightColor,
        intensity: initCfg.lightIntensity,
        position: initCfg.lightPos,
      });

      const styleLayers = map.getStyle()?.layers ?? [];
      const hasNative3D = styleLayers.some((l: { type: string }) => l.type === "fill-extrusion");
      const firstSymbolId = styleLayers.find(
        (l: { id: string; type: string }) => l.type === "symbol"
      )?.id;

      if (isRealVectorStyle && !hasNative3D && map.getSource("openmaptiles")) {
        map.addLayer(
          {
            id: "surabaya-real-3d-buildings",
            source: "openmaptiles",
            "source-layer": "building",
            type: "fill-extrusion",
            minzoom: 12.6,
            paint: {
              "fill-extrusion-color": "#F8FAFC",
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], 12],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.88,
            },
          },
          firstSymbolId
        );
      }

      if (!map.getSource("surabaya-mask-src")) {
        map.addSource("surabaya-mask-src", { type: "geojson", data: SURABAYA_INVERSE_MASK });
        map.addLayer({
          id: "surabaya-outside-mask",
          type: "fill",
          source: "surabaya-mask-src",
          paint: { "fill-color": initCfg.maskColor, "fill-opacity": initCfg.maskOpacity },
        });
      }

      if (!map.getSource("surabaya-border-src")) {
        map.addSource("surabaya-border-src", { type: "geojson", data: SURABAYA_BORDER_LINE });
        map.addLayer({
          id: "surabaya-border-line",
          type: "line",
          source: "surabaya-border-src",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": initCfg.borderColor,
            "line-width": 2.2,
            "line-opacity": 0.72,
            "line-dasharray": [3, 2],
          },
        });
      }

      if (!map.getSource("suramed-roads")) {
        map.addSource("suramed-roads", { type: "geojson", data: roadsGeoJson });
        map.addLayer({
          id: "suramed-roads-artery",
          type: "line",
          source: "suramed-roads",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": ["case", ["get", "jammed"], "#F59E0B", "#94A3B8"],
            "line-width": ["case", ["get", "jammed"], 5.0, 1.4],
            "line-opacity": ["case", ["get", "jammed"], 0.9, 0.24],
            "line-dasharray": [2, 1.5],
          },
        });
      }

      if (!map.getSource("suramed-active-routes")) {
        map.addSource("suramed-active-routes", { type: "geojson", data: activeRoutesGeoJson });
        map.addLayer({
          id: "suramed-active-routes-glow",
          type: "line",
          source: "suramed-active-routes",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": [
              "match",
              ["get", "vehicleType"],
              "motor",
              "#10B981",
              "car",
              "#3B82F6",
              "pmi",
              "#F43F5E",
              "#EF4444",
            ],
            "line-width": initCfg.routeGlowWidth,
            "line-opacity": initCfg.routeGlowOpacity,
            "line-blur": 4,
          },
        });
        map.addLayer({
          id: "suramed-active-routes-line",
          type: "line",
          source: "suramed-active-routes",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": [
              "match",
              ["get", "vehicleType"],
              "motor",
              "#059669",
              "car",
              "#2563EB",
              "pmi",
              "#E11D48",
              "#DC2626",
            ],
            "line-width": ["case", ["get", "isFocused"], 4.0, 2.0],
            "line-opacity": ["case", ["get", "isFocused"], 0.92, 0.48],
          },
        });
      }

      if (!map.getSource("suramed-traveled-routes")) {
        map.addSource("suramed-traveled-routes", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        map.addLayer({
          id: "suramed-traveled-routes-line",
          type: "line",
          source: "suramed-traveled-routes",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": [
              "match",
              ["get", "vehicleType"],
              "motor",
              "#34D399",
              "car",
              "#60A5FA",
              "pmi",
              "#FB7185",
              "#F87171",
            ],
            "line-width": 3.6,
            "line-opacity": 0.88,
          },
        });
      }

      if (!map.getSource("suramed-facility-3d")) {
        map.addSource("suramed-facility-3d", {
          type: "geojson",
          data: facilityComplexesGeoJson,
        });
        map.addLayer({
          id: "suramed-facility-extrusion",
          type: "fill-extrusion",
          source: "suramed-facility-3d",
          paint: {
            "fill-extrusion-color": ["get", "color"],
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-base": ["get", "base"],
            "fill-extrusion-opacity": 0.96,
          },
        });
      }

      if (!map.getSource("suramed-vehicles")) {
        map.addSource("suramed-vehicles", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        map.addLayer({
          id: "suramed-vehicles-halo",
          type: "circle",
          source: "suramed-vehicles",
          paint: {
            "circle-radius": ["get", "haloRadius"],
            "circle-color": ["get", "haloColor"],
            "circle-opacity": ["get", "haloOpacity"],
            "circle-blur": 0.65,
          },
        });
      }

      setMapReady(true);
    };

    const activateOfflineFallback = () => {
      if (fallbackActivatedRef.current || !mapRef.current) return;
      fallbackActivatedRef.current = true;
      setUsingRealOsm(false);
      map.setStyle({
        version: 8,
        sources: {
          "surabaya-parks": { type: "geojson", data: SURABAYA_PARKS },
          "surabaya-water": { type: "geojson", data: SURABAYA_WATERWAYS },
          "surabaya-ambient-streets": { type: "geojson", data: ambientStreetsGeoJson },
          "surabaya-arch-city": { type: "geojson", data: fallbackCityGeoJson },
        },
        layers: [
          { id: "bg", type: "background", paint: { "background-color": "#E6EFF6" } },
          {
            id: "parks",
            type: "fill",
            source: "surabaya-parks",
            paint: { "fill-color": "#9EE5BE", "fill-opacity": 0.88 },
          },
          {
            id: "water",
            type: "line",
            source: "surabaya-water",
            layout: { "line-join": "round", "line-cap": "round" },
            paint: { "line-color": "#4FBCEF", "line-width": 16 },
          },
          {
            id: "streets-casing",
            type: "line",
            source: "surabaya-ambient-streets",
            paint: { "line-color": "#C6D5E3", "line-width": 8 },
          },
          {
            id: "streets-inner",
            type: "line",
            source: "surabaya-ambient-streets",
            paint: { "line-color": "#FFFFFF", "line-width": 5 },
          },
          {
            id: "arch-3d",
            type: "fill-extrusion",
            source: "surabaya-arch-city",
            paint: {
              "fill-extrusion-color": ["get", "color"],
              "fill-extrusion-height": ["get", "height"],
              "fill-extrusion-base": 0,
              "fill-extrusion-opacity": 0.94,
            },
          },
        ],
      });
      map.once("styledata", () => addSimulationOverlayLayers(false));
    };

    map.on("load", () => addSimulationOverlayLayers(true));

    const fallbackTimer = setTimeout(() => {
      if (!map.getSource("openmaptiles")) activateOfflineFallback();
    }, 8500);

    map.on("error", () => {
      if (!map.getSource("openmaptiles") && !map.isStyleLoaded()) {
        activateOfflineFallback();
      }
    });

    const containerEl = mapContainerRef.current;
    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(containerEl);

    const vehicleMarkersMap = vehicleMarkersRef.current;
    const progressMapSnapshot = progressMapRef.current;

    return () => {
      if (onMissionProgressSyncRef.current && progressMapSnapshot.size > 0) {
        const snap: Record<string, number> = {};
        progressMapSnapshot.forEach((v, k) => {
          snap[k] = v;
        });
        onMissionProgressSyncRef.current(snap);
      }
      resizeObserver.disconnect();
      clearTimeout(fallbackTimer);
      facilityMarkersRef.current.forEach((m) => m.remove());
      facilityMarkersRef.current = [];
      incidentMarkerRef.current?.remove();
      incidentMarkerRef.current = null;
      vehicleMarkersMap.forEach((entry) => entry.marker.remove());
      vehicleMarkersMap.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply automatic Pagi / Siang / Sore / Malam WebGL lighting transitions
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const cfg = ATMOSPHERE[timeMode];

    map.setLight({
      anchor: "viewport",
      color: cfg.lightColor,
      intensity: cfg.lightIntensity,
      position: cfg.lightPos,
    });

    if (map.getLayer("surabaya-outside-mask")) {
      map.setPaintProperty("surabaya-outside-mask", "fill-color", cfg.maskColor);
      map.setPaintProperty("surabaya-outside-mask", "fill-opacity", cfg.maskOpacity);
    }
    if (map.getLayer("surabaya-border-line")) {
      map.setPaintProperty("surabaya-border-line", "line-color", cfg.borderColor);
    }
    if (map.getLayer("suramed-active-routes-glow")) {
      map.setPaintProperty("suramed-active-routes-glow", "line-opacity", cfg.routeGlowOpacity);
      map.setPaintProperty("suramed-active-routes-glow", "line-width", cfg.routeGlowWidth);
    }
  }, [mapReady, timeMode]);

  // Sync dynamic GeoJSON data
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    (map.getSource("suramed-roads") as maplibregl.GeoJSONSource | undefined)?.setData(roadsGeoJson);
    (map.getSource("suramed-active-routes") as maplibregl.GeoJSONSource | undefined)?.setData(
      activeRoutesGeoJson
    );
    (map.getSource("suramed-facility-3d") as maplibregl.GeoJSONSource | undefined)?.setData(
      facilityComplexesGeoJson
    );
  }, [mapReady, roadsGeoJson, activeRoutesGeoJson, facilityComplexesGeoJson]);

  // Spatial De-Collided Facility Pins & Compact Overview Tenda Donor Marker!
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    facilityMarkersRef.current.forEach((m) => m.remove());
    facilityMarkersRef.current = [];

    facilities.forEach((fac) => {
      const el = document.createElement("button");
      el.type = "button";
      const isSelected = fac.id === selectedRsId;
      const isPmi = fac.type === "PMI";
      const rsIcuUsed = patients.filter(
        (p) => p.hospitalId === fac.id && p.stage === "ICU"
      ).length;
      const rsIgdCount = patients.filter(
        (p) => p.hospitalId === fac.id && p.stage === "IGD"
      ).length;
      const rsIcuFree = Math.max(0, fac.icuTotal - rsIcuUsed);

      const dotColor = isPmi
        ? "#38BDF8"
        : fac.status === "kritis"
          ? "#EF4444"
          : fac.status === "padat"
            ? "#F59E0B"
            : "#10B981";

      // Only expand full details when zoomed in (eliminates label pile-ups at city overview!)
      const showDetail = isZoomedIn;
      const darkBadge = isPmi || isSelected || isNight;
      const displayName = showDetail
        ? fac.shortName
        : COMPACT_PIN_NAMES[fac.id] ?? fac.shortName;

      const overviewOffset: [number, number] =
        !isZoomedIn && PIN_OVERVIEW_OFFSETS[fac.id] ? PIN_OVERVIEW_OFFSETS[fac.id] : [0, 0];

      el.className = "focus:outline-none cursor-pointer";
      el.style.zIndex = isSelected ? "22" : isPmi ? "18" : "10";
      el.innerHTML = `
        <div style="
          display:flex;align-items:center;gap:3.5px;
          padding:${showDetail ? "4px 8px" : "2px 5.5px"};
          border-radius:7px;
          background:${darkBadge ? "rgba(15,23,42,0.92)" : "rgba(255,255,255,0.94)"};
          color:${darkBadge ? "#FFFFFF" : "#0F172A"};
          border:1.5px solid ${
            isSelected
              ? "#F59E0B"
              : isPmi
                ? "#38BDF8"
                : isNight
                  ? "rgba(56,189,248,0.6)"
                  : "rgba(148,163,184,0.45)"
          };
          box-shadow:${
            isNight
              ? "0 3px 12px rgba(0,0,0,0.6)"
              : "0 2px 8px rgba(15,23,42,0.14)"
          };
          font-size:${showDetail ? "10.5px" : "9px"};
          font-weight:700;white-space:nowrap;
        ">
          <span style="width:5.5px;height:5.5px;border-radius:999px;background:${dotColor};display:inline-block;flex-shrink:0;"></span>
          <span>${displayName}</span>
          ${
            showDetail
              ? `<span style="color:${darkBadge ? "#BAE6FD" : "#475569"};font-weight:700;font-size:9.5px;">${
                  isPmi
                    ? `${fac.bloodStockBags} ktg`
                    : `${rsIcuFree}/${fac.icuTotal} ICU${rsIgdCount > 0 ? ` · ${rsIgdCount}` : ""}`
                }</span>`
              : isPmi
                ? `<span style="color:#7DD3FC;font-size:8.5px;">${fac.bloodStockBags}</span>`
                : ""
          }
        </div>
      `;

      el.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelectFacility(fac.id);
        setBottomCardMode("hospital");
        map.flyTo({
          center: [fac.lng, fac.lat],
          zoom: 15.2,
          pitch: is3D ? 58 : 0,
          duration: 750,
        });
      });

      const marker = new maplibregl.Marker({
        element: el,
        anchor: "bottom",
        offset: overviewOffset,
      })
        .setLngLat([fac.lng, fac.lat])
        .addTo(map);
      facilityMarkersRef.current.push(marker);
    });

    // Compact De-Collided Tenda Donor PMI Marker (Expands gracefully when zoomed in!)
    if (activeDonorEvent) {
      const evEl = document.createElement("button");
      evEl.type = "button";
      evEl.className = "focus:outline-none cursor-pointer";
      evEl.style.zIndex = "24";
      const shortVenue = activeDonorEvent.title
        .replace("Mobil Unit Donor ", "")
        .replace("Aksi Donor ", "")
        .replace("Donor Darah ", "");
      evEl.innerHTML = isZoomedIn
        ? `
          <div style="display:flex;flex-direction:column;align-items:center;">
            <div style="
              display:flex;align-items:center;gap:5px;
              padding:4px 9px;border-radius:999px;
              background:linear-gradient(135deg,#E11D48,#9F1239);
              color:#FFFFFF;border:1.5px solid #FFFFFF;
              box-shadow:0 6px 18px rgba(225,29,72,0.48);
              font-size:10px;font-weight:800;white-space:nowrap;
            ">
              <span style="width:6.5px;height:6.5px;border-radius:999px;background:#FDE047;display:inline-block;"></span>
              <span>Donor PMI: ${shortVenue} · ${activeDonorEvent.registeredCount}</span>
            </div>
            <div style="width:8px;height:8px;border-radius:999px;background:#E11D48;border:1.5px solid white;margin-top:2px;"></div>
          </div>
        `
        : `
          <div style="
            display:flex;align-items:center;gap:4px;
            padding:2.5px 7px;border-radius:999px;
            background:linear-gradient(135deg,#E11D48,#9F1239);
            color:#FFFFFF;border:1.5px solid #FFFFFF;
            box-shadow:0 4px 12px rgba(225,29,72,0.45);
            font-size:9px;font-weight:800;white-space:nowrap;
          ">
            <span style="color:#FDE047;">♥</span>
            <span>Donor · ${activeDonorEvent.registeredCount}</span>
          </div>
        `;
      evEl.addEventListener("click", (e) => {
        e.stopPropagation();
        setBottomCardMode("donor");
        map.flyTo({
          center: [activeDonorEvent.lng, activeDonorEvent.lat],
          zoom: 15.2,
          pitch: is3D ? 58 : 0,
          duration: 750,
        });
      });
      const evMarker = new maplibregl.Marker({
        element: evEl,
        anchor: "bottom",
        offset: isZoomedIn ? [0, 0] : [22, -20],
      })
        .setLngLat([activeDonorEvent.lng, activeDonorEvent.lat])
        .addTo(map);
      facilityMarkersRef.current.push(evMarker);
    }
  }, [mapReady, facilities, patients, activeDonorEvent, selectedRsId, is3D, isNight, isZoomedIn, onSelectFacility]);

  // Live Animated Traffic Accident ("Laka Lantas") Collision Marker (Compact at overview zoom!)
  useEffect(() => {
    const map = mapRef.current;
    incidentMarkerRef.current?.remove();
    incidentMarkerRef.current = null;
    if (!map || !mapReady || !activeIncident) return;

    const el = document.createElement("button");
    el.type = "button";
    el.className = "focus:outline-none cursor-pointer";
    el.style.zIndex = "30";
    el.innerHTML = `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="
          display:flex;align-items:center;gap:4px;
          padding:3px 7px;border-radius:8px;
          background:rgba(153,27,27,0.95);
          color:#FFFFFF;border:1.5px solid #FDE047;
          box-shadow:0 6px 16px rgba(220,38,38,0.55);
          font-size:9.5px;font-weight:800;white-space:nowrap;
          margin-bottom:3px;
        ">
          <span style="color:#FDE047;">⚠</span>
          <span>Laka · ${activeIncident.roadName.replace("Jl. ", "")}</span>
        </div>
        <div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
          <span class="animate-pulse-ring" style="position:absolute;inset:0;border-radius:999px;background:rgba(239,68,68,0.4);border:1.5px solid #F59E0B;"></span>
          <svg width="28" height="28" viewBox="0 0 40 40" fill="none">
            <g transform="translate(8,14) rotate(28)">
              <rect x="0" y="0" width="12" height="20" rx="3.5" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.4"/>
            </g>
            <g transform="translate(22,10) rotate(-38)">
              <rect x="0" y="0" width="8" height="16" rx="3" fill="#10B981" stroke="#FFFFFF" stroke-width="1.4"/>
            </g>
            <path d="M20 9L22.2 15.2L28.5 14L24 19L29 24L22.5 23L20 29L17.5 23L11 24L16 19L11.5 14L17.8 15.2L20 9Z" fill="#FDE047" stroke="#DC2626" stroke-width="1.5"/>
          </svg>
        </div>
      </div>
    `;

    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const rescueMission = missionsRef.current.find(
        (m) => m.incidentId === activeIncident.id && m.status === "In Transit"
      );
      if (rescueMission) {
        setFocusedMissionId(rescueMission.id);
        setBottomCardMode("dispatch");
      }
      map.flyTo({
        center: activeIncident.coord,
        zoom: 15.6,
        pitch: is3D ? 60 : 0,
        duration: 750,
      });
    });

    incidentMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
      .setLngLat(activeIncident.coord)
      .addTo(map);
  }, [mapReady, activeIncident, is3D]);

  // OPTIMIZED Lightweight Delta-Time Vehicle Animation Loop:
  // - Smooth Zoom-Adaptive Scaling (0.46x zoomed out -> 1.05x street level)
  // - Throttled MapLibre GeoJSON worker updates (~110ms) cutting CPU/GPU overhead by ~85%!
  useEffect(() => {
    if (!mapReady) return;
    let rafId = 0;
    let lastFrameTime = performance.now();
    let lastGeoJsonSync = 0;
    let lastMarkerFrame = 0;

    const animate = (frameNow: number) => {
      const dtMs = Math.min(120, Math.max(0, frameNow - lastFrameTime));
      lastFrameTime = frameNow;

      if (!document.hidden && mapRef.current) {
        const map = mapRef.current;
        const zoom = map.getZoom();
        // Throttle marker DOM updates gently at overview zoom (~30fps) for cool CPU/battery
        const minMarkerInterval = zoom >= 14 ? 16 : 32;
        if (frameNow - lastMarkerFrame >= minMarkerInterval) {
          const stepDt = frameNow - lastMarkerFrame > 200 ? dtMs : frameNow - lastMarkerFrame;
          lastMarkerFrame = frameNow;

          const mapBearing = map.getBearing();
          const zoomScale = Math.max(0.46, Math.min(1.06, 0.46 + (zoom - 11.8) * 0.17));
          const activeList = missionsRef.current;
          const running = simRunningRef.current;
          const speed = simSpeedRef.current;
          const nightMode = isNightRef.current;
          const focusedId = activeMissionIdRef.current;
          const shouldSyncGeoJson = frameNow - lastGeoJsonSync >= 110;

          const haloFeatures: GeoJSON.Feature[] = [];
          const trailFeatures: GeoJSON.Feature[] = [];
          const activeIds = new Set<string>();
          const sirenPulse = Math.sin(frameNow / 160) > 0;
          const glowPulse = (Math.sin(frameNow / 260) + 1) / 2;

          activeList.forEach((m) => {
            if (m.status !== "In Transit") return;
            const { coords, distanceKm } = getBestRouteSync(
              m.routeCacheKey,
              m.nodePath,
              m.originCoord,
              m.destCoord
            );
            if (coords.length < 2) return;

            activeIds.add(m.id);

            let currProgress = progressMapRef.current.get(m.id);
            if (currProgress === undefined) {
              currProgress = m.initialProgress ?? 0;
              progressMapRef.current.set(m.id, currProgress);
            }

            const effectiveDistanceKm = Math.max(distanceKm, m.distanceKm || 0.5);
            const simDurationMs = computeSimTravelDurationMs(
              effectiveDistanceKm,
              m.realSpeedKmh,
              speed
            );

            if (running && currProgress < 1) {
              const delta = stepDt / simDurationMs;
              currProgress = Math.min(1, currProgress + delta);
              progressMapRef.current.set(m.id, currProgress);
            }

            if (currProgress >= 1 && !arrivedIdsRef.current.has(m.id)) {
              arrivedIdsRef.current.add(m.id);
              onMissionArrivedRef.current(m.id);
            }

            const { point, bearing } = interpolateAlongPolyline(coords, currProgress);
            const screenHeading = bearing - mapBearing;
            const transformStr = `scale(${zoomScale.toFixed(2)}) rotate(${screenHeading.toFixed(1)}deg)`;

            let markerEntry = vehicleMarkersRef.current.get(m.id);
            if (!markerEntry) {
              const el = document.createElement("button");
              el.type = "button";
              el.title = `${m.courierName} → ${m.toName} (${m.cargoLabel})`;
              el.className = "focus:outline-none cursor-pointer";
              el.style.zIndex =
                m.vehicleType === "ambulance" ? "29" : m.vehicleType === "pmi" ? "27" : "25";
              el.innerHTML = buildDirectionalVehicleMarkup(m.vehicleType, m.kind);
              const rotEl = el.querySelector<HTMLElement>(".suramed-veh-rot");
              if (rotEl) rotEl.style.transform = transformStr;

              el.addEventListener("click", (e) => {
                e.stopPropagation();
                setFocusedMissionId(m.id);
                setBottomCardMode("dispatch");
              });

              const marker = new maplibregl.Marker({ element: el, anchor: "center" })
                .setLngLat(point)
                .addTo(map);
              markerEntry = { marker, rotEl, vehicleType: m.vehicleType };
              vehicleMarkersRef.current.set(m.id, markerEntry);
            } else {
              markerEntry.marker.setLngLat(point);
              if (markerEntry.rotEl) markerEntry.rotEl.style.transform = transformStr;
            }

            if (shouldSyncGeoJson) {
              const { traveled } = splitPolylineAtProgress(coords, currProgress);
              const isEmergency = m.vehicleType === "ambulance" || m.vehicleType === "pmi";
              const haloColor =
                m.vehicleType === "ambulance"
                  ? sirenPulse
                    ? "#EF4444"
                    : "#38BDF8"
                  : m.vehicleType === "pmi" || m.kind === "donor_to_event"
                    ? "#F43F5E"
                    : m.vehicleType === "car"
                      ? "#60A5FA"
                      : "#34D399";

              const haloRadius = (nightMode ? (isEmergency ? 20 + glowPulse * 8 : 13) : isEmergency ? 12 : 7) * zoomScale;
              const haloOpacity = nightMode ? (isEmergency ? 0.65 : 0.42) : isEmergency ? 0.3 : 0.16;

              haloFeatures.push({
                type: "Feature",
                properties: { id: m.id, haloRadius, haloColor, haloOpacity },
                geometry: { type: "Point", coordinates: point },
              });

              if (traveled.length >= 2) {
                trailFeatures.push({
                  type: "Feature",
                  properties: {
                    id: m.id,
                    vehicleType: m.kind === "donor_to_event" ? "pmi" : m.vehicleType,
                  },
                  geometry: { type: "LineString", coordinates: traveled },
                });
              }
            }

            if (focusedId && m.id === focusedId) {
              const pct = Math.min(100, Math.max(1, Math.round(currProgress * 100)));
              const remainingSimSec = ((1 - currProgress) * simDurationMs) / 1000;
              if (progressFillRef.current) progressFillRef.current.style.width = `${pct}%`;
              if (progressTextRef.current) progressTextRef.current.textContent = `${pct}%`;
              if (etaTextRef.current) {
                etaTextRef.current.textContent =
                  currProgress >= 1 ? "Tiba ✓" : `ETA ${formatDurationShort(remainingSimSec)}`;
              }
            }
          });

          vehicleMarkersRef.current.forEach((entry, id) => {
            if (!activeIds.has(id)) {
              entry.marker.remove();
              vehicleMarkersRef.current.delete(id);
              progressMapRef.current.delete(id);
            }
          });

          if (shouldSyncGeoJson) {
            lastGeoJsonSync = frameNow;
            const vehSrc = map.getSource("suramed-vehicles") as maplibregl.GeoJSONSource | undefined;
            const trailSrc = map.getSource("suramed-traveled-routes") as
              | maplibregl.GeoJSONSource
              | undefined;
            vehSrc?.setData({ type: "FeatureCollection", features: haloFeatures });
            trailSrc?.setData({ type: "FeatureCollection", features: trailFeatures });
          }
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [mapReady]);

  const flyToRegion = (regionKey: string) => {
    setActiveRegion(regionKey);
    const preset = REGION_CAMERA_PRESETS[regionKey];
    if (!preset || !mapRef.current) return;
    mapRef.current.flyTo({
      ...preset,
      pitch: is3D ? preset.pitch : 0,
      duration: 800,
    });
  };

  const flyToFacilityById = (facilityId?: string) => {
    if (!facilityId || !mapRef.current) return;
    const fac = facilities.find((f) => f.id === facilityId);
    if (!fac) return;
    onSelectFacility(fac.id);
    setBottomCardMode("hospital");
    mapRef.current.flyTo({
      center: [fac.lng, fac.lat],
      zoom: 15.0,
      pitch: is3D ? 58 : 0,
      duration: 800,
    });
  };

  const toggle3DMode = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    mapRef.current?.easeTo({
      pitch: next3D ? 52 : 0,
      bearing: next3D ? -12 : 0,
      duration: 480,
    });
  };

  const handleFollowActiveMission = () => {
    if (!activeMission || !mapRef.current) return;
    const { coords } = getBestRouteSync(
      activeMission.routeCacheKey,
      activeMission.nodePath,
      activeMission.originCoord,
      activeMission.destCoord
    );
    if (coords.length < 2) return;
    const currT = progressMapRef.current.get(activeMission.id) ?? activeMission.initialProgress ?? 0;
    const { point } = interpolateAlongPolyline(coords, currT);
    mapRef.current.flyTo({
      center: point,
      zoom: 15.4,
      pitch: is3D ? 58 : 0,
      duration: 750,
    });
  };

  const isKertajayaJammed = jammedEdgeIds.includes("soetomo-premier");
  const isDiponegoroJammed = jammedEdgeIds.includes("siloam-national");
  const selIgdPatients = selectedHospitalPatients.filter((p) => p.stage === "IGD");
  const selIcuPatients = selectedHospitalPatients.filter((p) => p.stage === "ICU");
  const selectedMapBloodStock =
    bloodStocks.find((b) => b.type === selectedMapBlood) ?? bloodStocks[0];
  const hasSelectedBloodStock = (selectedMapBloodStock?.bags ?? 0) >= 2;

  const hudSurface = isNight
    ? "bg-slate-950/92 text-slate-100 border-slate-700/90"
    : "bg-white/96 text-slate-900 border-slate-200/90";

  const mapModeClass =
    timeMode === "night"
      ? "suramed-map-night"
      : timeMode === "afternoon"
        ? "suramed-map-afternoon"
        : timeMode === "morning"
          ? "suramed-map-morning"
          : "suramed-map-day";

  return (
    <section className="relative w-full h-full overflow-hidden bg-[#0A1328]">
      {/* FULL-BLEED 3D SURABAYA MAP */}
      <div ref={mapContainerRef} className={`absolute inset-0 w-full h-full ${mapModeClass}`} />

      {/* ATMOSPHERE SKY HORIZON OVERLAY */}
      {currentAtmo.skyOverlay !== "none" && (
        <div
          className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700"
          style={{ background: currentAtmo.skyOverlay }}
        />
      )}

      {/* NON-COLLIDING LEFT-ALIGNED LAKA LANTAS ALERT CHIP (Hidden when drawer open!) */}
      {activeIncident && !controlDrawerOpen && (
        <div className="absolute top-[62px] left-3 z-40 pointer-events-auto max-w-[calc(100%-64px)] sm:max-w-[400px]">
          <button
            type="button"
            onClick={() => {
              mapRef.current?.flyTo({
                center: activeIncident.coord,
                zoom: 15.6,
                pitch: is3D ? 60 : 0,
                duration: 750,
              });
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-600/95 hover:bg-rose-700 text-white text-[11px] font-bold shadow-lg border border-amber-300/80 transition cursor-pointer max-w-full"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-200 shrink-0 animate-pulse" />
            <span className="truncate">
              {activeIncident.roadName}:{" "}
              {activeIncident.phase === "evacuating"
                ? `Ambulans evakuasi ke ${activeIncident.nearestHospitalName}`
                : `Ambulans 112 melaju dari ${activeIncident.nearestHospitalName}`}
            </span>
          </button>
        </div>
      )}

      {/* RESPONSIVE SLIM FLOATING TOP HUD BAR */}
      <div className="absolute top-3 left-3 right-14 sm:right-16 z-40 flex flex-wrap items-center gap-1.5 pointer-events-none">
        <div
          className={`pointer-events-auto inline-flex flex-wrap items-center gap-1 backdrop-blur-md p-1.5 rounded-2xl shadow-xl border max-w-full ${hudSurface}`}
        >
          {canControlSandbox ? (
            <>
              <button
                onClick={onToggleSim}
                title={simRunning ? "Jeda Simulasi" : "Jalankan Simulasi"}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                  simRunning
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{simRunning ? "Live" : "Paused"}</span>
              </button>

              {/* Speed Cap Max 3x (1x, 2x, 3x) */}
              <div className="inline-flex items-center gap-0.5 px-1 border-l border-slate-300/40">
                <FastForward className="w-3 h-3 opacity-70 hidden sm:block mr-0.5" />
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    onClick={() => onChangeSimSpeed(sp)}
                    title={`Kecepatan ${sp}x (maksimal 3x)`}
                    className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition cursor-pointer ${
                      simSpeed === sp
                        ? "bg-[#1B84F2] text-white"
                        : isNight
                          ? "text-slate-300 hover:text-white"
                          : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-sky-500/15 text-sky-600">
              <ShieldCheck className="w-3.5 h-3.5" />
              Pantau {simRunning ? `${simSpeed}x` : "Jeda"}
            </span>
          )}

          {/* Surabaya Region Dropdown */}
          <select
            value={activeRegion}
            onChange={(e) => flyToRegion(e.target.value)}
            aria-label="Pilih Wilayah Surabaya"
            className={`px-2 py-1.5 rounded-xl text-[11px] font-bold border focus:outline-none cursor-pointer max-w-[125px] sm:max-w-none ${
              isNight
                ? "bg-slate-900 text-white border-slate-700"
                : "bg-slate-50 text-slate-800 border-slate-200"
            }`}
          >
            {Object.keys(REGION_CAMERA_PRESETS).map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>

          {/* LIVE AUTO-TICKING 24-HOUR CLOCK (00:00 -> 23:59) + QUICK PHASE JUMPS */}
          <div className="inline-flex items-center gap-1 pl-1.5 border-l border-slate-300/40">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-extrabold tabular-nums ${
                timeMode === "night"
                  ? "bg-indigo-500/20 text-indigo-200 border border-indigo-400/30"
                  : timeMode === "afternoon"
                    ? "bg-orange-100 text-orange-800"
                    : timeMode === "morning"
                      ? "bg-amber-100 text-amber-900"
                      : "bg-sky-50 text-[#0F4C81]"
              }`}
              title="Jam simulasi berjalan otomatis mulai 00:00 (mengubah atmosfer Pagi/Siang/Sore/Malam)"
            >
              <Clock className="w-3 h-3 shrink-0" />
              <span>{clockDisplay}</span>
              <span className="hidden sm:inline text-[10px] opacity-85">· {clockPhase.label}</span>
            </div>

            <div className="hidden md:inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onSetSimClockMinutes(6 * 60)}
                title="Lompat ke Pagi (06:00)"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  timeMode === "morning"
                    ? "bg-amber-400 text-slate-950"
                    : isNight
                      ? "text-slate-300 hover:text-white"
                      : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Sunrise className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSetSimClockMinutes(12 * 60)}
                title="Lompat ke Siang (12:00)"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  timeMode === "day"
                    ? "bg-sky-500 text-white"
                    : isNight
                      ? "text-slate-300 hover:text-white"
                      : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSetSimClockMinutes(16 * 60 + 30)}
                title="Lompat ke Sore (16:30)"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  timeMode === "afternoon"
                    ? "bg-orange-500 text-white"
                    : isNight
                      ? "text-slate-300 hover:text-white"
                      : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <SunsetIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSetSimClockMinutes(20 * 60 + 30)}
                title="Lompat ke Malam (20:30)"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  timeMode === "night"
                    ? "bg-indigo-500 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Collapsible Drawer Button */}
          <button
            onClick={() => setControlDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              controlDrawerOpen
                ? "bg-[#1B84F2] text-white border-[#1B84F2]"
                : isNight
                  ? "bg-slate-900 text-slate-200 border-slate-700"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">
              {canControlSandbox ? "Kontrol & Event" : "Live Event"}
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-black/10 text-[10px]">
              {vehicleCounts.total}
            </span>
          </button>
        </div>
      </div>

      {/* ON-DEMAND COLLAPSIBLE CONTROL & LIVE EVENT DRAWER */}
      {controlDrawerOpen && (
        <div
          className={`absolute top-[68px] sm:top-[64px] left-3 right-3 sm:right-auto sm:w-[355px] max-h-[64dvh] overflow-y-auto z-50 backdrop-blur-md rounded-2xl p-4 shadow-2xl border space-y-3.5 ${hudSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              {canControlSandbox
                ? `Kontrol NPC Surabaya (${simSpeed}x)`
                : `Pantauan Live NPC (${simSpeed}x)`}
            </span>
            <button
              onClick={() => setControlDrawerOpen(false)}
              aria-label="Tutup panel kontrol"
              className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Vehicle Fleet Counter */}
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className={`p-2 rounded-xl border ${isNight ? "bg-slate-900 border-slate-800" : "bg-emerald-50/70 border-emerald-100"}`}>
              <Bike className="w-3.5 h-3.5 mx-auto text-emerald-500" />
              <span className="text-xs font-extrabold block mt-0.5">{vehicleCounts.motor}</span>
              <span className="text-[9px] font-bold opacity-75">Motor</span>
            </div>
            <div className={`p-2 rounded-xl border ${isNight ? "bg-slate-900 border-slate-800" : "bg-blue-50/70 border-blue-100"}`}>
              <Car className="w-3.5 h-3.5 mx-auto text-blue-500" />
              <span className="text-xs font-extrabold block mt-0.5">{vehicleCounts.car}</span>
              <span className="text-[9px] font-bold opacity-75">Mobil</span>
            </div>
            <div className={`p-2 rounded-xl border ${isNight ? "bg-slate-900 border-slate-800" : "bg-red-50/70 border-red-100"}`}>
              <Ambulance className="w-3.5 h-3.5 mx-auto text-red-500" />
              <span className="text-xs font-extrabold block mt-0.5">{vehicleCounts.ambulance}</span>
              <span className="text-[9px] font-bold opacity-75">Ambulans</span>
            </div>
            <div className={`p-2 rounded-xl border ${isNight ? "bg-slate-900 border-slate-800" : "bg-rose-50/70 border-rose-100"}`}>
              <Droplets className="w-3.5 h-3.5 mx-auto text-rose-500" />
              <span className="text-xs font-extrabold block mt-0.5">{vehicleCounts.pmi}</span>
              <span className="text-[9px] font-bold opacity-75">PMI</span>
            </div>
          </div>

          {canControlSandbox ? (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={onTriggerTrafficAccident}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[11px] font-extrabold bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-sm hover:brightness-105 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Simulasi Laka Lantas (+Evakuasi Ambulans 112)
              </button>

              <button
                onClick={onSpawnRandomNpc}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold bg-sky-500/15 text-sky-600 border border-sky-500/30 hover:bg-sky-500/25 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                + Warga ke RS
              </button>

              <button
                onClick={onSpawnDonorNpc}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold bg-rose-500/15 text-rose-600 border border-rose-500/30 hover:bg-rose-500/25 cursor-pointer"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                + Pendonor PMI
              </button>

              <button
                onClick={onTriggerEmergency}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                Darurat DBD
              </button>

              <button
                onClick={onLoadDemoSeed}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  isNight
                    ? "bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-500"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                Isi Demo (+10)
              </button>

              <button
                onClick={onResetEmptySim}
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  isNight
                    ? "bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-500"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Kosong (0 Pasien &amp; Jam 00:00)
              </button>

              <button
                onClick={() => onToggleRoadJam("soetomo-premier")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[10.5px] font-bold border cursor-pointer ${
                  isKertajayaJammed
                    ? "bg-amber-500/20 text-amber-500 border-amber-400/50"
                    : isNight
                      ? "bg-slate-900 text-slate-300 border-slate-700"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {isKertajayaJammed ? "Macet Kertajaya: ON" : "Macet Kertajaya"}
              </button>

              <button
                onClick={() => onToggleRoadJam("siloam-national")}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[10.5px] font-bold border cursor-pointer ${
                  isDiponegoroJammed
                    ? "bg-amber-500/20 text-amber-500 border-amber-400/50"
                    : isNight
                      ? "bg-slate-900 text-slate-300 border-slate-700"
                      : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {isDiponegoroJammed ? "Macet Sungkono: ON" : "Macet Sungkono"}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={onSpawnDonorNpc}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[11px] font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                Daftar Donor Darah di Lokasi Event PMI
              </button>
              <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-[11px] font-semibold">
                Mode Pantau Publik/Operator: Kontrol simulasi skenario khusus{" "}
                <strong>Super Admin</strong>.
              </div>
            </div>
          )}

          {/* Live Event Feed */}
          <div className="space-y-1.5 pt-2 border-t border-slate-300/20 max-h-[185px] overflow-y-auto">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase opacity-65">
              <span>Log Aktivitas NPC &amp; RS</span>
              <span>{usingRealOsm ? "OSM 3D Surabaya" : "3D Lokal"}</span>
            </div>
            {simEvents.slice(0, 7).map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => flyToFacilityById(ev.targetFacilityId)}
                className={`w-full text-left p-2 rounded-xl border transition cursor-pointer ${
                  isNight
                    ? "bg-slate-900/90 border-slate-800 hover:border-sky-500"
                    : "bg-slate-50 border-slate-200/70 hover:border-sky-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold truncate">{ev.title}</p>
                  <span className="text-[10px] font-mono opacity-60 shrink-0">{ev.timestamp}</span>
                </div>
                <p className="text-[10px] opacity-75 truncate mt-0.5">{ev.detail}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* COMPACT RIGHT ZOOM & 3D CONTROLS */}
      <div
        className={`absolute top-3 right-3 z-40 flex flex-col gap-1 backdrop-blur-md p-1.5 rounded-2xl shadow-xl border ${hudSurface}`}
      >
        <button
          onClick={() => mapRef.current?.zoomIn({ duration: 280 })}
          title="Zoom In"
          aria-label="Zoom In"
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
            isNight ? "bg-slate-900 hover:bg-slate-800" : "bg-slate-50 hover:bg-sky-50"
          }`}
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          onClick={() => mapRef.current?.zoomOut({ duration: 280 })}
          title="Zoom Out"
          aria-label="Zoom Out"
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
            isNight ? "bg-slate-900 hover:bg-slate-800" : "bg-slate-50 hover:bg-sky-50"
          }`}
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={toggle3DMode}
          title={is3D ? "Ubah ke 2D" : "Aktifkan 3D"}
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[11px] font-extrabold transition cursor-pointer ${
            is3D ? "bg-[#1B84F2] text-white" : isNight ? "bg-slate-900" : "bg-slate-50"
          }`}
        >
          {is3D ? "3D" : "2D"}
        </button>
        <button
          onClick={() => flyToRegion("Surabaya (Semua)")}
          title="Overview Kota Surabaya (13 RS + PMI)"
          aria-label="Overview Kota Surabaya"
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
            isNight ? "bg-slate-900 hover:bg-slate-800" : "bg-slate-50 hover:bg-sky-50"
          }`}
        >
          <Compass className="w-4 h-4" />
        </button>
      </div>

      {/* SINGLE COMPACT BOTTOM-LEFT FLOATING CARD (Tracker | Info RS | Event PMI) */}
      {bottomCardMode === "hidden" ? (
        <button
          onClick={() => setBottomCardMode("dispatch")}
          className={`absolute bottom-3 left-3 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold shadow-xl border backdrop-blur-md cursor-pointer ${hudSurface}`}
        >
          <Truck className="w-4 h-4 text-[#1B84F2]" />
          Live NPC ({vehicleCounts.total})
        </button>
      ) : (
        <div
          className={`absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[385px] z-40 backdrop-blur-md rounded-[22px] p-3.5 sm:p-4 shadow-2xl border space-y-2.5 ${hudSurface}`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-300/20">
            <div className="inline-flex items-center gap-1">
              <button
                onClick={() => setBottomCardMode("dispatch")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  bottomCardMode === "dispatch"
                    ? "bg-[#1B84F2] text-white"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                Tracker ({vehicleCounts.total})
              </button>
              <button
                onClick={() => setBottomCardMode("hospital")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  bottomCardMode === "hospital"
                    ? "bg-[#1B84F2] text-white"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                Info RS
              </button>
              {activeDonorEvent && (
                <button
                  onClick={() => setBottomCardMode("donor")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                    bottomCardMode === "donor"
                      ? "bg-rose-600 text-white"
                      : "opacity-65 hover:opacity-100"
                  }`}
                >
                  Event PMI
                </button>
              )}
            </div>
            <button
              onClick={() => setBottomCardMode("hidden")}
              title="Sembunyikan kartu"
              aria-label="Sembunyikan kartu tracker"
              className="p-1 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {bottomCardMode === "dispatch" && activeMission ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      activeMission.kind === "donor_to_event"
                        ? "bg-rose-500/15 text-rose-500"
                        : activeMission.vehicleType === "motor"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : activeMission.vehicleType === "car"
                            ? "bg-blue-500/15 text-blue-500"
                            : activeMission.vehicleType === "pmi"
                              ? "bg-rose-500/15 text-rose-500"
                              : "bg-red-500/15 text-red-500"
                    }`}
                  >
                    {activeMission.kind === "donor_to_event" ? (
                      <HeartPulse className="w-4 h-4" />
                    ) : activeMission.vehicleType === "motor" ? (
                      <Bike className="w-4 h-4" />
                    ) : activeMission.vehicleType === "car" ? (
                      <Car className="w-4 h-4" />
                    ) : activeMission.vehicleType === "pmi" ? (
                      <Droplets className="w-4 h-4" />
                    ) : (
                      <Ambulance className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">
                      {activeMission.courierName} → {activeMission.toName}
                    </p>
                    <p className="text-[10.5px] opacity-75 truncate">
                      {activeMission.cargoLabel} · {activeMission.distanceKm} km (~
                      {activeMission.etaMinutes} mnt nyata)
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleFollowActiveMission}
                  title="Ikuti kendaraan di peta 3D"
                  aria-label="Ikuti kendaraan"
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
                    isNight ? "bg-slate-800 text-sky-400" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <Crosshair className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <div
                  className={`h-2 w-full rounded-full overflow-hidden ${
                    isNight ? "bg-slate-800" : "bg-slate-100"
                  }`}
                >
                  <div
                    ref={progressFillRef}
                    className={`h-full rounded-full transition-[width] duration-150 ${
                      activeMission.kind === "donor_to_event" || activeMission.vehicleType === "pmi"
                        ? "bg-gradient-to-r from-rose-400 to-rose-600"
                        : activeMission.vehicleType === "motor"
                          ? "bg-gradient-to-r from-emerald-400 to-teal-500"
                          : activeMission.vehicleType === "car"
                            ? "bg-gradient-to-r from-sky-400 to-blue-600"
                            : "bg-gradient-to-r from-amber-400 to-red-600"
                    }`}
                    style={{ width: `${Math.round((activeMission.initialProgress ?? 0.1) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] font-semibold opacity-80">
                  <span className="truncate max-w-[130px]">{activeMission.fromName}</span>
                  <span ref={progressTextRef} className="font-extrabold opacity-100">
                    {Math.max(1, Math.round((activeMission.initialProgress ?? 0.1) * 100))}%
                  </span>
                  <span ref={etaTextRef} className="font-mono">
                    {initialMissionEta || "ETA ~15 dtk"}
                  </span>
                </div>
              </div>

              {missions.filter((m) => m.status === "In Transit").length > 1 && (
                <div className="grid grid-cols-3 gap-1">
                  {missions
                    .filter((m) => m.status === "In Transit")
                    .slice(0, 3)
                    .map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setFocusedMissionId(m.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border truncate cursor-pointer ${
                          activeMission.id === m.id
                            ? "bg-slate-900 text-white border-slate-900"
                            : isNight
                              ? "bg-slate-900 text-slate-300 border-slate-700"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                        title={`${m.courierName} → ${m.toName}`}
                      >
                        {m.kind === "donor_to_event"
                          ? "♥ "
                          : m.vehicleType === "motor"
                            ? "🏍 "
                            : m.vehicleType === "car"
                              ? "🚗 "
                              : m.vehicleType === "pmi"
                                ? "🩸 "
                                : "🚑 "}
                        {COMPACT_PIN_NAMES[m.toId] ?? m.toName}
                      </button>
                    ))}
                </div>
              )}

              <p className="text-[10px] font-mono opacity-75 truncate flex items-center gap-1">
                <Navigation className="w-3 h-3 text-[#1B84F2] shrink-0" />
                {activeMission.nodePath.length >= 2
                  ? activeMission.nodePath
                      .map((id) => facilities.find((f) => f.id === id)?.shortName ?? id)
                      .join(" → ")
                  : `Rute Jalan OSRM: ${activeMission.fromName} → ${activeMission.toName}`}
              </p>
            </div>
          ) : bottomCardMode === "dispatch" ? (
            <div className="py-3 text-center space-y-2">
              <p className="text-xs font-bold opacity-80">Belum ada kendaraan di jalan saat ini.</p>
              {canControlSandbox && (
                <button
                  onClick={onSpawnRandomNpc}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1B84F2] text-white text-xs font-bold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Luncurkan Warga NPC ke RS
                </button>
              )}
            </div>
          ) : null}

          {bottomCardMode === "hospital" && (
            <div className="space-y-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-500">
                  Surabaya {selectedFacility.region} · {selectedFacility.district}
                </p>
                <p className="text-sm font-extrabold truncate">{selectedFacility.name}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className={`p-2 rounded-xl ${isNight ? "bg-slate-900" : "bg-[#F4F8FD]"}`}>
                  <span className="text-[10px] font-bold opacity-65 block">Antrean IGD</span>
                  <span className="text-sm font-extrabold">{selIgdPatients.length}</span>
                </div>
                <div className={`p-2 rounded-xl ${isNight ? "bg-slate-900" : "bg-[#F4F8FD]"}`}>
                  <span className="text-[10px] font-bold opacity-65 block">Bed ICU</span>
                  <span className="text-sm font-extrabold text-emerald-500">
                    {Math.max(0, selectedFacility.icuTotal - selIcuPatients.length)}/
                    {selectedFacility.icuTotal}
                  </span>
                </div>
                <div className={`p-2 rounded-xl ${isNight ? "bg-slate-900" : "bg-[#F4F8FD]"}`}>
                  <span className="text-[10px] font-bold opacity-65 block">Darah RS</span>
                  <span className="text-sm font-extrabold text-rose-500">
                    {selectedFacility.bloodStockBags} ktg
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold opacity-70 block">
                  Pilih Golongan Darah UDD PMI untuk Dikirim:
                </span>
                <div className="grid grid-cols-5 gap-1">
                  {bloodStocks.map((b) => {
                    const active = b.type === selectedMapBlood;
                    return (
                      <button
                        key={b.type}
                        type="button"
                        onClick={() => setSelectedMapBlood(b.type)}
                        className={`py-1 rounded-lg text-[10px] font-extrabold border transition cursor-pointer ${
                          active
                            ? "bg-rose-600 text-white border-rose-600"
                            : isNight
                              ? "bg-slate-900 text-slate-300 border-slate-700 hover:border-rose-400"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:border-rose-300"
                        }`}
                      >
                        {b.type}
                        <span className="block text-[8.5px] opacity-80">{b.bags}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {canOperateHospital || canOperatePmi ? (
                <div
                  className={`grid gap-2 ${
                    canOperateHospital && canOperatePmi ? "grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {canOperateHospital && (
                    <button
                      onClick={() => onOpenHospitalClinical(selectedFacility.id)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-[#1B84F2] text-white hover:bg-[#136FD3] cursor-pointer"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      Layanan Nakes
                    </button>
                  )}
                  {canOperatePmi && (
                    <button
                      onClick={() => {
                        onDispatchBlood(
                          selectedFacility.type === "RS" ? selectedFacility.id : "soetomo",
                          selectedMapBlood
                        );
                        setBottomCardMode("dispatch");
                      }}
                      disabled={!hasSelectedBloodStock}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      {hasSelectedBloodStock
                        ? `Kirim ${selectedMapBlood} PMI`
                        : `${selectedMapBlood} Habis`}
                    </button>
                  )}
                </div>
              ) : (
                <div className="px-3 py-2 rounded-xl text-[11px] font-semibold bg-slate-100/80 text-slate-600 text-center">
                  Mode Pemantauan Publik · Aksi klinis &amp; distribusi khusus Nakes / PMI
                </div>
              )}
            </div>
          )}

          {bottomCardMode === "donor" && activeDonorEvent && (
            <div className="space-y-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  Mobil Unit Donor Aktif · {activeDonorEvent.district}
                </p>
                <p className="text-sm font-extrabold leading-snug mt-0.5">
                  {activeDonorEvent.title}
                </p>
                <p className="text-[11px] opacity-75">
                  {activeDonorEvent.location} · Target: <strong>{activeDonorEvent.targetBlood}</strong>
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Pendonor Tiba: {activeDonorEvent.registeredCount} orang</span>
                  <span className="text-rose-500">{vehicleCounts.donor} menuju lokasi</span>
                </div>
                <div
                  className={`h-2 w-full rounded-full overflow-hidden ${
                    isNight ? "bg-slate-800" : "bg-rose-100"
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(10, Math.round((activeDonorEvent.registeredCount / 60) * 100)))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSpawnDonorNpc();
                    setBottomCardMode("dispatch");
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  + Daftar Donor
                </button>
                {canOperatePmi ? (
                  <button
                    type="button"
                    onClick={onActivateNextDonorEvent}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      isNight
                        ? "bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-500"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300"
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Pindah Lokasi
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      mapRef.current?.flyTo({
                        center: [activeDonorEvent.lng, activeDonorEvent.lat],
                        zoom: 15.5,
                        pitch: is3D ? 58 : 0,
                        duration: 750,
                      })
                    }
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      isNight
                        ? "bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-500"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300"
                    }`}
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    Fokus Tenda
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
});

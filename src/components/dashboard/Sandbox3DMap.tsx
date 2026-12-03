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
  computeRealTravelDurationMs,
  LiveDispatchMission,
  SimSpeedMultiplier,
  SimulationEventItem,
  TimeOfDayMode,
} from "./types";

interface Sandbox3DMapProps {
  facilities: HospitalFacility[];
  patients: PatientRecord[];
  activeDonorEvent?: DonorEventItem;
  selectedRsId: string;
  pmiONegBags: number;
  simRunning: boolean;
  simSpeed: SimSpeedMultiplier;
  canControlSandbox: boolean;
  canOperatePmi: boolean;
  missions: LiveDispatchMission[];
  simEvents: SimulationEventItem[];
  jammedEdgeIds: string[];
  onSelectFacility: (id: string) => void;
  onOpenHospitalClinical: (id: string) => void;
  onDispatchBlood: (rsId: string, bloodType?: BloodStockItem["type"]) => void;
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: SimSpeedMultiplier) => void;
  onSpawnRandomNpc: () => void;
  onResetEmptySim: () => void;
  onLoadDemoSeed: () => void;
  onTriggerEmergency: () => void;
  onToggleRoadJam: (edgeId: string) => void;
  onMissionArrived: (missionId: string) => void;
}

const REGION_CAMERA_PRESETS: Record<
  string,
  { center: LngLat; zoom: number; pitch: number; bearing: number }
> = {
  "Surabaya (Semua)": { center: [112.718, -7.282], zoom: 12.15, pitch: 52, bearing: -12 },
  "Surabaya Pusat": { center: [112.751, -7.266], zoom: 14.5, pitch: 60, bearing: -18 },
  "Surabaya Timur": { center: [112.777, -7.284], zoom: 13.9, pitch: 58, bearing: -12 },
  "Surabaya Selatan": { center: [112.739, -7.314], zoom: 14.1, pitch: 58, bearing: -10 },
  "Surabaya Barat": { center: [112.662, -7.282], zoom: 13.3, pitch: 56, bearing: 10 },
  "Surabaya Utara": { center: [112.768, -7.248], zoom: 14.1, pitch: 58, bearing: -16 },
};

const COMPACT_PIN_NAMES: Record<string, string> = {
  pmi: "PMI",
  soetomo: "Soetomo",
  husada: "Husada",
  siloam: "Siloam",
  adihusada: "Adi Husada",
  rsua: "RSUA",
  haji: "RSUD Haji",
  premier: "Premier",
  ramelan: "Ramelan",
  jemursari: "Jemursari",
  national: "National",
  bdh: "BDH",
  soewandhie: "Soewandhie",
  mitrakenjeran: "Kenjeran",
};

const OPENFREEMAP_LIBERTY_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const TIME_CYCLE_ORDER: TimeOfDayMode[] = ["morning", "day", "night"];
const SPEED_OPTIONS: SimSpeedMultiplier[] = [1, 3, 10, 30];

interface AtmosphereConfig {
  clockText: string;
  /** Note: in night mode, `.maplibregl-canvas` is luminance-inverted so light mask becomes deep midnight navy! */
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
    clockText: "06:30",
    maskColor: "#ECE3D6",
    maskOpacity: 0.72,
    borderColor: "#F59E0B",
    lightColor: "#FFD4A0",
    lightIntensity: 0.48,
    lightPos: [1.5, 105, 32],
    skyOverlay:
      "linear-gradient(to bottom, rgba(251,191,36,0.22) 0%, rgba(254,215,170,0.08) 22%, transparent 45%)",
    routeGlowOpacity: 0.3,
    routeGlowWidth: 10,
  },
  day: {
    clockText: "12:30",
    maskColor: "#D8E4EE",
    maskOpacity: 0.74,
    borderColor: "#0EA5E9",
    lightColor: "#FFFFFF",
    lightIntensity: 0.42,
    lightPos: [1.2, 200, 62],
    skyOverlay: "none",
    routeGlowOpacity: 0.28,
    routeGlowWidth: 10,
  },
  night: {
    clockText: "21:00",
    // Light blue-white mask inverts via `.suramed-map-night .maplibregl-canvas` into rich #070E1E midnight navy!
    maskColor: "#EEF4FF",
    maskOpacity: 0.88,
    borderColor: "#0284C7",
    lightColor: "#BAE6FD",
    lightIntensity: 0.55,
    lightPos: [1.3, 285, 44],
    skyOverlay:
      "linear-gradient(to bottom, rgba(6,13,34,0.72) 0%, rgba(12,24,54,0.26) 22%, transparent 46%)",
    routeGlowOpacity: 0.62,
    routeGlowWidth: 15,
  },
};

function getVehicleBadgeMeta(v: VehicleMode): {
  label: string;
  bg: string;
  ring: string;
  svg: string;
} {
  switch (v) {
    case "motor":
      return {
        label: "Motor",
        bg: "#10B981",
        ring: "rgba(16,185,129,0.4)",
        svg: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>`,
      };
    case "car":
      return {
        label: "Mobil",
        bg: "#3B82F6",
        ring: "rgba(59,130,246,0.4)",
        svg: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>`,
      };
    case "pmi":
      return {
        label: "PMI",
        bg: "#E11D48",
        ring: "rgba(225,29,72,0.5)",
        svg: `<svg width="13" height="13" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="1.5"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
      };
    case "ambulance":
    default:
      return {
        label: "Ambulans",
        bg: "#DC2626",
        ring: "rgba(239,68,68,0.52)",
        svg: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
      };
  }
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
  activeDonorEvent,
  selectedRsId,
  pmiONegBags,
  simRunning,
  simSpeed,
  canControlSandbox,
  canOperatePmi,
  missions,
  simEvents,
  jammedEdgeIds,
  onSelectFacility,
  onOpenHospitalClinical,
  onDispatchBlood,
  onToggleSim,
  onChangeSimSpeed,
  onSpawnRandomNpc,
  onResetEmptySim,
  onLoadDemoSeed,
  onTriggerEmergency,
  onToggleRoadJam,
  onMissionArrived,
}: Sandbox3DMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const facilityMarkersRef = useRef<maplibregl.Marker[]>([]);
  const vehicleMarkersRef = useRef<Map<string, { marker: maplibregl.Marker; vehicleType: VehicleMode }>>(
    new Map()
  );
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
  onMissionArrivedRef.current = onMissionArrived;

  const [is3D, setIs3D] = useState(true);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>("day");
  const [autoDayCycle, setAutoDayCycle] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [usingRealOsm, setUsingRealOsm] = useState(true);
  const [routeSnapVersion, setRouteSnapVersion] = useState(0);
  const [activeRegion, setActiveRegion] = useState<string>("Surabaya (Semua)");
  const [focusedMissionId, setFocusedMissionId] = useState<string | null>(null);
  const [controlDrawerOpen, setControlDrawerOpen] = useState(false);
  const [bottomCardMode, setBottomCardMode] = useState<"dispatch" | "hospital" | "hidden">(
    "dispatch"
  );

  missionsRef.current = missions;
  simRunningRef.current = simRunning;
  simSpeedRef.current = simSpeed;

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

  const activeMission = useMemo(() => {
    const activeTransit = missions.filter((m) => m.status === "In Transit");
    if (activeTransit.length === 0) return null;
    return activeTransit.find((m) => m.id === focusedMissionId) ?? activeTransit[0];
  }, [missions, focusedMissionId]);
  activeMissionIdRef.current = activeMission?.id ?? null;

  const initialMissionEta = useMemo(() => {
    if (!activeMission) return "";
    const p = progressMapRef.current.get(activeMission.id) ?? activeMission.initialProgress ?? 0;
    const realMs = computeRealTravelDurationMs(activeMission.distanceKm, activeMission.realSpeedKmh);
    const remSec = ((1 - p) * realMs) / (1000 * simSpeed);
    return `ETA ${formatDurationShort(remSec)}`;
  }, [activeMission, simSpeed]);

  const vehicleCounts = useMemo(() => {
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

  // Auto cycle Morning -> Day -> Night when toggled
  useEffect(() => {
    if (!autoDayCycle) return;
    const timer = setInterval(() => {
      setTimeMode((curr) => {
        const nextIdx = (TIME_CYCLE_ORDER.indexOf(curr) + 1) % TIME_CYCLE_ORDER.length;
        return TIME_CYCLE_ORDER[nextIdx];
      });
    }, 9000);
    return () => clearInterval(timer);
  }, [autoDayCycle]);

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
              vehicleType: m.vehicleType,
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
      maxPitch: 68,
      minZoom: 11.4,
      maxZoom: 18.0,
    });

    mapRef.current = map;

    map.on("zoomend", () => {
      setIsZoomedIn(map.getZoom() >= 13.4);
    });

    const addSimulationOverlayLayers = (isRealVectorStyle: boolean) => {
      map.setLight({
        anchor: "viewport",
        color: ATMOSPHERE.day.lightColor,
        intensity: ATMOSPHERE.day.lightIntensity,
        position: ATMOSPHERE.day.lightPos,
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
            minzoom: 12.0,
            paint: {
              "fill-extrusion-color": "#F8FAFC",
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], 12],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.9,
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
          paint: { "fill-color": "#D8E4EE", "fill-opacity": 0.74 },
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
            "line-color": "#0EA5E9",
            "line-width": 2.4,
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
            "line-width": ["case", ["get", "jammed"], 5.5, 1.5],
            "line-opacity": ["case", ["get", "jammed"], 0.92, 0.28],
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
            "line-width": 10,
            "line-opacity": 0.28,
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
            "line-width": ["case", ["get", "isFocused"], 4.4, 2.4],
            "line-opacity": ["case", ["get", "isFocused"], 0.95, 0.55],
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
            "line-width": 4.2,
            "line-opacity": 0.92,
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

    return () => {
      resizeObserver.disconnect();
      clearTimeout(fallbackTimer);
      facilityMarkersRef.current.forEach((m) => m.remove());
      facilityMarkersRef.current = [];
      vehicleMarkersMap.forEach((entry) => entry.marker.remove());
      vehicleMarkersMap.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply Morning / Day / Night WebGL lighting & border intensities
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

  // Zoom-Adaptive Floating Callout Pins (Crisp & Unfiltered in Night Mode, Zero Overlap at Overview Zoom!)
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

      const darkBadge = isPmi || isSelected || isNight;
      const showDetail = isZoomedIn || isSelected || isPmi;
      const displayName = showDetail ? fac.shortName : COMPACT_PIN_NAMES[fac.id] ?? fac.shortName;

      el.className = "focus:outline-none cursor-pointer";
      el.style.zIndex = isSelected ? "25" : isPmi ? "18" : "10";
      el.innerHTML = `
        <div style="
          display:flex;align-items:center;gap:4px;
          padding:${showDetail ? "4px 8px" : "2.5px 6px"};
          border-radius:8px;
          background:${darkBadge ? "rgba(15,23,42,0.95)" : "rgba(255,255,255,0.96)"};
          color:${darkBadge ? "#FFFFFF" : "#0F172A"};
          border:1.5px solid ${
            isSelected
              ? "#F59E0B"
              : isPmi
                ? "#38BDF8"
                : isNight
                  ? "rgba(56,189,248,0.65)"
                  : "rgba(148,163,184,0.45)"
          };
          box-shadow:${
            isNight
              ? "0 4px 16px rgba(0,0,0,0.65), 0 0 10px rgba(56,189,248,0.28)"
              : "0 4px 12px rgba(15,23,42,0.16)"
          };
          font-size:${showDetail ? "10.5px" : "9.5px"};
          font-weight:700;white-space:nowrap;
          transform:translateY(-3px);
        ">
          <span style="width:6px;height:6px;border-radius:999px;background:${dotColor};display:inline-block;flex-shrink:0;"></span>
          <span>${displayName}</span>
          ${
            showDetail
              ? `<span style="color:${darkBadge ? "#BAE6FD" : "#475569"};font-weight:700;font-size:9.5px;">${
                  isPmi
                    ? `${fac.bloodStockBags} ktg`
                    : `${rsIcuFree}/${fac.icuTotal} ICU${rsIgdCount > 0 ? ` · ${rsIgdCount}` : ""}`
                }</span>`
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
          pitch: is3D ? 60 : 0,
          duration: 800,
        });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([fac.lng, fac.lat])
        .addTo(map);
      facilityMarkersRef.current.push(marker);
    });

    // Live Pulsing PMI Donor Event Marker on the 3D Surabaya Map!
    if (activeDonorEvent) {
      const evEl = document.createElement("button");
      evEl.type = "button";
      evEl.className = "focus:outline-none cursor-pointer";
      evEl.style.zIndex = "24";
      evEl.innerHTML = `
        <div style="
          display:flex;align-items:center;gap:5px;
          padding:4px 9px;border-radius:999px;
          background:linear-gradient(135deg,#E11D48,#BE123C);
          color:#FFFFFF;
          border:2px solid #FFFFFF;
          box-shadow:0 6px 20px rgba(225,29,72,0.5);
          font-size:10px;font-weight:800;white-space:nowrap;
        ">
          <span style="width:7px;height:7px;border-radius:999px;background:#FDE047;display:inline-block;"></span>
          <span>Event PMI: ${activeDonorEvent.title.replace("Mobil Unit Donor ", "").replace("Aksi Donor ", "").replace("Donor Darah ", "")} (${activeDonorEvent.registeredCount})</span>
        </div>
      `;
      evEl.addEventListener("click", (e) => {
        e.stopPropagation();
        map.flyTo({
          center: [activeDonorEvent.lng, activeDonorEvent.lat],
          zoom: 15.2,
          pitch: is3D ? 60 : 0,
          duration: 800,
        });
      });
      const evMarker = new maplibregl.Marker({ element: evEl, anchor: "bottom" })
        .setLngLat([activeDonorEvent.lng, activeDonorEvent.lat])
        .addTo(map);
      facilityMarkersRef.current.push(evMarker);
    }
  }, [mapReady, facilities, patients, activeDonorEvent, selectedRsId, is3D, isNight, isZoomedIn, onSelectFacility]);

  // 60 FPS Delta-Time Real-Distance Vehicle Animation
  useEffect(() => {
    if (!mapReady) return;
    let rafId = 0;
    let lastFrameTime = performance.now();

    const animate = (frameNow: number) => {
      const dtMs = Math.min(120, Math.max(0, frameNow - lastFrameTime));
      lastFrameTime = frameNow;

      if (!document.hidden && mapRef.current) {
        const map = mapRef.current;
        const activeList = missionsRef.current;
        const running = simRunningRef.current;
        const speed = simSpeedRef.current;
        const nightMode = isNightRef.current;
        const focusedId = activeMissionIdRef.current;

        const vehSrc = map.getSource("suramed-vehicles") as maplibregl.GeoJSONSource | undefined;
        const trailSrc = map.getSource("suramed-traveled-routes") as
          | maplibregl.GeoJSONSource
          | undefined;

        const haloFeatures: GeoJSON.Feature[] = [];
        const trailFeatures: GeoJSON.Feature[] = [];
        const activeIds = new Set<string>();

        const sirenPulse = Math.sin(frameNow / 140) > 0;
        const glowPulse = (Math.sin(frameNow / 240) + 1) / 2;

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

          const realDurationMs = computeRealTravelDurationMs(
            Math.max(distanceKm, m.distanceKm || 0.5),
            m.realSpeedKmh
          );

          if (running && currProgress < 1) {
            const delta = (dtMs * speed) / realDurationMs;
            currProgress = Math.min(1, currProgress + delta);
            progressMapRef.current.set(m.id, currProgress);
          }

          if (currProgress >= 1 && !arrivedIdsRef.current.has(m.id)) {
            arrivedIdsRef.current.add(m.id);
            onMissionArrivedRef.current(m.id);
          }

          const { point } = interpolateAlongPolyline(coords, currProgress);
          const { traveled } = splitPolylineAtProgress(coords, currProgress);

          let markerEntry = vehicleMarkersRef.current.get(m.id);
          if (!markerEntry) {
            const meta = getVehicleBadgeMeta(m.vehicleType);
            const el = document.createElement("button");
            el.type = "button";
            el.title = `${meta.label} · ${m.courierName} → ${m.toName}`;
            el.className = "focus:outline-none cursor-pointer";
            el.style.zIndex = "30";
            el.innerHTML = `
              <div style="
                position:relative;
                width:26px;height:26px;border-radius:999px;
                background:${meta.bg};
                border:2px solid #FFFFFF;
                box-shadow:0 4px 12px rgba(15,23,42,0.45), 0 0 0 3px ${meta.ring};
                display:flex;align-items:center;justify-content:center;
              ">
                ${meta.svg}
                ${
                  m.vehicleType === "ambulance"
                    ? `<span style="position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:999px;background:#38BDF8;border:1.5px solid white;"></span>`
                    : ""
                }
              </div>
            `;
            el.addEventListener("click", (e) => {
              e.stopPropagation();
              setFocusedMissionId(m.id);
              setBottomCardMode("dispatch");
            });

            const marker = new maplibregl.Marker({ element: el, anchor: "center" })
              .setLngLat(point)
              .addTo(map);
            markerEntry = { marker, vehicleType: m.vehicleType };
            vehicleMarkersRef.current.set(m.id, markerEntry);
          } else {
            markerEntry.marker.setLngLat(point);
          }

          const isEmergency = m.vehicleType === "ambulance" || m.vehicleType === "pmi";
          const haloColor =
            m.vehicleType === "ambulance"
              ? sirenPulse
                ? "#EF4444"
                : "#38BDF8"
              : m.vehicleType === "pmi"
                ? "#F43F5E"
                : m.vehicleType === "car"
                  ? "#60A5FA"
                  : "#34D399";

          const haloRadius = nightMode
            ? isEmergency
              ? 24 + glowPulse * 10
              : 17 + glowPulse * 5
            : isEmergency
              ? 15 + glowPulse * 4
              : 10;

          const haloOpacity = nightMode
            ? isEmergency
              ? 0.72
              : 0.52
            : isEmergency
              ? 0.34
              : 0.2;

          haloFeatures.push({
            type: "Feature",
            properties: {
              id: m.id,
              haloRadius,
              haloColor,
              haloOpacity,
            },
            geometry: { type: "Point", coordinates: point },
          });

          if (traveled.length >= 2) {
            trailFeatures.push({
              type: "Feature",
              properties: { id: m.id, vehicleType: m.vehicleType },
              geometry: { type: "LineString", coordinates: traveled },
            });
          }

          if (focusedId && m.id === focusedId) {
            const pct = Math.min(100, Math.max(1, Math.round(currProgress * 100)));
            const remainingSimSec = ((1 - currProgress) * realDurationMs) / (1000 * speed);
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

        vehSrc?.setData({ type: "FeatureCollection", features: haloFeatures });
        trailSrc?.setData({ type: "FeatureCollection", features: trailFeatures });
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
      duration: 850,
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
      pitch: is3D ? 60 : 0,
      duration: 850,
    });
  };

  const toggle3DMode = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    mapRef.current?.easeTo({
      pitch: next3D ? 56 : 0,
      bearing: next3D ? -12 : 0,
      duration: 500,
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
      pitch: is3D ? 60 : 0,
      duration: 800,
    });
  };

  const isKertajayaJammed = jammedEdgeIds.includes("soetomo-premier");
  const isDiponegoroJammed = jammedEdgeIds.includes("siloam-national");
  const selIgdPatients = selectedHospitalPatients.filter((p) => p.stage === "IGD");
  const selIcuPatients = selectedHospitalPatients.filter((p) => p.stage === "ICU");
  const hasONegStock = pmiONegBags >= 2;

  const hudSurface = isNight
    ? "bg-slate-950/92 text-slate-100 border-slate-700/90"
    : "bg-white/96 text-slate-900 border-slate-200/90";

  const mapModeClass =
    timeMode === "night"
      ? "suramed-map-night"
      : timeMode === "morning"
        ? "suramed-map-morning"
        : "suramed-map-day";

  return (
    <section className="relative w-full h-full overflow-hidden bg-[#0A1328]">
      {/* FULL-BLEED 3D SURABAYA MAP (Canvas-only night CSS keeps all RS pins & vehicle markers 100% razor sharp!) */}
      <div ref={mapContainerRef} className={`absolute inset-0 w-full h-full ${mapModeClass}`} />

      {/* ATMOSPHERE SKY HORIZON OVERLAY */}
      {currentAtmo.skyOverlay !== "none" && (
        <div
          className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-500"
          style={{ background: currentAtmo.skyOverlay }}
        />
      )}

      {/* RESPONSIVE SLIM FLOATING TOP HUD BAR */}
      <div className="absolute top-3 left-3 right-14 sm:right-16 z-10 flex flex-wrap items-center gap-1.5 pointer-events-none">
        <div
          className={`pointer-events-auto inline-flex flex-wrap items-center gap-1 backdrop-blur-md p-1.5 rounded-2xl shadow-xl border max-w-full ${hudSurface}`}
        >
          {/* Strict RBAC: Play/Pause & Speed only for Super Admin; others see Live Read-Only indicator */}
          {canControlSandbox ? (
            <>
              <button
                onClick={onToggleSim}
                title={simRunning ? "Jeda Simulasi NPC" : "Jalankan Simulasi NPC"}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                  simRunning
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{simRunning ? "Live" : "Paused"}</span>
              </button>

              <div className="inline-flex items-center gap-0.5 px-1 border-l border-slate-300/40">
                <FastForward className="w-3 h-3 opacity-70 hidden sm:block mr-0.5" />
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    onClick={() => onChangeSimSpeed(sp)}
                    title={`Kecepatan ${sp}x dari waktu tempuh nyata`}
                    className={`px-1.5 sm:px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold transition cursor-pointer ${
                      simSpeed === sp
                        ? "bg-[#2B9FD9] text-white"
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
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              Pantau {simRunning ? `${simSpeed}x` : "Jeda"}
            </span>
          )}

          {/* Surabaya Region Dropdown */}
          <select
            value={activeRegion}
            onChange={(e) => flyToRegion(e.target.value)}
            aria-label="Pilih Wilayah Surabaya"
            className={`px-2 py-1.5 rounded-xl text-[11px] font-bold border focus:outline-none cursor-pointer max-w-[130px] sm:max-w-none ${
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

          {/* Morning / Day / Night Lighting Strip */}
          <div className="inline-flex items-center gap-0.5 pl-1 border-l border-slate-300/40">
            <button
              onClick={() => {
                setAutoDayCycle(false);
                setTimeMode("morning");
              }}
              title="Mode Pagi (06:30)"
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                timeMode === "morning"
                  ? "bg-amber-400 text-slate-950"
                  : isNight
                    ? "text-slate-300 hover:text-white"
                    : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Sunrise className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              onClick={() => {
                setAutoDayCycle(false);
                setTimeMode("day");
              }}
              title="Mode Siang (12:30)"
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                timeMode === "day"
                  ? "bg-sky-500 text-white"
                  : isNight
                    ? "text-slate-300 hover:text-white"
                    : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              onClick={() => {
                setAutoDayCycle(false);
                setTimeMode("night");
              }}
              title="Mode Malam (21:00)"
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                timeMode === "night"
                  ? "bg-indigo-500 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              onClick={() => setAutoDayCycle((v) => !v)}
              title="Auto Siklus Pagi → Siang → Malam"
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                autoDayCycle
                  ? "bg-emerald-500 text-white"
                  : isNight
                    ? "text-slate-200 hover:bg-slate-800"
                    : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>{currentAtmo.clockText}</span>
            </button>
          </div>

          {/* Collapsible Drawer Button */}
          <button
            onClick={() => setControlDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              controlDrawerOpen
                ? "bg-[#2B9FD9] text-white border-[#2B9FD9]"
                : isNight
                  ? "bg-slate-900 text-slate-200 border-slate-700"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden md:inline">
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
          className={`absolute top-[68px] sm:top-[64px] left-3 right-3 sm:right-auto sm:w-[345px] max-h-[62dvh] overflow-y-auto z-20 backdrop-blur-md rounded-2xl p-4 shadow-2xl border space-y-3.5 ${hudSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              {canControlSandbox
                ? `Kontrol NPC Surabaya (${simSpeed}x RT)`
                : `Pantauan Live NPC (${simSpeed}x RT)`}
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

          {/* Strict RBAC: Admin Sandbox Controls ONLY visible/enabled for Super Admin */}
          {canControlSandbox ? (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={onSpawnRandomNpc}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold bg-sky-500/15 text-sky-500 border border-sky-500/30 hover:bg-sky-500/25 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                + Spawn NPC
              </button>

              <button
                onClick={onTriggerEmergency}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30 hover:bg-rose-500/25 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                Darurat DBD
              </button>

              <button
                onClick={onResetEmptySim}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                  isNight
                    ? "bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-500"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Kosong (0)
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
            <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-[11px] font-semibold">
              Mode Pantau Publik/Operator (RBAC): Kontrol skenario &amp; kemacetan khusus{" "}
              <strong>Super Admin</strong>.
            </div>
          )}

          {/* Live Event Feed */}
          <div className="space-y-1.5 pt-2 border-t border-slate-300/20 max-h-[195px] overflow-y-auto">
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
        className={`absolute top-3 right-3 z-10 flex flex-col gap-1 backdrop-blur-md p-1.5 rounded-2xl shadow-xl border ${hudSurface}`}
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
            is3D ? "bg-[#2B9FD9] text-white" : isNight ? "bg-slate-900" : "bg-slate-50"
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

      {/* SINGLE COMPACT BOTTOM-LEFT FLOATING CARD */}
      {bottomCardMode === "hidden" ? (
        <button
          onClick={() => setBottomCardMode("dispatch")}
          className={`absolute bottom-3 left-3 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold shadow-xl border backdrop-blur-md cursor-pointer ${hudSurface}`}
        >
          <Truck className="w-4 h-4 text-[#2B9FD9]" />
          Live NPC ({vehicleCounts.total})
        </button>
      ) : (
        <div
          className={`absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[365px] z-10 backdrop-blur-md rounded-[22px] p-3.5 sm:p-4 shadow-2xl border space-y-2.5 ${hudSurface}`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-300/20">
            <div className="inline-flex items-center gap-1">
              <button
                onClick={() => setBottomCardMode("dispatch")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  bottomCardMode === "dispatch"
                    ? "bg-[#2B9FD9] text-white"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                Live Tracker ({vehicleCounts.total})
              </button>
              <button
                onClick={() => setBottomCardMode("hospital")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  bottomCardMode === "hospital"
                    ? "bg-[#2B9FD9] text-white"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                Info RS
              </button>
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
                      activeMission.vehicleType === "motor"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : activeMission.vehicleType === "car"
                          ? "bg-blue-500/15 text-blue-500"
                          : activeMission.vehicleType === "pmi"
                            ? "bg-rose-500/15 text-rose-500"
                            : "bg-red-500/15 text-red-500"
                    }`}
                  >
                    {activeMission.vehicleType === "motor" && <Bike className="w-4 h-4" />}
                    {activeMission.vehicleType === "car" && <Car className="w-4 h-4" />}
                    {activeMission.vehicleType === "pmi" && <Droplets className="w-4 h-4" />}
                    {activeMission.vehicleType === "ambulance" && <Ambulance className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">
                      {activeMission.courierName} → {activeMission.toName}
                    </p>
                    <p className="text-[10.5px] opacity-75 truncate">
                      {activeMission.cargoLabel} · {activeMission.distanceKm} km ·{" "}
                      {activeMission.realSpeedKmh} km/j ({simSpeed}x RT)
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
                      activeMission.vehicleType === "motor"
                        ? "bg-gradient-to-r from-emerald-400 to-teal-500"
                        : activeMission.vehicleType === "car"
                          ? "bg-gradient-to-r from-sky-400 to-blue-600"
                          : "bg-gradient-to-r from-amber-400 to-rose-500"
                    }`}
                    style={{ width: `${Math.round((activeMission.initialProgress ?? 0.1) * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] font-semibold opacity-80">
                  <span className="truncate max-w-[125px]">{activeMission.fromName}</span>
                  <span ref={progressTextRef} className="font-extrabold opacity-100">
                    {Math.max(1, Math.round((activeMission.initialProgress ?? 0.1) * 100))}%
                  </span>
                  <span ref={etaTextRef} className="font-mono">
                    {initialMissionEta || "ETA ~1m"}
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
                        {m.vehicleType === "motor"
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
                <Navigation className="w-3 h-3 text-[#2B9FD9] shrink-0" />
                {activeMission.nodePath.length >= 2
                  ? activeMission.nodePath
                      .map((id) => facilities.find((f) => f.id === id)?.shortName ?? id)
                      .join(" → ")
                  : `OSRM Street Route: ${activeMission.fromName} → ${activeMission.toName}`}
              </p>
            </div>
          ) : bottomCardMode === "dispatch" ? (
            <div className="py-3 text-center space-y-2">
              <p className="text-xs font-bold opacity-80">Belum ada kendaraan di jalan saat ini.</p>
              {canControlSandbox && (
                <button
                  onClick={onSpawnRandomNpc}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2B9FD9] text-white text-xs font-bold cursor-pointer"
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

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onOpenHospitalClinical(selectedFacility.id)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-[#2B9FD9] text-white hover:brightness-105 cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5" />
                  Dashboard Nakes
                </button>
                <button
                  onClick={() => {
                    onDispatchBlood(
                      selectedFacility.type === "RS" ? selectedFacility.id : "soetomo",
                      "O-"
                    );
                    setBottomCardMode("dispatch");
                  }}
                  disabled={!canOperatePmi || !hasONegStock}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  {hasONegStock ? "Kirim O- PMI" : "Stok O- Habis"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
});

"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Activity,
  AlertTriangle,
  Building2,
  Clock,
  Compass,
  Crosshair,
  Droplets,
  Minus,
  Moon,
  Navigation,
  Pause,
  Play,
  Plus,
  Radio,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { BloodStockItem, HospitalFacility } from "@/data/surabayaSeed";
import { PatientRecord } from "@/data/patientRecords";
import { assetPath } from "@/lib/assetPath";
import {
  buildFacility3DComplexes,
  buildSurabayaArchitecturalCity,
  CORRIDOR_BORDER_LINE,
  CORRIDOR_CENTER,
  CORRIDOR_INVERSE_MASK,
  EAST_JAVA_CORRIDOR_BOUNDS,
  interpolateAlongPolyline,
  LngLat,
  splitPolylineAtProgress,
  SURABAYA_AMBIENT_STREETS,
  SURABAYA_PARKS,
  SURABAYA_ROAD_SEGMENTS,
  SURABAYA_WATERWAYS,
} from "@/data/surabayaRoadGeometry";
import {
  getBestRouteCoordinatesSync,
  resolveRoadSnappedRoute,
} from "@/lib/routing/roadRouter";
import { LiveDispatchMission, SimulationEventItem, TimeOfDayMode } from "./types";

interface Sandbox3DMapProps {
  facilities: HospitalFacility[];
  patients: PatientRecord[];
  selectedRsId: string;
  simRunning: boolean;
  canControlSandbox: boolean;
  canOperatePmi: boolean;
  missions: LiveDispatchMission[];
  simEvents: SimulationEventItem[];
  jammedEdgeIds: string[];
  onSelectFacility: (id: string) => void;
  onOpenHospitalClinical: (id: string) => void;
  onDispatchBlood: (rsId: string, bloodType?: BloodStockItem["type"]) => void;
  onToggleSim: () => void;
  onTriggerEmergency: () => void;
  onToggleRoadJam: (edgeId: string) => void;
  onMissionArrived: (missionId: string) => void;
}

const REGION_CAMERA_PRESETS: Record<
  string,
  { center: LngLat; zoom: number; pitch: number; bearing: number }
> = {
  "Surabaya 3D": { center: [112.752, -7.272], zoom: 14.2, pitch: 58, bearing: -18 },
  "Koridor Jatim": { center: CORRIDOR_CENTER, zoom: 9.3, pitch: 44, bearing: -8 },
  Mojokerto: { center: [112.4418, -7.4726], zoom: 13.8, pitch: 56, bearing: -10 },
  Nganjuk: { center: [111.9036, -7.6032], zoom: 13.8, pitch: 54, bearing: 6 },
  Malang: { center: [112.6316, -7.9722], zoom: 14.0, pitch: 56, bearing: -14 },
};

// OpenFreeMap Liberty preserves full vibrant map colors, roads, parks, rivers & native 3D detail!
const OPENFREEMAP_LIBERTY_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const TIME_CYCLE_ORDER: TimeOfDayMode[] = ["morning", "day", "night"];

interface AtmosphereConfig {
  clockText: string;
  maskColor: string;
  borderColor: string;
  lightColor: string;
  lightIntensity: number;
  lightPos: [number, number, number];
  buildingColor: string;
  canvasFilter: string;
  referralRoute: string;
}

const ATMOSPHERE: Record<TimeOfDayMode, AtmosphereConfig> = {
  morning: {
    clockText: "06:30",
    maskColor: "#E7DFD6",
    borderColor: "#F59E0B",
    lightColor: "#FFD7A8",
    lightIntensity: 0.45,
    lightPos: [1.5, 110, 32],
    buildingColor: "#FFF7ED",
    canvasFilter: "sepia(0.14) saturate(1.12) brightness(1.01)",
    referralRoute: "#0284C7",
  },
  day: {
    clockText: "12:30",
    maskColor: "#D8E4EE",
    borderColor: "#0EA5E9",
    lightColor: "#FFFFFF",
    lightIntensity: 0.42,
    lightPos: [1.2, 200, 60],
    buildingColor: "#F8FAFC",
    canvasFilter: "none",
    referralRoute: "#0F172A",
  },
  night: {
    clockText: "20:30",
    maskColor: "#060B16",
    borderColor: "#38BDF8",
    lightColor: "#7DD3FC",
    lightIntensity: 0.55,
    lightPos: [1.4, 290, 42],
    buildingColor: "#24344E",
    canvasFilter: "brightness(0.62) contrast(1.15) saturate(1.15) hue-rotate(195deg)",
    referralRoute: "#38BDF8",
  },
};

export const Sandbox3DMap = memo(function Sandbox3DMap({
  facilities,
  patients,
  selectedRsId,
  simRunning,
  canControlSandbox,
  canOperatePmi,
  missions,
  simEvents,
  jammedEdgeIds,
  onSelectFacility,
  onOpenHospitalClinical,
  onDispatchBlood,
  onToggleSim,
  onTriggerEmergency,
  onToggleRoadJam,
  onMissionArrived,
}: Sandbox3DMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const missionsRef = useRef<LiveDispatchMission[]>(missions);
  const arrivedIdsRef = useRef<Set<string>>(new Set());
  const fallbackActivatedRef = useRef(false);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);
  const onMissionArrivedRef = useRef(onMissionArrived);
  onMissionArrivedRef.current = onMissionArrived;

  const [is3D, setIs3D] = useState(true);
  const [timeMode, setTimeMode] = useState<TimeOfDayMode>("day");
  const [autoDayCycle, setAutoDayCycle] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [usingRealOsm, setUsingRealOsm] = useState(true);
  const [routeSnapVersion, setRouteSnapVersion] = useState(0);
  const [activeRegion, setActiveRegion] = useState<string>("Surabaya 3D");
  const [focusedMissionId, setFocusedMissionId] = useState<string | null>(null);

  // Decluttered HUD state: drawer closed by default so >85% of the 3D map is unobstructed!
  const [controlDrawerOpen, setControlDrawerOpen] = useState(false);
  const [bottomCardMode, setBottomCardMode] = useState<"dispatch" | "hospital" | "hidden">(
    "dispatch"
  );

  missionsRef.current = missions;
  const isNight = timeMode === "night";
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
    if (missions.length === 0) return null;
    return missions.find((m) => m.id === focusedMissionId) ?? missions[0];
  }, [missions, focusedMissionId]);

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

  useEffect(() => {
    let cancelled = false;
    missions.forEach((m) => {
      void resolveRoadSnappedRoute(m.nodePath, facilities).then(() => {
        if (!cancelled) setRouteSnapVersion((v) => v + 1);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [missions, facilities]);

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
        .map((m) => {
          const coords = getBestRouteCoordinatesSync(m.nodePath);
          if (coords.length < 2) return null;
          return {
            type: "Feature" as const,
            properties: {
              id: m.id,
              kind: m.kind,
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

  // Initialize high-detail OpenFreeMap Liberty 3D map locked to Surabaya–Mojokerto–Nganjuk–Malang
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl(assetPath("/maplibre-gl-worker.js"));

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OPENFREEMAP_LIBERTY_STYLE,
      center: REGION_CAMERA_PRESETS["Surabaya 3D"].center,
      zoom: REGION_CAMERA_PRESETS["Surabaya 3D"].zoom,
      pitch: REGION_CAMERA_PRESETS["Surabaya 3D"].pitch,
      bearing: REGION_CAMERA_PRESETS["Surabaya 3D"].bearing,
      maxBounds: EAST_JAVA_CORRIDOR_BOUNDS,
      maxPitch: 70,
      minZoom: 8.6,
      maxZoom: 17.8,
    });

    mapRef.current = map;

    const addSimulationOverlayLayers = (isRealVectorStyle: boolean) => {
      map.setLight({
        anchor: "viewport",
        color: ATMOSPHERE.day.lightColor,
        intensity: ATMOSPHERE.day.lightIntensity,
        position: ATMOSPHERE.day.lightPos,
      });

      // Ensure 3D buildings exist cleanly if Liberty doesn't already extrude them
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
            minzoom: 12.2,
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

      // Subtle translucent spotlight mask outside Surabaya–Mojokerto–Nganjuk–Malang
      if (!map.getSource("corridor-mask-src")) {
        map.addSource("corridor-mask-src", { type: "geojson", data: CORRIDOR_INVERSE_MASK });
        map.addLayer({
          id: "corridor-outside-mask",
          type: "fill",
          source: "corridor-mask-src",
          paint: { "fill-color": "#D8E4EE", "fill-opacity": 0.78 },
        });
      }

      if (!map.getSource("corridor-border-src")) {
        map.addSource("corridor-border-src", { type: "geojson", data: CORRIDOR_BORDER_LINE });
        map.addLayer({
          id: "corridor-border-line",
          type: "line",
          source: "corridor-border-src",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": "#0EA5E9",
            "line-width": 2.5,
            "line-opacity": 0.75,
            "line-dasharray": [3, 2],
          },
        });
      }

      // Jammed corridors & regional highway lines
      if (!map.getSource("suramed-roads")) {
        map.addSource("suramed-roads", { type: "geojson", data: roadsGeoJson });
        map.addLayer({
          id: "suramed-roads-highway",
          type: "line",
          source: "suramed-roads",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": [
              "case",
              ["get", "jammed"],
              "#F59E0B",
              ["get", "isHighway"],
              "#0EA5E9",
              "#94A3B8",
            ],
            "line-width": ["case", ["get", "jammed"], 5.5, ["get", "isHighway"], 2.8, 1.8],
            "line-opacity": ["case", ["get", "jammed"], 0.9, 0.42],
            "line-dasharray": [2, 1.5],
          },
        });
      }

      // Active Dijkstra Glowing Road Routes + Completed Trail
      if (!map.getSource("suramed-active-routes")) {
        map.addSource("suramed-active-routes", { type: "geojson", data: activeRoutesGeoJson });
        map.addLayer({
          id: "suramed-active-routes-glow",
          type: "line",
          source: "suramed-active-routes",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": ["case", ["==", ["get", "kind"], "blood"], "#EF4444", "#0EA5E9"],
            "line-width": 11,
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
            "line-color": ["case", ["==", ["get", "kind"], "blood"], "#EF4444", "#0F172A"],
            "line-width": 4.2,
            "line-opacity": 0.94,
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
            "line-color": ["case", ["==", ["get", "kind"], "blood"], "#FB7185", "#38BDF8"],
            "line-width": 5.5,
            "line-opacity": 0.95,
          },
        });
      }

      // Proportional Multi-Wing 3D Hospital & PMI Complexes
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
            "fill-extrusion-opacity": 0.95,
          },
        });
      }

      // Live Moving Vehicles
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
            "circle-radius": 16,
            "circle-color": ["case", ["==", ["get", "kind"], "blood"], "#EF4444", "#38BDF8"],
            "circle-opacity": 0.34,
          },
        });
        map.addLayer({
          id: "suramed-vehicles-core",
          type: "circle",
          source: "suramed-vehicles",
          paint: {
            "circle-radius": 7.5,
            "circle-color": ["case", ["==", ["get", "kind"], "blood"], "#DC2626", "#0284C7"],
            "circle-stroke-width": 2.6,
            "circle-stroke-color": "#FFFFFF",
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

    return () => {
      clearTimeout(fallbackTimer);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply Morning / Day / Night lighting WITHOUT destroying OpenFreeMap Liberty map detail!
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

    if (map.getLayer("corridor-outside-mask")) {
      map.setPaintProperty("corridor-outside-mask", "fill-color", cfg.maskColor);
    }
    if (map.getLayer("corridor-border-line")) {
      map.setPaintProperty("corridor-border-line", "line-color", cfg.borderColor);
    }
    if (map.getLayer("suramed-active-routes-line")) {
      map.setPaintProperty("suramed-active-routes-line", "line-color", [
        "case",
        ["==", ["get", "kind"], "blood"],
        "#EF4444",
        cfg.referralRoute,
      ]);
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

  // Clean Floating Facility Callout Pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    facilities.forEach((fac) => {
      const el = document.createElement("button");
      el.type = "button";
      const isSelected = fac.id === selectedRsId;
      const isPmi = fac.type === "PMI";
      const rsIcuUsed = patients.filter(
        (p) => p.hospitalId === fac.id && p.stage === "ICU"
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

      el.className = "focus:outline-none cursor-pointer";
      el.innerHTML = `
        <div style="
          display:flex;align-items:center;gap:6px;
          padding:5px 9px;border-radius:10px;
          background:${darkBadge ? "rgba(15,23,42,0.94)" : "rgba(255,255,255,0.96)"};
          color:${darkBadge ? "#FFFFFF" : "#0F172A"};
          border:1.5px solid ${isSelected ? "#F59E0B" : isPmi ? "#0EA5E9" : "rgba(148,163,184,0.45)"};
          box-shadow:0 6px 18px rgba(15,23,42,0.16);
          font-size:11px;font-weight:700;white-space:nowrap;
          transform:translateY(-6px);
        ">
          <span style="width:7px;height:7px;border-radius:999px;background:${dotColor};display:inline-block;"></span>
          <span>${fac.shortName}</span>
          <span style="opacity:0.75;font-weight:600;">${
            isPmi ? `${fac.bloodStockBags} ktg` : `${rsIcuFree} ICU`
          }</span>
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
          duration: 850,
        });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([fac.lng, fac.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [mapReady, facilities, patients, selectedRsId, is3D, isNight, onSelectFacility]);

  // 60 FPS Vehicle Animation (Auto-pauses when browser tab is hidden to save CPU/GPU!)
  useEffect(() => {
    if (!mapReady) return;
    let rafId = 0;

    const animate = () => {
      if (!document.hidden && mapRef.current) {
        const map = mapRef.current;
        const now = Date.now();
        const activeList = missionsRef.current;

        const vehSrc = map.getSource("suramed-vehicles") as maplibregl.GeoJSONSource | undefined;
        const trailSrc = map.getSource("suramed-traveled-routes") as
          | maplibregl.GeoJSONSource
          | undefined;

        const vehicleFeatures: GeoJSON.Feature[] = [];
        const trailFeatures: GeoJSON.Feature[] = [];

        activeList.forEach((m) => {
          const coords = getBestRouteCoordinatesSync(m.nodePath);
          if (coords.length < 2) return;

          const rawT = (now - m.startedAt) / m.durationMs;
          if (rawT >= 1 && m.status === "In Transit" && !arrivedIdsRef.current.has(m.id)) {
            arrivedIdsRef.current.add(m.id);
            onMissionArrivedRef.current(m.id);
          }

          const t = m.status === "Tiba di Tujuan" ? 1 : Math.min(1, Math.max(0, rawT));
          const { point } = interpolateAlongPolyline(coords, t);
          const { traveled } = splitPolylineAtProgress(coords, t);

          vehicleFeatures.push({
            type: "Feature",
            properties: { id: m.id, kind: m.kind, code: m.code },
            geometry: { type: "Point", coordinates: point },
          });

          if (traveled.length >= 2) {
            trailFeatures.push({
              type: "Feature",
              properties: { id: m.id, kind: m.kind },
              geometry: { type: "LineString", coordinates: traveled },
            });
          }

          if (activeMission && m.id === activeMission.id) {
            const pct = Math.min(100, Math.max(4, Math.round(t * 100)));
            if (progressFillRef.current) progressFillRef.current.style.width = `${pct}%`;
            if (progressTextRef.current) progressTextRef.current.textContent = `${pct}%`;
          }
        });

        vehSrc?.setData({ type: "FeatureCollection", features: vehicleFeatures });
        trailSrc?.setData({ type: "FeatureCollection", features: trailFeatures });
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [mapReady, activeMission]);

  const flyToRegion = (regionKey: string) => {
    setActiveRegion(regionKey);
    const preset = REGION_CAMERA_PRESETS[regionKey];
    if (!preset || !mapRef.current) return;
    mapRef.current.flyTo({
      ...preset,
      pitch: is3D ? preset.pitch : 0,
      duration: 900,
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
      zoom: 14.8,
      pitch: is3D ? 58 : 0,
      duration: 900,
    });
  };

  const toggle3DMode = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    mapRef.current?.easeTo({
      pitch: next3D ? 58 : 0,
      bearing: next3D ? -18 : 0,
      duration: 550,
    });
  };

  const handleFollowActiveMission = () => {
    if (!activeMission || !mapRef.current) return;
    const coords = getBestRouteCoordinatesSync(activeMission.nodePath);
    if (coords.length < 2) return;
    const t = Math.min(1, Math.max(0, (Date.now() - activeMission.startedAt) / activeMission.durationMs));
    const { point } = interpolateAlongPolyline(coords, t);
    mapRef.current.flyTo({
      center: point,
      zoom: activeMission.distanceKm > 20 ? 11.8 : 15.2,
      pitch: 58,
      duration: 850,
    });
  };

  const isTolMalangJammed = jammedEdgeIds.includes("jemursari-malang");
  const isKertajayaJammed = jammedEdgeIds.includes("soetomo-premier");
  const selIgdPatients = selectedHospitalPatients.filter((p) => p.stage === "IGD");
  const selIcuPatients = selectedHospitalPatients.filter((p) => p.stage === "ICU");

  const hudSurface = isNight
    ? "bg-slate-900/92 text-slate-100 border-slate-700/80"
    : "bg-white/95 text-slate-900 border-slate-200/80";

  return (
    <section className="relative w-full h-screen min-h-[640px] overflow-hidden bg-[#DCE6F0]">
      {/* FULL-SCREEN HIGH-DETAIL 3D WEBGL MAP (Atmosphere filter preserves 100% map detail!) */}
      <div
        ref={mapContainerRef}
        className="w-full h-full transition-[filter] duration-700"
        style={{ filter: currentAtmo.canvasFilter }}
      />

      {/* SINGLE SLIM FLOATING TOP BAR (Clean, Spacious — Zero Clutter!) */}
      <div className="absolute top-4 left-4 right-16 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div
          className={`pointer-events-auto inline-flex flex-wrap items-center gap-1.5 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border ${hudSurface}`}
        >
          {canControlSandbox && (
            <button
              onClick={onToggleSim}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                simRunning
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {simRunning ? "Live" : "Play"}
            </button>
          )}

          {/* Compact Region Dropdown */}
          <select
            value={activeRegion}
            onChange={(e) => flyToRegion(e.target.value)}
            aria-label="Pilih Wilayah Koridor"
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border focus:outline-none cursor-pointer ${
              isNight
                ? "bg-slate-800 text-white border-slate-700"
                : "bg-slate-50 text-slate-800 border-slate-200"
            }`}
          >
            {Object.keys(REGION_CAMERA_PRESETS).map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>

          {/* Compact Morning / Day / Night Icon Strip */}
          <div className="inline-flex items-center gap-0.5 pl-1 border-l border-slate-200/40">
            <button
              onClick={() => {
                setAutoDayCycle(false);
                setTimeMode("morning");
              }}
              title="Mode Pagi (06:30)"
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                timeMode === "morning"
                  ? "bg-amber-400 text-slate-950"
                  : "opacity-65 hover:opacity-100"
              }`}
            >
              <Sunrise className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setAutoDayCycle(false);
                setTimeMode("day");
              }}
              title="Mode Siang (12:30)"
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                timeMode === "day" ? "bg-sky-500 text-white" : "opacity-65 hover:opacity-100"
              }`}
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setAutoDayCycle(false);
                setTimeMode("night");
              }}
              title="Mode Malam (20:30)"
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                timeMode === "night" ? "bg-indigo-500 text-white" : "opacity-65 hover:opacity-100"
              }`}
            >
              <Moon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAutoDayCycle((v) => !v)}
              title="Auto Siklus Pagi → Siang → Malam"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                autoDayCycle
                  ? "bg-emerald-500 text-white"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{currentAtmo.clockText}</span>
            </button>
          </div>

          {/* Single Drawer Toggle for Events & Scenario Controls */}
          <button
            onClick={() => setControlDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              controlDrawerOpen
                ? "bg-[#2B9FD9] text-white border-[#2B9FD9]"
                : isNight
                  ? "bg-slate-800 text-slate-200 border-slate-700"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Kontrol &amp; Event ({simEvents.length})</span>
          </button>
        </div>
      </div>

      {/* ON-DEMAND COLLAPSIBLE CONTROL & LIVE EVENT DRAWER (Hidden by default -> Zero Clutter!) */}
      {controlDrawerOpen && (
        <div
          className={`absolute top-20 left-4 w-[330px] z-20 backdrop-blur-md rounded-2xl p-4 shadow-2xl border space-y-3.5 ${hudSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              Kontrol Skenario &amp; Live Event
            </span>
            <button
              onClick={() => setControlDrawerOpen(false)}
              className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scenario Buttons */}
          <div className="grid grid-cols-2 gap-1.5">
            {canControlSandbox && (
              <button
                onClick={onTriggerEmergency}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30 hover:bg-rose-500/25 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                Lonjakan DBD
              </button>
            )}
            <button
              onClick={() => onToggleRoadJam("soetomo-premier")}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                isKertajayaJammed
                  ? "bg-amber-500/20 text-amber-500 border-amber-400/50"
                  : isNight
                    ? "bg-slate-800 text-slate-300 border-slate-700"
                    : "bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {isKertajayaJammed ? "Macet SBY: ON" : "Macet SBY"}
            </button>
            <button
              onClick={() => onToggleRoadJam("jemursari-malang")}
              className={`col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                isTolMalangJammed
                  ? "bg-amber-500/20 text-amber-500 border-amber-400/50"
                  : isNight
                    ? "bg-slate-800 text-slate-300 border-slate-700"
                    : "bg-slate-50 text-slate-600 border-slate-200"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {isTolMalangJammed
                ? "Macet Tol Surabaya–Malang: ON (Dialihkan)"
                : "Simulasi Macet Tol Surabaya–Malang"}
            </button>
          </div>

          {/* Live Event List */}
          <div className="space-y-1.5 pt-2 border-t border-slate-200/20 max-h-[210px] overflow-y-auto">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase opacity-65">
              <span>Aktivitas Simulasi</span>
              <span>{usingRealOsm ? "OSM Liberty 3D" : "3D Lokal"}</span>
            </div>
            {simEvents.slice(0, 5).map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => flyToFacilityById(ev.targetFacilityId)}
                className={`w-full text-left p-2 rounded-xl border transition cursor-pointer ${
                  isNight
                    ? "bg-slate-800/80 border-slate-700 hover:border-sky-500"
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
        className={`absolute top-4 right-4 z-10 flex flex-col gap-1.5 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border ${hudSurface}`}
      >
        <button
          onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
          title="Zoom In"
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
            isNight ? "bg-slate-800 hover:bg-slate-700" : "bg-slate-50 hover:bg-sky-50"
          }`}
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
          title="Zoom Out"
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
            isNight ? "bg-slate-800 hover:bg-slate-700" : "bg-slate-50 hover:bg-sky-50"
          }`}
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={toggle3DMode}
          title={is3D ? "Ubah ke 2D" : "Aktifkan 3D"}
          className={`w-9 h-9 rounded-xl flex items-center justify-center text-[11px] font-extrabold transition cursor-pointer ${
            is3D ? "bg-[#2B9FD9] text-white" : isNight ? "bg-slate-800" : "bg-slate-50"
          }`}
        >
          {is3D ? "3D" : "2D"}
        </button>
        <button
          onClick={() => flyToRegion("Koridor Jatim")}
          title="Overview Koridor Surabaya–Mojokerto–Nganjuk–Malang"
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
            isNight ? "bg-slate-800 hover:bg-slate-700" : "bg-slate-50 hover:bg-sky-50"
          }`}
        >
          <Compass className="w-4 h-4" />
        </button>
      </div>

      {/* SINGLE COMPACT BOTTOM-LEFT FLOATING CARD (Morphs cleanly between Dispatch Tracker & Hospital Sheet!) */}
      {bottomCardMode === "hidden" ? (
        <button
          onClick={() => setBottomCardMode("dispatch")}
          className={`absolute bottom-4 left-4 z-10 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold shadow-xl border backdrop-blur-md cursor-pointer ${hudSurface}`}
        >
          <Truck className="w-4 h-4 text-[#2B9FD9]" />
          Tampilkan Tracker ({missions.length})
        </button>
      ) : (
        <div
          className={`absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[355px] z-10 backdrop-blur-md rounded-[22px] p-4 shadow-2xl border space-y-3 ${hudSurface}`}
        >
          {/* Compact Card Mode Tabs + Minimize Button */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/20">
            <div className="inline-flex items-center gap-1">
              <button
                onClick={() => setBottomCardMode("dispatch")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  bottomCardMode === "dispatch"
                    ? "bg-[#2B9FD9] text-white"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                Live Tracker
              </button>
              <button
                onClick={() => setBottomCardMode("hospital")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                  bottomCardMode === "hospital"
                    ? "bg-[#2B9FD9] text-white"
                    : "opacity-65 hover:opacity-100"
                }`}
              >
                Info RS Terpilih
              </button>
            </div>
            <button
              onClick={() => setBottomCardMode("hidden")}
              title="Sembunyikan kartu untuk tampilan penuh"
              className="p-1 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {bottomCardMode === "dispatch" && activeMission && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      activeMission.kind === "blood"
                        ? "bg-rose-500/15 text-rose-500"
                        : "bg-sky-500/15 text-sky-500"
                    }`}
                  >
                    {activeMission.kind === "blood" ? (
                      <Droplets className="w-4 h-4" />
                    ) : (
                      <Truck className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{activeMission.toName}</p>
                    <p className="text-[11px] opacity-65 truncate">
                      {activeMission.cargoLabel} · {activeMission.distanceKm} km
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleFollowActiveMission}
                  title="Ikuti kendaraan di peta 3D"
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
                    className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EF4444]"
                    style={{ width: "45%" }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold opacity-70">
                  <span className="truncate">{activeMission.fromName}</span>
                  <span ref={progressTextRef} className="font-extrabold opacity-100">
                    45%
                  </span>
                  <span>{activeMission.status === "Tiba di Tujuan" ? "Tiba ✓" : `~${activeMission.etaMinutes}m`}</span>
                </div>
              </div>

              {missions.length > 1 && (
                <div className="grid grid-cols-3 gap-1">
                  {missions.slice(0, 3).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setFocusedMissionId(m.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border truncate cursor-pointer ${
                        activeMission.id === m.id
                          ? "bg-slate-900 text-white border-slate-900"
                          : isNight
                            ? "bg-slate-800 text-slate-300 border-slate-700"
                            : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                      title={`${m.code} → ${m.toName}`}
                    >
                      {m.toName.replace("RS ", "").replace("RSAL ", "").replace("RSUD ", "").replace("RSSA ", "")}
                    </button>
                  ))}
                </div>
              )}

              <p className="text-[10px] font-mono opacity-75 truncate flex items-center gap-1">
                <Navigation className="w-3 h-3 text-[#2B9FD9] shrink-0" />
                {activeMission.nodePath
                  .map((id) => facilities.find((f) => f.id === id)?.shortName ?? id)
                  .join(" → ")}
              </p>
            </div>
          )}

          {bottomCardMode === "hospital" && (
            <div className="space-y-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-500">
                  {selectedFacility.region} · {selectedFacility.district}
                </p>
                <p className="text-sm font-extrabold truncate">{selectedFacility.name}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className={`p-2 rounded-xl ${isNight ? "bg-slate-800" : "bg-[#F4F8FD]"}`}>
                  <span className="text-[10px] font-bold opacity-60 block">Antrean IGD</span>
                  <span className="text-sm font-extrabold">{selIgdPatients.length}</span>
                </div>
                <div className={`p-2 rounded-xl ${isNight ? "bg-slate-800" : "bg-[#F4F8FD]"}`}>
                  <span className="text-[10px] font-bold opacity-60 block">Bed ICU</span>
                  <span className="text-sm font-extrabold text-emerald-500">
                    {Math.max(0, selectedFacility.icuTotal - selIcuPatients.length)}/
                    {selectedFacility.icuTotal}
                  </span>
                </div>
                <div className={`p-2 rounded-xl ${isNight ? "bg-slate-800" : "bg-[#F4F8FD]"}`}>
                  <span className="text-[10px] font-bold opacity-60 block">Darah RS</span>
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
                  disabled={!canOperatePmi}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 cursor-pointer disabled:opacity-40"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  Kirim O- PMI
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
});

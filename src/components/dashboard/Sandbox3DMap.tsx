"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Activity,
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Droplets,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { BloodStockItem, HospitalFacility } from "@/data/surabayaSeed";
import { PatientRecord } from "@/data/patientRecords";
import { assetPath } from "@/lib/assetPath";
import {
  buildPathCoordinates,
  buildSurabayaArchitecturalCity,
  createBuildingFootprint,
  LngLat,
  PrecomputedPolyline,
  precomputePolyline,
  samplePrecomputedPolyline,
  SURABAYA_AMBIENT_STREETS,
  SURABAYA_CENTER,
  SURABAYA_PARKS,
  SURABAYA_ROAD_SEGMENTS,
  SURABAYA_WATERWAYS,
} from "@/data/surabayaRoadGeometry";
import { LiveDispatchMission } from "./types";

interface Sandbox3DMapProps {
  facilities: HospitalFacility[];
  patients: PatientRecord[];
  selectedRsId: string;
  simRunning: boolean;
  canControlSandbox: boolean;
  canOperatePmi: boolean;
  missions: LiveDispatchMission[];
  jammedEdgeIds: string[];
  onSelectFacility: (id: string) => void;
  onOpenHospitalClinical: (id: string) => void;
  onDispatchBlood: (rsId: string, bloodType?: BloodStockItem["type"]) => void;
  onToggleSim: () => void;
  onTriggerEmergency: () => void;
  onToggleRoadJam: (edgeId: string) => void;
}

const REGION_CAMERA_PRESETS: Record<
  string,
  { center: LngLat; zoom: number; pitch: number; bearing: number }
> = {
  "Pusat (3D)": { center: [112.752, -7.268], zoom: 14.4, pitch: 58, bearing: -18 },
  "Semua Surabaya": { center: SURABAYA_CENTER, zoom: 12.9, pitch: 54, bearing: -14 },
  Timur: { center: [112.775, -7.287], zoom: 14.0, pitch: 56, bearing: -22 },
  Selatan: { center: [112.74, -7.315], zoom: 14.2, pitch: 56, bearing: 10 },
};

const OPENFREEMAP_POSITRON_STYLE = "https://tiles.openfreemap.org/styles/positron";

export const Sandbox3DMap = memo(function Sandbox3DMap({
  facilities,
  patients,
  selectedRsId,
  simRunning,
  canControlSandbox,
  canOperatePmi,
  missions,
  jammedEdgeIds,
  onSelectFacility,
  onOpenHospitalClinical,
  onDispatchBlood,
  onToggleSim,
  onTriggerEmergency,
  onToggleRoadJam,
}: Sandbox3DMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersMapRef = useRef<
    Map<
      string,
      {
        marker: maplibregl.Marker;
        cardEl: HTMLDivElement;
        dotEl: HTMLSpanElement;
        statEl: HTMLSpanElement;
      }
    >
  >(new Map());
  const missionsRef = useRef<LiveDispatchMission[]>(missions);
  const missionPolyMapRef = useRef<Map<string, PrecomputedPolyline>>(new Map());
  const activeMissionRef = useRef<LiveDispatchMission | null>(null);
  const facilitiesRef = useRef<HospitalFacility[]>(facilities);
  const is3DRef = useRef<boolean>(true);
  const onSelectFacilityRef = useRef(onSelectFacility);
  const lastProgressPctRef = useRef<number>(-1);
  const fallbackActivatedRef = useRef(false);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);

  const [is3D, setIs3D] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [usingRealOsm, setUsingRealOsm] = useState(true);
  const [activeRegion, setActiveRegion] = useState<string>("Pusat (3D)");
  const [focusedMissionId, setFocusedMissionId] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [showInspectorCard, setShowInspectorCard] = useState(true);

  missionsRef.current = missions;
  facilitiesRef.current = facilities;
  is3DRef.current = is3D;
  onSelectFacilityRef.current = onSelectFacility;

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
  activeMissionRef.current = activeMission;

  const missionPolyMap = useMemo(() => {
    const map = new Map<string, PrecomputedPolyline>();
    missions.forEach((m) => {
      const coords = buildPathCoordinates(m.nodePath);
      if (coords.length >= 2) {
        map.set(m.id, precomputePolyline(coords));
      }
    });
    return map;
  }, [missions]);
  missionPolyMapRef.current = missionPolyMap;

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

  const roadsGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    return {
      type: "FeatureCollection",
      features: SURABAYA_ROAD_SEGMENTS.map((seg) => ({
        type: "Feature",
        properties: {
          id: seg.id,
          roadName: seg.roadName,
          jammed: jammedEdgeIds.includes(seg.id),
        },
        geometry: {
          type: "LineString",
          coordinates: seg.coordinates,
        },
      })),
    };
  }, [jammedEdgeIds]);

  const activeRoutesGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    return {
      type: "FeatureCollection",
      features: missions
        .map((m) => {
          const coords = buildPathCoordinates(m.nodePath);
          if (coords.length < 2) return null;
          return {
            type: "Feature" as const,
            properties: {
              id: m.id,
              kind: m.kind,
              isFocused: activeMission?.id === m.id,
            },
            geometry: {
              type: "LineString" as const,
              coordinates: coords,
            },
          };
        })
        .filter((f): f is NonNullable<typeof f> => f !== null),
    };
  }, [missions, activeMission]);

  // Crisp architectural 3D highlight pads at each RS/PMI (Ref 2 golden highlight block)
  const facilityHighlightsGeoJson = useMemo<GeoJSON.FeatureCollection>(() => {
    return {
      type: "FeatureCollection",
      features: facilities.map((fac) => {
        const isSelected = fac.id === selectedRsId;
        const isDest = activeMission?.toId === fac.id;
        const color =
          isSelected || isDest
            ? "#F59E0B"
            : fac.type === "PMI"
              ? "#0EA5E9"
              : fac.status === "kritis"
                ? "#EF4444"
                : "#10B981";
        const height = isSelected || isDest ? 56 : fac.type === "PMI" ? 44 : 34;
        return {
          type: "Feature",
          properties: {
            id: fac.id,
            lng: fac.lng,
            lat: fac.lat,
            name: fac.shortName,
            color,
            height,
          },
          geometry: {
            type: "Polygon",
            coordinates: [createBuildingFootprint(fac.lng, fac.lat, 0.00095, 0.00072)],
          },
        };
      }),
    };
  }, [facilities, selectedRsId, activeMission]);

  const roadsGeoJsonRef = useRef(roadsGeoJson);
  const activeRoutesGeoJsonRef = useRef(activeRoutesGeoJson);
  const facilityHighlightsGeoJsonRef = useRef(facilityHighlightsGeoJson);
  roadsGeoJsonRef.current = roadsGeoJson;
  activeRoutesGeoJsonRef.current = activeRoutesGeoJson;
  facilityHighlightsGeoJsonRef.current = facilityHighlightsGeoJson;

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl(assetPath("/maplibre-gl-worker.js"));

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OPENFREEMAP_POSITRON_STYLE,
      center: REGION_CAMERA_PRESETS["Pusat (3D)"].center,
      zoom: REGION_CAMERA_PRESETS["Pusat (3D)"].zoom,
      pitch: REGION_CAMERA_PRESETS["Pusat (3D)"].pitch,
      bearing: REGION_CAMERA_PRESETS["Pusat (3D)"].bearing,
      maxPitch: 72,
      minZoom: 11.4,
      maxZoom: 18,
      canvasContextAttributes: { antialias: true, powerPreference: "high-performance" },
      fadeDuration: 150,
      maxTileCacheSize: 50,
    });

    mapRef.current = map;

    const addSimulationOverlayLayers = (isRealVectorStyle: boolean) => {
      // Directional studio lighting for crisp white 3D architectural shadows (Ref 1 & 2)
      map.setLight({
        anchor: "viewport",
        color: "#FFFFFF",
        intensity: 0.42,
        position: [1.5, 210, 46],
      });

      const styleLayers = map.getStyle()?.layers ?? [];
      const firstSymbolId = styleLayers.find(
        (l: { id: string; type: string }) => l.type === "symbol"
      )?.id;

      // 1. REAL OpenStreetMap 3D Surabaya Buildings (fill-extrusion over openmaptiles!)
      if (isRealVectorStyle && map.getSource("openmaptiles") && !map.getLayer("surabaya-real-3d-buildings")) {
        map.addLayer(
          {
            id: "surabaya-real-3d-buildings",
            source: "openmaptiles",
            "source-layer": "building",
            type: "fill-extrusion",
            minzoom: 12.5,
            paint: {
              "fill-extrusion-color": [
                "interpolate",
                ["linear"],
                ["coalesce", ["get", "render_height"], 12],
                0,
                "#F1F5F9",
                20,
                "#FFFFFF",
                65,
                "#E2E8F0",
              ],
              "fill-extrusion-height": [
                "interpolate",
                ["linear"],
                ["zoom"],
                12.5,
                0,
                13.4,
                ["coalesce", ["get", "render_height"], 12],
              ],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.94,
            },
          },
          firstSymbolId
        );
      }

      // 2. Graph Corridor Roads + Jammed Corridor Indicator
      if (!map.getSource("suramed-roads")) {
        map.addSource("suramed-roads", { type: "geojson", data: roadsGeoJsonRef.current });
        map.addLayer({
          id: "suramed-roads-jam",
          type: "line",
          source: "suramed-roads",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": ["case", ["get", "jammed"], "#F59E0B", "#94A3B8"],
            "line-width": ["case", ["get", "jammed"], 6, 2.2],
            "line-opacity": ["case", ["get", "jammed"], 0.85, 0.35],
            "line-dasharray": [2, 1.5],
          },
        });
      }

      // 3. Active Dijkstra Glowing Emergency & Referral Routes
      if (!map.getSource("suramed-active-routes")) {
        map.addSource("suramed-active-routes", {
          type: "geojson",
          data: activeRoutesGeoJsonRef.current,
        });
        map.addLayer({
          id: "suramed-active-routes-glow",
          type: "line",
          source: "suramed-active-routes",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": ["case", ["==", ["get", "kind"], "blood"], "#EF4444", "#0EA5E9"],
            "line-width": 13,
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
            "line-width": 4.8,
            "line-opacity": 0.96,
          },
        });
      }

      // 4. Colored 3D Highlight Pads at RS & PMI Facilities
      if (!map.getSource("suramed-facility-3d")) {
        map.addSource("suramed-facility-3d", {
          type: "geojson",
          data: facilityHighlightsGeoJsonRef.current,
        });
        map.addLayer({
          id: "suramed-facility-extrusion",
          type: "fill-extrusion",
          source: "suramed-facility-3d",
          paint: {
            "fill-extrusion-color": ["get", "color"],
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-base": 0,
            "fill-extrusion-opacity": 0.9,
          },
        });

        map.on("click", "suramed-facility-extrusion", (e) => {
          const props = e.features?.[0]?.properties as
            | { id?: string; lng?: number; lat?: number }
            | undefined;
          if (!props?.id) return;
          onSelectFacilityRef.current(props.id);
          setShowInspectorCard(true);
          if (typeof props.lng === "number" && typeof props.lat === "number") {
            map.flyTo({
              center: [props.lng, props.lat],
              zoom: 15.6,
              pitch: is3DRef.current ? 60 : 0,
              duration: 850,
            });
          }
        });

        map.on("mouseenter", "suramed-facility-extrusion", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "suramed-facility-extrusion", () => {
          map.getCanvas().style.cursor = "";
        });
      }

      // 5. Smooth Live Animated Couriers & Ambulances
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
            "circle-color": ["case", ["==", ["get", "kind"], "blood"], "#EF4444", "#0EA5E9"],
            "circle-opacity": 0.32,
          },
        });
        map.addLayer({
          id: "suramed-vehicles-core",
          type: "circle",
          source: "suramed-vehicles",
          paint: {
            "circle-radius": 8,
            "circle-color": ["case", ["==", ["get", "kind"], "blood"], "#DC2626", "#0F172A"],
            "circle-stroke-width": 2.5,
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
      const lazyCityGeoJson = buildSurabayaArchitecturalCity(
        facilitiesRef.current.map((f) => ({ lng: f.lng, lat: f.lat }))
      );
      map.setStyle({
        version: 8,
        sources: {
          "surabaya-parks": { type: "geojson", data: SURABAYA_PARKS },
          "surabaya-water": { type: "geojson", data: SURABAYA_WATERWAYS },
          "surabaya-ambient-streets": { type: "geojson", data: ambientStreetsGeoJson },
          "surabaya-arch-city": { type: "geojson", data: lazyCityGeoJson },
        },
        layers: [
          { id: "bg", type: "background", paint: { "background-color": "#E9EEF4" } },
          {
            id: "parks",
            type: "fill",
            source: "surabaya-parks",
            paint: { "fill-color": "#D7EFE0", "fill-opacity": 0.85 },
          },
          {
            id: "water",
            type: "line",
            source: "surabaya-water",
            layout: { "line-join": "round", "line-cap": "round" },
            paint: { "line-color": "#CBE0F2", "line-width": 16 },
          },
          {
            id: "streets-casing",
            type: "line",
            source: "surabaya-ambient-streets",
            paint: { "line-color": "#D3DCE6", "line-width": 8 },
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

    // Only fallback to local 3D city if remote OpenFreeMap style genuinely fails to load
    const fallbackTimer = setTimeout(() => {
      if (!map.getSource("openmaptiles")) activateOfflineFallback();
    }, 9000);

    map.on("error", () => {
      if (!map.getSource("openmaptiles") && !map.isStyleLoaded()) {
        activateOfflineFallback();
      }
    });

    return () => {
      clearTimeout(fallbackTimer);
      markersMapRef.current.forEach((entry) => entry.marker.remove());
      markersMapRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync dynamic GeoJSON layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const roadsSrc = map.getSource("suramed-roads") as maplibregl.GeoJSONSource | undefined;
    roadsSrc?.setData(roadsGeoJson);

    const routesSrc = map.getSource("suramed-active-routes") as
      | maplibregl.GeoJSONSource
      | undefined;
    routesSrc?.setData(activeRoutesGeoJson);

    const bldSrc = map.getSource("suramed-facility-3d") as maplibregl.GeoJSONSource | undefined;
    bldSrc?.setData(facilityHighlightsGeoJson);
  }, [mapReady, roadsGeoJson, activeRoutesGeoJson, facilityHighlightsGeoJson]);

  // Smart-City Floating Facility Callout Pins (Persistent DOM nodes updated in-place)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const countsMap = new Map<string, { igd: number; icu: number }>();
    for (let i = 0; i < patients.length; i++) {
      const p = patients[i];
      if (p.stage !== "IGD" && p.stage !== "ICU") continue;
      let entry = countsMap.get(p.hospitalId);
      if (!entry) {
        entry = { igd: 0, icu: 0 };
        countsMap.set(p.hospitalId, entry);
      }
      if (p.stage === "IGD") entry.igd += 1;
      else entry.icu += 1;
    }

    const activeIds = new Set<string>();

    facilities.forEach((fac) => {
      activeIds.add(fac.id);
      const isSelected = fac.id === selectedRsId;
      const isPmi = fac.type === "PMI";
      const counts = countsMap.get(fac.id);
      const rsIgdCount = counts?.igd ?? 0;
      const rsIcuFree = Math.max(0, fac.icuTotal - (counts?.icu ?? 0));

      const dotColor = isPmi
        ? "#38BDF8"
        : fac.status === "kritis"
          ? "#EF4444"
          : fac.status === "padat"
            ? "#F59E0B"
            : "#10B981";

      const statText = isPmi
        ? `${fac.bloodStockBags} ktg`
        : `${rsIgdCount} IGD · ${rsIcuFree} ICU`;

      let existing = markersMapRef.current.get(fac.id);
      if (!existing) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "focus:outline-none cursor-pointer";

        const cardEl = document.createElement("div");
        cardEl.style.cssText =
          "display:flex;align-items:center;gap:7px;padding:6px 11px;border-radius:11px;box-shadow:0 10px 25px rgba(15,23,42,0.18);font-size:11px;font-weight:700;white-space:nowrap;transform:translateY(-8px);";

        const dotEl = document.createElement("span");
        dotEl.style.cssText = "width:8px;height:8px;border-radius:999px;display:inline-block;";

        const nameEl = document.createElement("span");
        nameEl.textContent = fac.shortName;

        const statEl = document.createElement("span");
        statEl.style.cssText = "opacity:0.78;font-weight:600;";

        cardEl.appendChild(dotEl);
        cardEl.appendChild(nameEl);
        cardEl.appendChild(statEl);
        el.appendChild(cardEl);

        const facId = fac.id;
        const facLng = fac.lng;
        const facLat = fac.lat;
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelectFacilityRef.current(facId);
          setShowInspectorCard(true);
          map.flyTo({
            center: [facLng, facLat],
            zoom: 15.6,
            pitch: is3DRef.current ? 60 : 0,
            duration: 850,
          });
        });

        const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat([fac.lng, fac.lat])
          .addTo(map);

        existing = { marker, cardEl, dotEl, statEl };
        markersMapRef.current.set(fac.id, existing);
      }

      existing.cardEl.style.background =
        isPmi || isSelected ? "#0F172A" : "rgba(255,255,255,0.97)";
      existing.cardEl.style.color = isPmi || isSelected ? "#FFFFFF" : "#0F172A";
      existing.cardEl.style.border = `1.5px solid ${
        isSelected ? "#F59E0B" : isPmi ? "#0EA5E9" : "rgba(148,163,184,0.4)"
      }`;
      existing.dotEl.style.background = dotColor;
      existing.statEl.textContent = statText;
    });

    for (const [id, entry] of markersMapRef.current.entries()) {
      if (!activeIds.has(id)) {
        entry.marker.remove();
        markersMapRef.current.delete(id);
      }
    }
  }, [mapReady, facilities, patients, selectedRsId]);

  // ~30 FPS Throttled Zero-Allocation Vehicle Animation Loop (Visibility-Aware)
  useEffect(() => {
    if (!mapReady) return;
    let rafId = 0;
    let lastFrameTime = 0;
    let hadVehicles = false;

    const animate = (timestamp: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;
      if (timestamp - lastFrameTime < 33) return;
      lastFrameTime = timestamp;

      const map = mapRef.current;
      if (!map) return;

      const vehSrc = map.getSource("suramed-vehicles") as maplibregl.GeoJSONSource | undefined;
      if (!vehSrc) return;

      const activeList = missionsRef.current;
      if (activeList.length === 0) {
        if (hadVehicles) {
          vehSrc.setData({ type: "FeatureCollection", features: [] });
          hadVehicles = false;
        }
        return;
      }

      const now = Date.now();
      const polyMap = missionPolyMapRef.current;
      const currentFocused = activeMissionRef.current;
      const features: GeoJSON.Feature[] = [];

      for (let i = 0; i < activeList.length; i++) {
        const m = activeList[i];
        const poly = polyMap.get(m.id);
        if (!poly) continue;
        const rawT = (now - m.startedAt) / m.durationMs;
        const t = rawT >= 1 ? ((now - m.startedAt) % m.durationMs) / m.durationMs : rawT;
        const { point } = samplePrecomputedPolyline(poly, t);
        features.push({
          type: "Feature",
          properties: { id: m.id, kind: m.kind, code: m.code },
          geometry: { type: "Point", coordinates: point },
        });

        if (currentFocused && m.id === currentFocused.id) {
          const pct = Math.min(100, Math.max(4, Math.round(t * 100)));
          if (pct !== lastProgressPctRef.current) {
            lastProgressPctRef.current = pct;
            if (progressFillRef.current) progressFillRef.current.style.width = `${pct}%`;
            if (progressTextRef.current) progressTextRef.current.textContent = `${pct}%`;
          }
        }
      }

      vehSrc.setData({ type: "FeatureCollection", features });
      hadVehicles = true;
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
      duration: 900,
    });
  };

  const toggle3DMode = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    mapRef.current?.easeTo({
      pitch: next3D ? 58 : 0,
      bearing: next3D ? -18 : 0,
      duration: 600,
    });
  };

  const handleFollowActiveMission = () => {
    if (!activeMission || !mapRef.current) return;
    const poly = missionPolyMapRef.current.get(activeMission.id);
    if (!poly) return;
    const t =
      ((Date.now() - activeMission.startedAt) % activeMission.durationMs) /
      activeMission.durationMs;
    const { point } = samplePrecomputedPolyline(poly, t);
    mapRef.current.flyTo({
      center: point,
      zoom: 15.5,
      pitch: 60,
      duration: 850,
    });
  };

  const isKertajayaJammed = jammedEdgeIds.includes("soetomo-premier");
  const selIgdPatients = selectedHospitalPatients.filter((p) => p.stage === "IGD");
  const selIcuPatients = selectedHospitalPatients.filter((p) => p.stage === "ICU");

  return (
    <section className="relative w-full h-[calc(100vh-68px)] lg:h-screen min-h-[560px] overflow-hidden bg-[#E9EEF4]">
      {/* FULL-SCREEN EDGE-TO-EDGE WEBGL 3D CITY CANVAS */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* TOP-LEFT FLOATING SMART-CITY COMMAND HUD */}
      <div className="absolute top-4 left-4 right-16 z-10 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border border-slate-200/80">
          {canControlSandbox && (
            <button
              onClick={onToggleSim}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                simRunning
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {simRunning ? "Simulasi Live" : "Play Sandbox"}
            </button>
          )}

          {canControlSandbox && (
            <button
              onClick={onTriggerEmergency}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              Lonjakan DBD
            </button>
          )}

          <button
            onClick={() => onToggleRoadJam("soetomo-premier")}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              isKertajayaJammed
                ? "bg-amber-50 text-amber-700 border-amber-300"
                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {isKertajayaJammed ? "Macet Kertajaya: ON" : "Simulasi Macet"}
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 text-[11px] font-bold text-slate-500">
            <span
              className={`w-2 h-2 rounded-full ${usingRealOsm ? "bg-emerald-500" : "bg-sky-500"}`}
            />
            {usingRealOsm ? "OSM Real 3D Surabaya" : "3D Lokal Surabaya"}
          </span>
        </div>

        {/* Region Camera Presets */}
        <div className="pointer-events-auto hidden xl:flex items-center gap-1 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border border-slate-200/80">
          {Object.keys(REGION_CAMERA_PRESETS).map((region) => (
            <button
              key={region}
              onClick={() => flyToRegion(region)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeRegion === region
                  ? "bg-[#2B9FD9] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      {/* TOP-RIGHT ZOOM & 3D TILT CONTROLS */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-lg border border-slate-200/80">
        <button
          onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
          title="Zoom In"
          className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-[#2B9FD9] flex items-center justify-center transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
          title="Zoom Out"
          className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-[#2B9FD9] flex items-center justify-center transition cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={toggle3DMode}
          title={is3D ? "Ubah ke 2D" : "Aktifkan 3D Tilt"}
          className={`w-9 h-9 rounded-xl flex items-center justify-center text-[11px] font-extrabold transition cursor-pointer ${
            is3D ? "bg-[#2B9FD9] text-white" : "bg-slate-50 text-slate-700 hover:bg-sky-50"
          }`}
        >
          {is3D ? "3D" : "2D"}
        </button>
        <button
          onClick={() => flyToRegion("Semua Surabaya")}
          title="Overview Semua Surabaya"
          className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-[#2B9FD9] flex items-center justify-center transition cursor-pointer"
        >
          <Compass className="w-4 h-4" />
        </button>
      </div>

      {/* RIGHT FLOATING HOSPITAL LIVE INSPECTOR (Shows real patients & ICU when a building is clicked!) */}
      {showInspectorCard && selectedFacility.type === "RS" && (
        <div className="hidden lg:block absolute top-20 right-16 w-[310px] z-10 bg-white/96 backdrop-blur-md rounded-[22px] p-4 shadow-2xl border border-slate-200/80 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-600">
                Inspeksi Gedung RS · Surabaya {selectedFacility.region}
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                {selectedFacility.name}
              </h3>
            </div>
            <button
              onClick={() => setShowInspectorCard(false)}
              className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-xl bg-[#F4F8FD]">
              <span className="text-[10px] font-bold text-slate-400 block">IGD</span>
              <span className="text-sm font-extrabold text-slate-900">{selIgdPatients.length}</span>
            </div>
            <div className="p-2 rounded-xl bg-[#F4F8FD]">
              <span className="text-[10px] font-bold text-slate-400 block">ICU Bebas</span>
              <span className="text-sm font-extrabold text-emerald-600">
                {Math.max(0, selectedFacility.icuTotal - selIcuPatients.length)}/
                {selectedFacility.icuTotal}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-[#F4F8FD]">
              <span className="text-[10px] font-bold text-slate-400 block">Darah RS</span>
              <span className="text-sm font-extrabold text-rose-600">
                {selectedFacility.bloodStockBags} ktg
              </span>
            </div>
          </div>

          {/* Live Patients Inside This RS */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500">Pasien Aktif (IGD &amp; ICU):</p>
            {selectedHospitalPatients.slice(0, 3).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]"
              >
                <span className="font-bold text-slate-800 truncate">
                  {p.name} <span className="text-slate-400 font-normal">({p.stage})</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded font-bold shrink-0 ${
                    p.triage === "Merah"
                      ? "bg-rose-100 text-rose-700"
                      : p.triage === "Kuning"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {p.triage}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => onOpenHospitalClinical(selectedFacility.id)}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              Kontrol Pasien
            </button>
            <button
              onClick={() => onDispatchBlood(selectedFacility.id, "O-")}
              disabled={!canOperatePmi}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 cursor-pointer disabled:opacity-40"
            >
              <Droplets className="w-3.5 h-3.5" />
              Kirim O-
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT FLOATING LIVE DISPATCH TRACKING CARD (Reference 2 Style!) */}
      <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-[370px] z-10 bg-white/96 backdrop-blur-md rounded-[22px] p-4 shadow-2xl border border-slate-200/80 space-y-3">
        {activeMission ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    activeMission.kind === "blood"
                      ? "bg-rose-100 text-rose-600"
                      : "bg-sky-100 text-sky-600"
                  }`}
                >
                  {activeMission.kind === "blood" ? (
                    <Droplets className="w-5 h-5" />
                  ) : (
                    <Truck className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    {activeMission.courierName}
                  </p>
                  <p className="text-[11px] text-slate-400 font-medium truncate">
                    {activeMission.code} · {activeMission.cargoLabel}
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-lg bg-[#FEF08A] text-[#A16207] text-[11px] font-extrabold shrink-0">
                {activeMission.status}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  Menuju {activeMission.toName}
                </p>
                <p className="text-[11px] text-slate-500">
                  Dari {activeMission.fromName} · {activeMission.distanceKm} km · Bobot Dijkstra{" "}
                  {activeMission.weightedCost}
                </p>
              </div>
              <button
                onClick={handleFollowActiveMission}
                title="Ikuti Kurir di Peta 3D"
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-sky-700 flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
              </button>
            </div>

            {/* Animated Progress Timeline */}
            <div className="space-y-1.5">
              <div className="relative h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  ref={progressFillRef}
                  className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EF4444]"
                  style={{ width: "45%" }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                <span>{activeMission.fromName}</span>
                <span ref={progressTextRef} className="text-slate-700 font-extrabold">
                  45%
                </span>
                <span>ETA ~{activeMission.etaMinutes} mnt</span>
              </div>
            </div>

            {missions.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {missions.slice(0, 3).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setFocusedMissionId(m.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap cursor-pointer ${
                      activeMission.id === m.id
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    {m.code} → {m.toName.replace("RS ", "").replace("RSAL ", "")}
                  </button>
                ))}
              </div>
            )}

            <div className="pt-1 border-t border-slate-100 space-y-2">
              <button
                onClick={() => setDetailsOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-[#2B9FD9] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-[#2B9FD9]" />
                  Jalur Graph Dijkstra
                </span>
                {detailsOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {detailsOpen && (
                <p className="text-[11px] font-mono bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-slate-600">
                  {activeMission.nodePath
                    .map((id) => facilities.find((f) => f.id === id)?.shortName ?? id)
                    .join(" → ")}
                </p>
              )}

              <button
                onClick={() =>
                  onOpenHospitalClinical(
                    selectedFacility.type === "RS" ? selectedFacility.id : "soetomo"
                  )
                }
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                Buka Manajemen Pasien {selectedFacility.shortName}
              </button>
            </div>
          </>
        ) : null}
      </div>

      {/* BOTTOM-RIGHT COMPACT LEGEND PILL */}
      <div className="hidden md:flex items-center gap-3 absolute bottom-4 right-4 z-10 bg-white/92 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-lg border border-slate-200/80 text-[11px] font-bold text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
          Kritis / Darah
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0EA5E9]" />
          Rujukan / PMI
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
          Terpilih / Macet
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
          Normal
        </span>
      </div>
    </section>
  );
});

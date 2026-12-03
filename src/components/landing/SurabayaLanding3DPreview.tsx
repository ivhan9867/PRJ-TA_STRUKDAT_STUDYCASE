"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Building2, Compass, Layers, MapPin } from "lucide-react";
import { assetPath } from "@/lib/assetPath";
import { SURABAYA_FACILITIES } from "@/data/surabayaSeed";
import {
  buildFacility3DComplexes,
  LngLat,
  SURABAYA_BORDER_LINE,
  SURABAYA_CITY_BOUNDS,
  SURABAYA_ROAD_SEGMENTS,
} from "@/data/surabayaRoadGeometry";

const REGION_VIEWS: Record<string, { center: LngLat; zoom: number; pitch: number }> = {
  Surabaya: { center: [112.742, -7.278], zoom: 12.15, pitch: 54 },
  Pusat: { center: [112.751, -7.266], zoom: 14.3, pitch: 58 },
  Timur: { center: [112.778, -7.284], zoom: 13.7, pitch: 56 },
  Selatan: { center: [112.739, -7.314], zoom: 13.9, pitch: 56 },
  Barat: { center: [112.662, -7.282], zoom: 13.2, pitch: 55 },
  Utara: { center: [112.768, -7.248], zoom: 13.9, pitch: 56 },
};

/** Dual-source persistent style: switches instantly (0ms) between Esri Satellite & Voyager Street Map without destroying WebGL! */
const SURABAYA_HYBRID_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    "esri-satellite": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      attribution: "Tiles &copy; Esri",
    },
    "carto-street": {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap &copy; CARTO",
    },
  },
  layers: [
    {
      id: "esri-satellite-layer",
      type: "raster",
      source: "esri-satellite",
      layout: { visibility: "visible" },
      paint: {
        "raster-brightness-min": 0.08,
        "raster-contrast": 0.12,
        "raster-saturation": 0.08,
      },
    },
    {
      id: "carto-street-layer",
      type: "raster",
      source: "carto-street",
      layout: { visibility: "none" },
    },
  ],
};

export function SurabayaLanding3DPreview() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userInteractedRef = useRef(false);

  const [mapMode, setMapMode] = useState<"satellite" | "vector">("satellite");
  const [activeRegion, setActiveRegion] = useState<string>("Surabaya");
  const [mapReady, setMapReady] = useState(false);

  // Initialize ONE persistent MapLibre 3D instance (zero teardown when toggling modes!)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl(assetPath("/maplibre-gl-worker.js"));

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: SURABAYA_HYBRID_STYLE,
      center: REGION_VIEWS.Surabaya.center,
      zoom: REGION_VIEWS.Surabaya.zoom,
      pitch: REGION_VIEWS.Surabaya.pitch,
      bearing: -16,
      maxBounds: SURABAYA_CITY_BOUNDS,
      minZoom: 11.4,
      maxZoom: 17.5,
      attributionControl: false,
    });

    mapRef.current = map;

    const add3DOverlays = () => {
      map.setLight({
        anchor: "viewport",
        color: "#FFFFFF",
        intensity: 0.5,
        position: [1.3, 180, 50],
      });

      if (!map.getSource("landing-sby-border")) {
        map.addSource("landing-sby-border", { type: "geojson", data: SURABAYA_BORDER_LINE });
        map.addLayer({
          id: "landing-sby-border-line",
          type: "line",
          source: "landing-sby-border",
          paint: {
            "line-color": "#38BDF8",
            "line-width": 2.4,
            "line-opacity": 0.85,
            "line-dasharray": [3, 2],
          },
        });
      }

      if (!map.getSource("landing-sby-roads")) {
        map.addSource("landing-sby-roads", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: SURABAYA_ROAD_SEGMENTS.map((seg) => ({
              type: "Feature",
              properties: { id: seg.id },
              geometry: { type: "LineString", coordinates: seg.coordinates },
            })),
          },
        });
        map.addLayer({
          id: "landing-sby-roads-glow",
          type: "line",
          source: "landing-sby-roads",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": "#38BDF8",
            "line-width": 5,
            "line-opacity": 0.25,
            "line-blur": 3,
          },
        });
        map.addLayer({
          id: "landing-sby-roads-line",
          type: "line",
          source: "landing-sby-roads",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": "#7DD3FC",
            "line-width": 1.8,
            "line-opacity": 0.8,
          },
        });
      }

      if (!map.getSource("landing-sby-3d")) {
        map.addSource("landing-sby-3d", {
          type: "geojson",
          data: buildFacility3DComplexes(SURABAYA_FACILITIES, "soetomo", "pmi", true),
        });
        map.addLayer({
          id: "landing-sby-3d-extrusion",
          type: "fill-extrusion",
          source: "landing-sby-3d",
          paint: {
            "fill-extrusion-color": ["get", "color"],
            "fill-extrusion-height": ["*", ["get", "height"], 1.8],
            "fill-extrusion-base": ["get", "base"],
            "fill-extrusion-opacity": 0.96,
          },
        });
      }

      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      const keyIds = new Set([
        "pmi",
        "soetomo",
        "rsua",
        "ramelan",
        "premier",
        "national",
        "bdh",
        "soewandhie",
        "mitrakenjeran",
      ]);

      SURABAYA_FACILITIES.forEach((fac) => {
        if (!keyIds.has(fac.id)) return;
        const isPmi = fac.type === "PMI";
        const el = document.createElement("div");
        el.innerHTML = `
          <div style="
            display:flex;align-items:center;gap:4px;
            padding:3px 7px;border-radius:8px;
            background:${isPmi ? "rgba(225,29,72,0.92)" : "rgba(15,23,42,0.88)"};
            color:#FFFFFF;
            border:1px solid ${isPmi ? "#FDA4AF" : "rgba(56,189,248,0.65)"};
            box-shadow:0 4px 12px rgba(0,0,0,0.4);
            font-size:10px;font-weight:700;white-space:nowrap;
            pointer-events:none;
          ">
            <span style="width:5.5px;height:5.5px;border-radius:999px;background:${
              isPmi ? "#FFFFFF" : "#34D399"
            };display:inline-block;"></span>
            <span>${fac.shortName.replace("RSUD ", "").replace("RS ", "").replace("RSPAL ", "")}</span>
          </div>
        `;
        const mk = new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat([fac.lng, fac.lat])
          .addTo(map);
        markersRef.current.push(mk);
      });

      setMapReady(true);
    };

    map.on("load", add3DOverlays);
    map.on("dragstart", () => {
      userInteractedRef.current = true;
    });
    map.on("wheel", () => {
      userInteractedRef.current = true;
    });

    let rafId = 0;
    let lastTs = performance.now();
    const orbit = (ts: number) => {
      const dt = Math.min(80, ts - lastTs);
      lastTs = ts;
      if (!document.hidden && !userInteractedRef.current && map.isStyleLoaded()) {
        map.setBearing(map.getBearing() + dt * 0.0045);
      }
      rafId = requestAnimationFrame(orbit);
    };
    rafId = requestAnimationFrame(orbit);

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(containerRef.current);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Instant 0ms layer toggle between Satelit 3D & Peta 3D!
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer("esri-satellite-layer")) {
      map.setLayoutProperty(
        "esri-satellite-layer",
        "visibility",
        mapMode === "satellite" ? "visible" : "none"
      );
    }
    if (map.getLayer("carto-street-layer")) {
      map.setLayoutProperty(
        "carto-street-layer",
        "visibility",
        mapMode === "vector" ? "visible" : "none"
      );
    }
    if (map.getLayer("landing-sby-roads-line")) {
      map.setPaintProperty(
        "landing-sby-roads-line",
        "line-color",
        mapMode === "satellite" ? "#7DD3FC" : "#0284C7"
      );
    }
  }, [mapMode, mapReady]);

  const focusRegion = (key: string) => {
    setActiveRegion(key);
    userInteractedRef.current = true;
    const v = REGION_VIEWS[key];
    if (!v || !mapRef.current) return;
    mapRef.current.flyTo({
      center: v.center,
      zoom: v.zoom,
      pitch: v.pitch,
      duration: 900,
    });
  };

  return (
    <div className="relative rounded-[26px] overflow-hidden border border-cyan-200/80 shadow-xl shadow-cyan-900/10 bg-[#0A192F] h-[340px] sm:h-[420px]">
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {!mapReady && (
        <div className="absolute inset-0 z-10 bg-slate-950/75 flex flex-col items-center justify-center gap-2 text-xs font-bold text-cyan-100">
          <span className="w-7 h-7 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          <span>Memuat Tampilan Satelit 3D Surabaya...</span>
        </div>
      )}

      {/* Top Overlay: Mode Switcher */}
      <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 text-white text-[11px] font-bold shadow-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>
            {mapMode === "satellite" ? "Satelit 3D" : "Peta 3D"} · 13 RS &amp; UDD PMI Surabaya
          </span>
        </div>

        <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15 shadow-lg">
          <button
            type="button"
            onClick={() => setMapMode("satellite")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
              mapMode === "satellite"
                ? "bg-[#00A8C6] text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Layers className="w-3 h-3" />
            Satelit 3D
          </button>
          <button
            type="button"
            onClick={() => setMapMode("vector")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
              mapMode === "vector"
                ? "bg-[#00A8C6] text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Compass className="w-3 h-3" />
            Peta 3D
          </button>
        </div>
      </div>

      {/* Bottom Overlay: Quick 5-Region Surabaya Focus Pills */}
      <div className="absolute bottom-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto no-scrollbar p-1 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15 max-w-full">
          {Object.keys(REGION_VIEWS).map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => focusRegion(reg)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                activeRegion === reg
                  ? "bg-white text-slate-900"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              {reg}
            </button>
          ))}
        </div>

        <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15 text-[10.5px] font-semibold text-cyan-100">
          <Building2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>13 RS</span>
          <span className="opacity-40">·</span>
          <MapPin className="w-3.5 h-3.5 text-rose-400" />
          <span>UDD PMI</span>
        </div>
      </div>
    </div>
  );
}

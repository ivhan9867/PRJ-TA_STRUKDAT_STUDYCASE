/**
 * Road-Snapping Route Geometry Enhancer (OSRM Public Driving Router + Local Fallback)
 * Dijkstra (CustomWeightedGraph) decides WHICH corridor hubs to take;
 * this module snaps each Dijkstra leg to real Surabaya / East Java streets & tollways
 * and caches results in memory for zero-lag 60 FPS vehicle animation.
 */

import { buildPathCoordinates, LngLat } from "@/data/surabayaRoadGeometry";
import { HospitalFacility } from "@/data/surabayaSeed";

const routeGeometryCache = new Map<string, LngLat[]>();
const inFlightRequests = new Map<string, Promise<LngLat[]>>();

/**
 * Synchronously returns the best available route coordinates (OSRM cached if ready,
 * otherwise instant high-resolution local road/toll geometry).
 */
export function getBestRouteCoordinatesSync(nodePath: string[]): LngLat[] {
  const key = nodePath.join("->");
  const cached = routeGeometryCache.get(key);
  if (cached && cached.length >= 2) return cached;
  return buildPathCoordinates(nodePath);
}

/**
 * Asynchronously fetches exact road-snapped driving geometry from OSRM for a Dijkstra nodePath.
 * Gracefully falls back to local road geometry on timeout/offline with zero unhandled errors.
 */
export async function resolveRoadSnappedRoute(
  nodePath: string[],
  facilities: HospitalFacility[]
): Promise<LngLat[]> {
  if (nodePath.length < 2) return [];
  const key = nodePath.join("->");

  const existing = routeGeometryCache.get(key);
  if (existing && existing.length >= 2) return existing;

  const pending = inFlightRequests.get(key);
  if (pending) return pending;

  const fallback = buildPathCoordinates(nodePath);

  const waypoints = nodePath
    .map((id) => facilities.find((f) => f.id === id))
    .filter((f): f is HospitalFacility => Boolean(f))
    .map((f) => `${f.lng},${f.lat}`);

  if (waypoints.length < 2) return fallback;

  const promise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${waypoints.join(";")}?overview=full&geometries=geojson`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return fallback;
      const json = (await res.json()) as {
        routes?: Array<{ geometry?: { coordinates?: LngLat[] } }>;
      };
      const coords = json.routes?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        routeGeometryCache.set(key, coords);
        return coords;
      }
      return fallback;
    } catch {
      return fallback;
    } finally {
      clearTimeout(timer);
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

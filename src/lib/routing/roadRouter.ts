/**
 * Road-Snapping Route Geometry Enhancer (OSRM Public Driving Router + Surabaya Street Fallback)
 * Supports BOTH:
 * 1) Dijkstra Graph nodePath routes (RS <-> RS, PMI -> RS)
 * 2) Arbitrary point-to-point citizen NPC routes (Surabaya neighborhood -> RS)
 * Caches resolved road geometry & real OSRM road distances in memory for zero-lag 60 FPS animation.
 */

import {
  buildPathCoordinates,
  buildStreetGridFallback,
  computePolylineDistanceKm,
  LngLat,
} from "@/data/surabayaRoadGeometry";
import { HospitalFacility } from "@/data/surabayaSeed";

interface CachedRoute {
  coords: LngLat[];
  distanceKm: number;
}

const routeGeometryCache = new Map<string, CachedRoute>();
const inFlightRequests = new Map<string, Promise<CachedRoute>>();

/**
 * Synchronously returns the best available route coordinates (OSRM cached if ready,
 * otherwise instant high-resolution local Surabaya arterial or street-grid geometry).
 */
export function getBestRouteSync(
  routeCacheKey: string,
  nodePath: string[],
  originCoord?: LngLat,
  destCoord?: LngLat
): CachedRoute {
  const cached = routeGeometryCache.get(routeCacheKey);
  if (cached && cached.coords.length >= 2) return cached;

  if (nodePath.length >= 2) {
    const coords = buildPathCoordinates(nodePath);
    if (coords.length >= 2) {
      return { coords, distanceKm: computePolylineDistanceKm(coords) };
    }
  }

  if (originCoord && destCoord) {
    const coords = buildStreetGridFallback(originCoord, destCoord);
    return { coords, distanceKm: computePolylineDistanceKm(coords) };
  }

  return { coords: [], distanceKm: 1.5 };
}

/** Backwards-compatible helper */
export function getBestRouteCoordinatesSync(nodePath: string[]): LngLat[] {
  const key = nodePath.join("->");
  return getBestRouteSync(key, nodePath).coords;
}

/**
 * Fetches exact road-snapped driving geometry from OSRM for a sequence of coordinates.
 */
async function fetchOsrmWaypoints(
  cacheKey: string,
  waypoints: LngLat[],
  fallbackCoords: LngLat[]
): Promise<CachedRoute> {
  const existing = routeGeometryCache.get(cacheKey);
  if (existing && existing.coords.length >= 2) return existing;

  const pending = inFlightRequests.get(cacheKey);
  if (pending) return pending;

  const fallbackResult: CachedRoute = {
    coords: fallbackCoords,
    distanceKm: computePolylineDistanceKm(fallbackCoords),
  };

  if (waypoints.length < 2) return fallbackResult;

  const wpString = waypoints.map((pt) => `${pt[0].toFixed(5)},${pt[1].toFixed(5)}`).join(";");

  const promise = (async (): Promise<CachedRoute> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3800);
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${wpString}?overview=full&geometries=geojson`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return fallbackResult;
      const json = (await res.json()) as {
        routes?: Array<{ distance?: number; geometry?: { coordinates?: LngLat[] } }>;
      };
      const route = json.routes?.[0];
      const coords = route?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const distanceKm =
          typeof route?.distance === "number" && route.distance > 100
            ? Number((route.distance / 1000).toFixed(2))
            : computePolylineDistanceKm(coords);
        const resolved = { coords, distanceKm };
        routeGeometryCache.set(cacheKey, resolved);
        return resolved;
      }
      return fallbackResult;
    } catch {
      return fallbackResult;
    } finally {
      clearTimeout(timer);
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, promise);
  return promise;
}

/** Resolves a Graph Dijkstra nodePath to real Surabaya driving streets via OSRM */
export async function resolveRoadSnappedRoute(
  nodePath: string[],
  facilities: HospitalFacility[]
): Promise<CachedRoute> {
  const key = nodePath.join("->");
  const fallbackCoords = buildPathCoordinates(nodePath);
  const waypoints = nodePath
    .map((id) => facilities.find((f) => f.id === id))
    .filter((f): f is HospitalFacility => Boolean(f))
    .map((f): LngLat => [f.lng, f.lat]);

  return fetchOsrmWaypoints(key, waypoints, fallbackCoords);
}

/** Resolves a citizen NPC trip from a Surabaya neighborhood coordinate to a hospital via OSRM */
export async function resolvePointToPointRoute(
  cacheKey: string,
  origin: LngLat,
  dest: LngLat
): Promise<CachedRoute> {
  const fallbackCoords = buildStreetGridFallback(origin, dest);
  return fetchOsrmWaypoints(cacheKey, [origin, dest], fallbackCoords);
}

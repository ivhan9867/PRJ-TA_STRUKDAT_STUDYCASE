import { PatientRecord, VehicleMode } from "@/data/patientRecords";
import { LngLat } from "@/data/surabayaRoadGeometry";

export type DashboardTab = "overview" | "register" | "hospital" | "map" | "pmi_ds";

export type TimeOfDayMode = "morning" | "day" | "night";

/** Speed multiplier relative to real-world travel time (3 = 3x faster than real life!) */
export type SimSpeedMultiplier = 1 | 3 | 10 | 30;

export interface UndoEntry {
  id: string;
  label: string;
  revert: () => void;
}

export interface LiveDispatchMission {
  id: string;
  code: string;
  courierName: string;
  /** 'citizen' = NPC going to RS (motor/car/ambulance), 'referral' = RS->RS ambulance, 'blood' = PMI->RS van */
  kind: "blood" | "referral" | "citizen";
  vehicleType: VehicleMode;
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  cargoLabel: string;
  /** Graph node IDs (for Dijkstra referral/blood routes); empty for neighborhood->RS citizen trips */
  nodePath: string[];
  /** Optional start/end coordinates for point-to-point citizen NPC trips */
  originCoord?: LngLat;
  destCoord?: LngLat;
  routeCacheKey: string;
  distanceKm: number;
  weightedCost: number;
  /** Real-world speed in km/h (Motor ~34, Car ~40, PMI ~50, Ambulance ~55) */
  realSpeedKmh: number;
  /** Real-world ETA in minutes (before speed multiplier) */
  etaMinutes: number;
  /** Optional initial progress [0..1] for vehicles already en-route when simulation starts */
  initialProgress?: number;
  startedAt: number;
  durationMs: number;
  status: "In Transit" | "Tiba di Tujuan";
  /** Synthetic patient carried by a citizen NPC (admitted to RS IGD upon arrival!) */
  pendingPatient?: PatientRecord;
}

export interface SimulationEventItem {
  id: string;
  kind: "blood" | "referral" | "emergency" | "traffic" | "arrival" | "citizen";
  vehicleType?: VehicleMode;
  title: string;
  detail: string;
  timestamp: string;
  targetFacilityId?: string;
}

/** Realistic Surabaya urban vehicle speeds (km/h) */
export const VEHICLE_REAL_SPEED_KMH: Record<VehicleMode, number> = {
  motor: 34,
  car: 40,
  pmi: 50,
  ambulance: 56,
};

/** Computes real-world travel duration in ms given distanceKm and realSpeedKmh */
export function computeRealTravelDurationMs(distanceKm: number, realSpeedKmh: number): number {
  const safeDist = Math.max(0.25, distanceKm);
  const safeSpeed = Math.max(15, realSpeedKmh);
  return Math.round((safeDist / safeSpeed) * 3600 * 1000);
}

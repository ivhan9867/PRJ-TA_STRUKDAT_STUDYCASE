import { BloodGroup, PatientRecord, VehicleMode } from "@/data/patientRecords";
import { LngLat } from "@/data/surabayaRoadGeometry";

export type DashboardTab = "overview" | "register" | "hospital" | "map" | "pmi_ds";

export type TimeOfDayMode = "morning" | "day" | "night";

/** Speed multiplier selectable by user (1x, 3x, 10x, 30x) */
export type SimSpeedMultiplier = 1 | 3 | 10 | 30;

/**
 * Base visual pacing factor so 1x feels fluid & watchable while staying strictly
 * proportional to real distanceKm / realSpeedKmh (3 km car ~ 54s at 1x, ~ 18s at 3x).
 */
export const SIM_BASE_VISUAL_PACE = 5;

export interface UndoEntry {
  id: string;
  label: string;
  revert: () => void;
}

export interface ActiveTrafficIncident {
  id: string;
  roadName: string;
  district: string;
  coord: LngLat;
  nearestHospitalId: string;
  nearestHospitalName: string;
  victimName: string;
  vehiclePairLabel: string;
  phase: "impact" | "ambulance_en_route" | "evacuating";
  createdAt: number;
}

export type DispatchMissionKind =
  | "blood"
  | "referral"
  | "citizen"
  | "rescue_to_scene"
  | "rescue_to_rs"
  | "donor_to_event"
  | "pmi_restock";

export interface LiveDispatchMission {
  id: string;
  code: string;
  courierName: string;
  kind: DispatchMissionKind;
  vehicleType: VehicleMode;
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  cargoLabel: string;
  /** Graph node IDs (for Dijkstra referral/blood routes); empty for point-to-point trips */
  nodePath: string[];
  /** Start/end coordinates for point-to-point citizen, donor, or rescue trips */
  originCoord?: LngLat;
  destCoord?: LngLat;
  routeCacheKey: string;
  distanceKm: number;
  weightedCost: number;
  /** Real-world urban speed in km/h (Motor 34, Car 40, PMI 50, Ambulance 58) */
  realSpeedKmh: number;
  /** Real-world ETA in minutes (before visual pacing & speed multiplier) */
  etaMinutes: number;
  /** Progress [0..1] persisted across tab switches so vehicles never freeze or reset */
  initialProgress?: number;
  startedAt: number;
  durationMs: number;
  status: "In Transit" | "Tiba di Tujuan";
  /** Blood group carried (for blood dispatch, donor arrival, or PMI restock) */
  bloodType?: BloodGroup;
  /** Number of blood bags carried */
  bloodBags?: number;
  /** Linked traffic accident ID for 2-stage 112 rescue missions */
  incidentId?: string;
  /** Synthetic patient carried by citizen/rescue/referral vehicle */
  pendingPatient?: PatientRecord;
}

export interface SimulationEventItem {
  id: string;
  kind: "blood" | "referral" | "emergency" | "traffic" | "arrival" | "citizen" | "donor" | "accident";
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
  ambulance: 58,
};

/** Computes true real-world travel duration in ms given distanceKm and realSpeedKmh */
export function computeRealTravelDurationMs(distanceKm: number, realSpeedKmh: number): number {
  const safeDist = Math.max(0.25, distanceKm);
  const safeSpeed = Math.max(15, realSpeedKmh);
  return Math.round((safeDist / safeSpeed) * 3600 * 1000);
}

/** Computes watchable simulation travel duration in ms strictly proportional to real distance & speed */
export function computeSimTravelDurationMs(
  distanceKm: number,
  realSpeedKmh: number,
  simSpeed: SimSpeedMultiplier
): number {
  const realMs = computeRealTravelDurationMs(distanceKm, realSpeedKmh);
  return Math.max(2400, Math.round(realMs / (SIM_BASE_VISUAL_PACE * Math.max(1, simSpeed))));
}

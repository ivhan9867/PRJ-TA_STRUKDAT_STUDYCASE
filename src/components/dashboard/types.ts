import { BloodGroup, PatientRecord, VehicleMode } from "@/data/patientRecords";
import { LngLat } from "@/data/surabayaRoadGeometry";

export type DashboardTab = "overview" | "register" | "hospital" | "map" | "pmi_ds";

/** 4 smooth Surabaya day-night lighting phases driven automatically by the 00:00 - 23:59 clock */
export type TimeOfDayMode = "morning" | "day" | "afternoon" | "night";

/** Speed multiplier capped cleanly at max 3x (1x, 2x, 3x) */
export type SimSpeedMultiplier = 1 | 2 | 3;

/**
 * Base visual pacing factor so 1x feels smooth & watchable while staying strictly
 * proportional to real distanceKm / realSpeedKmh (3 km car ~ 45s at 1x, ~ 15s at 3x).
 */
export const SIM_BASE_VISUAL_PACE = 6;

export function formatSimClock(totalMinutes: number): string {
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function getPhaseFromSimMinutes(totalMinutes: number): {
  mode: TimeOfDayMode;
  label: string;
} {
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hour = wrapped / 60;
  if (hour < 5.5) return { mode: "night", label: "Dini Hari" };
  if (hour < 11.0) return { mode: "morning", label: "Pagi" };
  if (hour < 15.5) return { mode: "day", label: "Siang" };
  if (hour < 18.5) return { mode: "afternoon", label: "Sore" };
  return { mode: "night", label: "Malam" };
}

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
  return Math.max(4000, Math.round(realMs / (SIM_BASE_VISUAL_PACE * Math.max(1, simSpeed))));
}

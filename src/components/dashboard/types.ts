export type DashboardTab = "overview" | "register" | "hospital" | "map" | "pmi_ds";

export type TimeOfDayMode = "morning" | "day" | "night";

export interface UndoEntry {
  id: string;
  label: string;
  revert: () => void;
}

export interface LiveDispatchMission {
  id: string;
  code: string;
  courierName: string;
  kind: "blood" | "referral";
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  cargoLabel: string;
  nodePath: string[];
  distanceKm: number;
  weightedCost: number;
  etaMinutes: number;
  startedAt: number;
  durationMs: number;
  status: "In Transit" | "Tiba di Tujuan";
}

export interface SimulationEventItem {
  id: string;
  kind: "blood" | "referral" | "emergency" | "traffic" | "arrival";
  title: string;
  detail: string;
  timestamp: string;
  targetFacilityId?: string;
}

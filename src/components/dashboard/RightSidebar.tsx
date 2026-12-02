"use client";

import { memo, useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  Droplets,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { ActivityHistoryItem, DemoAccount, DonorEventItem } from "@/data/surabayaSeed";
import { DashboardTab, UndoEntry } from "./types";

const CALENDAR_DAYS = [
  null, 1, 2, 3, 4, 5, 6,
  7, 8, 9, 10, 11, 12, 13,
  14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25, 26, 27,
  28, 29, 30, 31, null, null, null,
];

interface RightSidebarProps {
  activeUser: DemoAccount;
  donorEvents: DonorEventItem[];
  selectedEventDay: number;
  selectedEvent: DonorEventItem;
  activities: ActivityHistoryItem[];
  undoStack: UndoEntry[];
  onSelectEventDay: (day: number) => void;
  onRegisterDonor: () => void;
  onUndo: () => void;
  onSwitchTab: (tab: DashboardTab) => void;
}

export const RightSidebar = memo(function RightSidebar({
  activeUser,
  donorEvents,
  selectedEventDay,
  selectedEvent,
  activities,
  undoStack,
  onSelectEventDay,
  onRegisterDonor,
  onUndo,
  onSwitchTab,
}: RightSidebarProps) {
  const eventDaySet = useMemo(
    () => new Set(donorEvents.map((ev) => ev.dateDay)),
    [donorEvents]
  );

  return (
    <aside className="lg:w-[295px] xl:w-[305px] bg-[#EAF2FC]/90 border-t lg:border-t-0 lg:border-l border-white/70 p-4 sm:p-5 flex flex-col justify-between gap-4 shrink-0">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900">Jadwal Event Donor</h2>
          <button
            onClick={() => onSwitchTab("pmi_ds")}
            className="relative w-10 h-10 rounded-full bg-[#B9E2F8] text-[#1A84BC] flex items-center justify-center hover:bg-[#9FD8F6] transition cursor-pointer"
            title="Notifikasi Stok Kritis PMI"
          >
            <Bell className="w-4 h-4" />
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border-2 border-white absolute top-1.5 right-2" />
          </button>
        </div>

        {/* Mini Calendar Card */}
        <div className="bg-white rounded-2xl p-4 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">Desember 2026</span>
            <div className="flex items-center gap-1 text-slate-400">
              <ChevronLeft className="w-4 h-4" />
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
            {["M", "S", "S", "R", "K", "J", "S"].map((d, i) => (
              <span key={i} className="font-bold text-slate-400 py-1">
                {d}
              </span>
            ))}
            {CALENDAR_DAYS.map((day, idx) => {
              if (!day) return <span key={idx} />;
              const isEventDay = eventDaySet.has(day);
              const isSelected = selectedEventDay === day;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (isEventDay) onSelectEventDay(day);
                  }}
                  className={`h-7 w-7 mx-auto rounded-lg flex items-center justify-center font-semibold transition ${
                    isSelected
                      ? "bg-[#4CC3EB] text-white font-extrabold shadow-sm cursor-pointer"
                      : isEventDay
                        ? "bg-sky-50 text-sky-700 font-bold hover:bg-sky-100 cursor-pointer"
                        : "text-slate-600"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{selectedEvent.title}</p>
              <p className="text-[11px] text-slate-400 truncate">
                {selectedEvent.dateLabel} · {selectedEvent.registeredCount} pendonor
              </p>
            </div>
            <button
              onClick={onRegisterDonor}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#EAF6FE] text-[#1E8CC5] hover:bg-sky-100 shrink-0 cursor-pointer"
            >
              + Donor
            </button>
          </div>
        </div>

        {/* Recent Activity & Stack Undo */}
        <div className="bg-white rounded-2xl p-4 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">Aktivitas &amp; Riwayat</h3>
            <button
              onClick={onUndo}
              disabled={undoStack.length === 0}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2B9FD9] hover:underline disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Undo ({undoStack.length})
            </button>
          </div>

          <div className="space-y-3">
            {activities.slice(0, 3).map((act) => (
              <div key={act.id} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EAF6FE] text-[#32A4DF] flex items-center justify-center shrink-0">
                  {act.category === "PMI" ? (
                    <Droplets className="w-4 h-4" />
                  ) : (
                    <Activity className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 truncate">{act.title}</p>
                  <p className="text-[11px] text-slate-400 truncate">{act.subtitle}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1 flex justify-end">
            <button
              onClick={() => onSwitchTab("pmi_ds")}
              className="text-xs font-bold text-[#2B9FD9] hover:underline cursor-pointer"
            >
              Lihat Struktur Data →
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Role / Session Card */}
      <div className="bg-white rounded-2xl p-4 shadow-soft flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-800">Status Sesi &amp; Role</p>
          <div className="flex items-center gap-1.5 mt-1">
            <ShieldCheck className="w-4 h-4 text-[#5B6CE2] shrink-0" />
            <span className="text-[11px] font-medium text-slate-400 truncate">
              {activeUser.roleLabel}
            </span>
          </div>
        </div>
        <Link
          href="/login"
          className="px-3 py-1.5 rounded-xl bg-[#F4F8FD] hover:bg-sky-50 text-xs font-extrabold text-[#1E8CC5] shrink-0 transition"
        >
          Ganti Role
        </Link>
      </div>
    </aside>
  );
});

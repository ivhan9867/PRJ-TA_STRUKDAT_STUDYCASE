"use client";

import { memo, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  Droplets,
  LogOut,
  MapPin,
  RotateCcw,
  X,
} from "lucide-react";
import { ActivityHistoryItem, DemoAccount, DonorEventItem } from "@/data/surabayaSeed";
import { signOutSupabase } from "@/lib/supabase/repository";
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
  criticalAlerts: Array<{ title: string; detail: string; actionTab: DashboardTab }>;
  onSelectEventDay: (day: number) => void;
  onCycleDonorEvent: (direction: "next" | "prev") => void;
  onUndo: () => void;
  onSwitchTab: (tab: DashboardTab) => void;
  onSignOut: () => void;
}

export const RightSidebar = memo(function RightSidebar({
  activeUser,
  donorEvents,
  selectedEventDay,
  selectedEvent,
  activities,
  undoStack,
  criticalAlerts,
  onSelectEventDay,
  onCycleDonorEvent,
  onUndo,
  onSwitchTab,
  onSignOut,
}: RightSidebarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(false);

  const eventDaySet = useMemo(
    () => new Set(donorEvents.map((ev) => ev.dateDay)),
    [donorEvents]
  );

  const hasUnreadAlerts = criticalAlerts.length > 0 && !notifRead;

  const initials = useMemo(() => {
    const parts = activeUser.name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? "S") + (parts[1]?.[0] ?? "")).toUpperCase();
  }, [activeUser.name]);

  return (
    <aside className="w-full xl:w-[328px] bg-[#EAF2FC]/90 border-t xl:border-t-0 xl:border-l border-white/70 p-4 sm:p-5 flex flex-col justify-between gap-4 shrink-0">
      <div className="space-y-5">
        <div className="relative flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Agenda Event PMI</h2>
            <p className="text-[11px] font-medium text-slate-500">
              Mobil unit donor aktif di peta Surabaya
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setNotifRead(true);
            }}
            className="relative w-10 h-10 rounded-full bg-[#B9E2F8] text-[#1A84BC] flex items-center justify-center hover:bg-[#9FD8F6] transition cursor-pointer"
            title="Notifikasi Stok Kritis & ICU"
            aria-label="Buka notifikasi kritis"
          >
            <Bell className="w-4 h-4" />
            {hasUnreadAlerts && (
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border-2 border-white absolute top-1.5 right-2" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-12 z-30 w-72 bg-white rounded-2xl p-3.5 shadow-2xl border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900">
                  Peringatan Layanan ({criticalAlerts.length})
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  aria-label="Tutup notifikasi"
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {criticalAlerts.length === 0 ? (
                <p className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-xl font-semibold">
                  Semua stok darah PMI dan bed ICU Surabaya dalam kondisi aman.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {criticalAlerts.map((al, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onSwitchTab(al.actionTab);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-rose-50/70 hover:bg-rose-50 border border-rose-200/80 transition cursor-pointer"
                    >
                      <p className="text-[11px] font-extrabold text-rose-700 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {al.title}
                      </p>
                      <p className="text-[10.5px] text-slate-600 mt-0.5">{al.detail}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mini Calendar Card Linked to Live PMI 3D Map Event */}
        <div className="bg-white rounded-2xl p-4 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">Desember 2026</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onCycleDonorEvent("prev")}
                title="Event PMI Sebelumnya"
                aria-label="Event PMI Sebelumnya"
                className="p-1 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onCycleDonorEvent("next")}
                title="Event PMI Berikutnya"
                aria-label="Event PMI Berikutnya"
                className="p-1 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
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

          {/* Live Map Event Highlight (Replaces Manual + Donor!) */}
          <div className="pt-2.5 border-t border-slate-100 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-600 uppercase tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  Event PMI Aktif di Peta
                </span>
                <p className="text-xs font-bold text-slate-900 leading-snug mt-0.5">
                  {selectedEvent.title}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {selectedEvent.location} · Prioritas{" "}
                  <strong className="text-rose-600">{selectedEvent.targetBlood}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSwitchTab("map")}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-bold bg-[#EAF6FE] text-[#1E8CC5] hover:bg-sky-100 transition cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              Pantau Lokasi Event di Peta 3D
            </button>
          </div>
        </div>

        {/* Recent Activity & History */}
        <div className="bg-white rounded-2xl p-4 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">Aktivitas Terkini</h3>
            {undoStack.length > 0 && (
              <button
                onClick={onUndo}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2B9FD9] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Urungkan ({undoStack.length})
              </button>
            )}
          </div>

          <div className="space-y-3">
            {activities.slice(0, 3).map((act) => (
              <div key={act.id} className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#EAF6FE] text-[#32A4DF] flex items-center justify-center shrink-0 mt-0.5">
                  {act.category === "PMI" ? (
                    <Droplets className="w-4 h-4" />
                  ) : (
                    <Activity className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 leading-snug">{act.title}</p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{act.subtitle}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-1 flex justify-end">
            <button
              onClick={() => onSwitchTab("pmi_ds")}
              className="text-xs font-bold text-[#2B9FD9] hover:underline cursor-pointer"
            >
              Lihat PMI &amp; Analitik Sistem →
            </button>
          </div>
        </div>
      </div>

      {/* Polished Real User Account Profile Card (No [Ganti Role] Testing Label!) */}
      <div className="bg-white rounded-2xl p-3.5 shadow-soft flex items-center justify-between gap-2.5 border border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#00B4CC] to-[#0086A3] text-white text-xs font-extrabold flex items-center justify-center shrink-0 shadow-xs">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 truncate">{activeUser.name}</p>
            <p className="text-[10.5px] font-medium text-slate-500 truncate">
              {activeUser.roleLabel}
            </p>
          </div>
        </div>
        <Link
          href="/login"
          onClick={() => {
            onSignOut();
            void signOutSupabase();
          }}
          title="Keluar dari akun"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-600 shrink-0 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </Link>
      </div>
    </aside>
  );
});

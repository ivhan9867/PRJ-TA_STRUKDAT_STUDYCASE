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
  Plus,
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

export interface NewDonorEventPayload {
  dateDay: number;
  title: string;
  location: string;
  targetBlood: string;
}

interface RightSidebarProps {
  activeUser: DemoAccount;
  donorEvents: DonorEventItem[];
  selectedEventDay: number;
  selectedEvent: DonorEventItem;
  activities: ActivityHistoryItem[];
  undoStack: UndoEntry[];
  criticalAlerts: Array<{ title: string; detail: string; actionTab: DashboardTab }>;
  canUndo: boolean;
  canAccessPmi: boolean;
  canManageEvents?: boolean;
  onSelectEventDay: (day: number) => void;
  onCycleDonorEvent: (direction: "next" | "prev") => void;
  onAddDonorEvent?: (payload: NewDonorEventPayload) => void;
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
  canUndo,
  canAccessPmi,
  canManageEvents = false,
  onSelectEventDay,
  onCycleDonorEvent,
  onAddDonorEvent,
  onUndo,
  onSwitchTab,
  onSignOut,
}: RightSidebarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(false);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEventDay, setNewEventDay] = useState<string>("25");
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventLocation, setNewEventLocation] = useState("");
  const [newEventBlood, setNewEventBlood] = useState("O+ & A+");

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
    <aside className="w-full xl:w-[328px] bg-[#EAF2FC]/90 border-t xl:border-t-0 xl:border-l border-white/70 p-4 sm:p-5 flex flex-col gap-4 shrink-0 xl:sticky xl:top-0 xl:h-screen xl:overflow-hidden">
      {/* Header + Notification Bell */}
      <div className="relative flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Agenda Event PMI</h2>
          <p className="text-[11px] font-medium text-slate-500">
            Pilih tanggal bertanda untuk jadwal donor
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNotifOpen((v) => !v);
            setNotifRead(true);
          }}
          className="relative w-10 h-10 rounded-full bg-[#B9E2F8] text-[#1A84BC] flex items-center justify-center hover:bg-[#9FD8F6] transition cursor-pointer shrink-0"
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
              <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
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

      {/* Focused Calendar Card (Tanggalan + Event Dates Only — Zero Clutter Text!) */}
      <div className="bg-white rounded-2xl p-4 shadow-soft space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800">Desember 2026</span>
          <div className="flex items-center gap-1">
            {canManageEvents && onAddDonorEvent && (
              <button
                type="button"
                onClick={() => setShowAddEvent((v) => !v)}
                title="Tambah Tanggal Event Donor"
                className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10.5px] font-bold transition cursor-pointer ${
                  showAddEvent
                    ? "bg-[#0F2942] text-white"
                    : "bg-[#EEF6FF] text-[#0F4C81] hover:bg-sky-100"
                }`}
              >
                <Plus className="w-3 h-3" />
                Event
              </button>
            )}
            <button
              type="button"
              onClick={() => onCycleDonorEvent("prev")}
              title="Tanggal Event Sebelumnya"
              aria-label="Tanggal Event Sebelumnya"
              className="p-1 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onCycleDonorEvent("next")}
              title="Tanggal Event Berikutnya"
              aria-label="Tanggal Event Berikutnya"
              className="p-1 rounded-lg text-slate-500 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Compact Add-Event Form (Super Admin & Operator PMI Only) */}
        {canManageEvents && showAddEvent && onAddDonorEvent && (
          <div className="p-2.5 rounded-xl bg-[#F8FBFF] border border-sky-200/80 space-y-2 text-[11px] animate-tab-enter">
            <div className="flex items-center gap-1.5">
              <label className="flex items-center gap-1 font-bold text-slate-600 shrink-0">
                <span>Tgl</span>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={newEventDay}
                  onChange={(e) => setNewEventDay(e.target.value)}
                  className="w-11 px-1.5 py-1 rounded-lg bg-white border border-slate-200 text-center font-extrabold text-slate-900"
                />
              </label>
              <input
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="Nama event donor..."
                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <input
                value={newEventLocation}
                onChange={(e) => setNewEventLocation(e.target.value)}
                placeholder="Lokasi Surabaya..."
                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400"
              />
              <select
                value={newEventBlood}
                onChange={(e) => setNewEventBlood(e.target.value)}
                className="px-1.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-rose-700"
              >
                <option value="O- & AB+">O- &amp; AB+</option>
                <option value="O+ & A+">O+ &amp; A+</option>
                <option value="B+ & O+">B+ &amp; O+</option>
                <option value="Semua Gol.">Semua</option>
              </select>
            </div>
            <button
              type="button"
              disabled={!newEventTitle.trim()}
              onClick={() => {
                const dayNum = Math.min(31, Math.max(1, Number(newEventDay) || 25));
                onAddDonorEvent({
                  dateDay: dayNum,
                  title: newEventTitle.trim(),
                  location: newEventLocation.trim() || "Taman Bungkul, Surabaya",
                  targetBlood: newEventBlood,
                });
                setNewEventTitle("");
                setNewEventLocation("");
                setShowAddEvent(false);
              }}
              className="w-full py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3960] text-white font-bold transition cursor-pointer disabled:opacity-40"
            >
              Simpan Tanggal Event
            </button>
          </div>
        )}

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
                title={isEventDay ? `Event Donor · ${day} Des 2026` : undefined}
                className={`relative h-7 w-7 mx-auto rounded-lg flex flex-col items-center justify-center font-semibold transition ${
                  isSelected
                    ? "bg-[#1B84F2] text-white font-extrabold shadow-xs cursor-pointer"
                    : isEventDay
                      ? "bg-[#EEF6FF] text-[#0F4C81] font-bold hover:bg-sky-100 cursor-pointer"
                      : "text-slate-600"
                }`}
              >
                <span>{day}</span>
                {isEventDay && !isSelected && (
                  <span className="w-1 h-1 rounded-full bg-rose-500 absolute bottom-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Minimal 1-Line Event Date Legend Bar */}
        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span>
              Event: {selectedEvent.dateDay} Des 2026
            </span>
          </span>
          <button
            type="button"
            onClick={() => onSwitchTab("map")}
            className="font-bold text-[#1B84F2] hover:underline cursor-pointer shrink-0"
          >
            Peta 3D →
          </button>
        </div>
      </div>

      {/* Smoothly Scrollable Recent Activity Feed (Fills Remaining Sidebar Height Cleanly!) */}
      <div className="bg-white rounded-2xl p-4 shadow-soft flex flex-col flex-1 min-h-[210px] xl:min-h-0 overflow-hidden">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">Aktivitas Terkini</h3>
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-500 tabular-nums">
              {activities.length}
            </span>
          </div>
          {canUndo && undoStack.length > 0 && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B84F2] hover:underline cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Urungkan ({undoStack.length})
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1.5 py-3 space-y-3">
          {activities.map((act) => (
            <div key={act.id} className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#EEF6FF] text-[#1B84F2] flex items-center justify-center shrink-0 mt-0.5">
                {act.category === "PMI" ? (
                  <Droplets className="w-4 h-4 text-rose-500" />
                ) : (
                  <Activity className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1.5">
                  <p className="text-xs font-bold text-slate-900 leading-snug">{act.title}</p>
                  <span className="text-[10px] font-medium text-slate-400 shrink-0">
                    {act.timestamp}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{act.subtitle}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => onSwitchTab(canAccessPmi ? "pmi_ds" : "map")}
            className="text-xs font-bold text-[#1B84F2] hover:underline cursor-pointer"
          >
            {canAccessPmi ? "Lihat PMI & Analitik Sistem →" : "Buka Live Mapping RS →"}
          </button>
        </div>
      </div>

      {/* Pinned User Account Profile Card */}
      <div className="bg-white rounded-2xl p-3.5 shadow-soft flex items-center justify-between gap-2.5 border border-slate-100 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0F4C81] to-[#1B84F2] text-white text-xs font-extrabold flex items-center justify-center shrink-0 shadow-xs">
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

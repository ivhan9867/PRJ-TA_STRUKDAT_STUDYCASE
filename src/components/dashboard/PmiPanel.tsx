"use client";

import { memo, useState } from "react";
import { ArrowUpRight, Droplets, HeartPulse, Map as MapIcon, MapPin, Sparkles } from "lucide-react";
import { BloodStockItem, DonorEventItem, HospitalFacility } from "@/data/surabayaSeed";

interface PmiPanelProps {
  bloodStocks: BloodStockItem[];
  hospitalsOnly: HospitalFacility[];
  activeDonorEvent: DonorEventItem;
  canOperatePmi: boolean;
  onActivateNextDonorEvent: () => void;
  onSpawnDonorNpc: () => void;
  onDispatchBlood: (rsId: string, bloodType?: BloodStockItem["type"]) => void;
  onGoTo3DMap: () => void;
}

export const PmiPanel = memo(function PmiPanel({
  bloodStocks,
  hospitalsOnly,
  activeDonorEvent,
  canOperatePmi,
  onActivateNextDonorEvent,
  onSpawnDonorNpc,
  onDispatchBlood,
  onGoTo3DMap,
}: PmiPanelProps) {
  const [selectedBloodType, setSelectedBloodType] = useState<BloodStockItem["type"]>("O+");

  const activeStock = bloodStocks.find((b) => b.type === selectedBloodType) ?? bloodStocks[0];
  const hasEnoughStock = (activeStock?.bags ?? 0) >= 2;
  const eventTargetGoal = 60;
  const eventProgressPct = Math.min(
    100,
    Math.round((activeDonorEvent.registeredCount / eventTargetGoal) * 100)
  );

  return (
    <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-200/70 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-extrabold text-[#0B3960]">
            Stok &amp; Distribusi Darah UDD PMI Surabaya
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih salah satu dari 5 golongan darah untuk dikirim ke RS Surabaya, atau ikuti event
            donor aktif di Peta 3D.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoTo3DMap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#EEF6FF] text-[#0F4C81] hover:bg-sky-100 border border-sky-200/70 transition cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 text-[#1B84F2]" />
            Lihat Event di Peta 3D
          </button>
          {canOperatePmi && (
            <button
              type="button"
              onClick={onActivateNextDonorEvent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#0F4C81] to-[#1B84F2] text-white shadow-sm hover:brightness-105 transition cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              Pindah Lokasi Event
            </button>
          )}
        </div>
      </div>

      {/* Live Interactive PMI Map Donor Event Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 via-rose-50/70 to-amber-50/40 border border-rose-200/80 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-rose-600">
              <span className="relative flex h-2 w-2">
                <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-rose-400" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600" />
              </span>
              Event Mobil Unit Donor Aktif di Peta 3D
            </div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {activeDonorEvent.title}
            </h3>
            <p className="text-xs text-slate-600">
              Lokasi: <strong>{activeDonorEvent.location}</strong> · Prioritas Golongan{" "}
              <strong className="text-rose-700">{activeDonorEvent.targetBlood}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onSpawnDonorNpc}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition cursor-pointer shrink-0"
          >
            <HeartPulse className="w-4 h-4" />
            Daftar Donor (+Pendonor ke Peta)
          </button>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>
              Partisipasi pendonor berjalan: <strong>{activeDonorEvent.registeredCount} orang</strong>
            </span>
            <span className="font-bold text-rose-700">Target {eventTargetGoal} pendonor</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/90 border border-rose-200/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-500"
              style={{ width: `${Math.max(8, eventProgressPct)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Warga pendonor yang tiba di tenda donor otomatis mengisi stok golongan darah dan
            diangkut Mobil Unit PMI ke UDD Embong Ploso.
          </p>
        </div>
      </div>

      {/* Interactive 5-Blood-Group Selector Cards */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-700">
            Pilih Golongan Darah untuk Pengiriman (Klik Kartu)
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF6FF] text-[#0F4C81] text-[11px] font-bold">
            <Sparkles className="w-3 h-3 text-[#1B84F2]" />
            Aktif: Gol. {selectedBloodType} ({activeStock?.bags ?? 0} kantong)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
          {bloodStocks.map((b) => {
            const isSelected = b.type === selectedBloodType;
            const isEmpty = b.bags < 2;
            const isCritical = b.bags < 10;
            return (
              <button
                key={b.type}
                type="button"
                onClick={() => setSelectedBloodType(b.type)}
                className={`text-left p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? "bg-[#0F2942] text-white border-[#0F2942] shadow-md -translate-y-0.5"
                    : isEmpty
                      ? "bg-rose-50 border-rose-300 hover:border-rose-400"
                      : isCritical
                        ? "bg-rose-50/70 border-rose-200 hover:border-rose-300"
                        : "bg-[#F8FBFF] border-slate-200/80 hover:border-[#1B84F2]/50 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                      isSelected ? "text-cyan-200" : "text-slate-600"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: b.color }}
                    />
                    Gol. {b.type}
                  </span>
                  {isSelected && (
                    <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#1B84F2] text-white">
                      Aktif
                    </span>
                  )}
                </div>
                <p
                  className={`text-2xl font-extrabold mt-1.5 tabular-nums ${
                    isSelected ? "text-white" : "text-slate-900"
                  }`}
                >
                  {b.bags}
                  <span
                    className={`text-[10px] font-semibold ml-1 ${
                      isSelected ? "text-slate-300" : "text-slate-400"
                    }`}
                  >
                    ktg
                  </span>
                </p>
                <span
                  className={`text-[11px] font-bold ${
                    isEmpty
                      ? "text-rose-400"
                      : isCritical
                        ? isSelected
                          ? "text-amber-300"
                          : "text-rose-600"
                        : isSelected
                          ? "text-emerald-300"
                          : "text-emerald-600"
                  }`}
                >
                  {isEmpty ? "Habis (<2)" : isCritical ? "Stok Menipis" : "Aman"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!hasEnoughStock && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex flex-wrap items-center justify-between gap-2">
          <span>
            Stok Golongan <strong>{selectedBloodType}</strong> tersisa {activeStock?.bags ?? 0}{" "}
            kantong (minimal 2 kantong untuk pengiriman). Klik{" "}
            <strong>Daftar Donor</strong> di atas atau tunggu pendonor tiba di Event PMI.
          </span>
        </div>
      )}

      {/* Hospital Dispatch Grid (Supports Sending ANY of the 5 Blood Groups!) */}
      <div className="space-y-2.5 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-rose-500" />
            Kirim 2 Kantong Gol. {selectedBloodType} ke Rumah Sakit Surabaya ({hospitalsOnly.length})
          </h3>
          <span className="text-[11px] text-slate-400 font-medium">
            Rute tercepat dihitung otomatis via Graph Dijkstra
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {hospitalsOnly.map((rs) => (
            <div
              key={rs.id}
              className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-[#F8FBFF] border border-slate-200/75 hover:border-[#1B84F2]/40 transition"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 truncate">{rs.name}</p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  Stok RS:{" "}
                  <strong className={rs.bloodStockBags < 6 ? "text-rose-600" : "text-slate-700"}>
                    {rs.bloodStockBags} kantong
                  </strong>{" "}
                  · {rs.district}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDispatchBlood(rs.id, selectedBloodType)}
                disabled={!canOperatePmi || !hasEnoughStock}
                title={
                  !canOperatePmi
                    ? "Khusus Operator PMI atau Super Admin"
                    : !hasEnoughStock
                      ? `Stok ${selectedBloodType} habis, tunggu pasokan dari event donor`
                      : `Kirim 2 kantong ${selectedBloodType} ke ${rs.shortName}`
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-sky-200 text-[#0F4C81] hover:bg-[#1B84F2] hover:text-white hover:border-[#1B84F2] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                {hasEnoughStock ? `Kirim ${selectedBloodType}` : "Stok Habis"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

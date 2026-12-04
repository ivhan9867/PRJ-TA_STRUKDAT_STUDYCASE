"use client";

import { memo, useState } from "react";
import { Droplets, Map as MapIcon, MapPin } from "lucide-react";
import { BloodStockItem, DonorEventItem, HospitalFacility } from "@/data/surabayaSeed";

interface PmiPanelProps {
  bloodStocks: BloodStockItem[];
  hospitalsOnly: HospitalFacility[];
  activeDonorEvent: DonorEventItem;
  canOperatePmi: boolean;
  onActivateNextDonorEvent: () => void;
  onDispatchBlood: (rsId: string, bloodType?: BloodStockItem["type"]) => void;
  onGoTo3DMap: () => void;
}

export const PmiPanel = memo(function PmiPanel({
  bloodStocks,
  hospitalsOnly,
  activeDonorEvent,
  canOperatePmi,
  onActivateNextDonorEvent,
  onDispatchBlood,
  onGoTo3DMap,
}: PmiPanelProps) {
  const [selectedBloodType, setSelectedBloodType] = useState<BloodStockItem["type"]>("O-");

  const activeStock = bloodStocks.find((b) => b.type === selectedBloodType);
  const hasEnoughStock = (activeStock?.bags ?? 0) >= 2;

  return (
    <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-[#0B3960]">
            Stok &amp; Distribusi Darah UDD PMI Surabaya
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Stok darah bertambah otomatis dari Event Donor PMI yang aktif di Peta 3D Surabaya.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onGoTo3DMap}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#EAF6FE] text-[#1A84BC] hover:bg-sky-100 cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5" />
            Lihat Event di Peta
          </button>
          {canOperatePmi && (
            <button
              onClick={onActivateNextDonorEvent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#00B4CC] to-[#008CA8] text-white shadow-sm cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              Gelar Event Berikutnya
            </button>
          )}
        </div>
      </div>

      {/* Live Active PMI Map Event Banner */}
      <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
          <span className="font-bold text-slate-800">
            Event Aktif di Peta: <strong>{activeDonorEvent.title}</strong> ({activeDonorEvent.location})
          </span>
        </div>
        <span className="text-[11px] font-bold text-rose-700">
          {activeDonorEvent.registeredCount} pendonor · Prioritas {activeDonorEvent.targetBlood}
        </span>
      </div>

      {/* Clickable Blood Stock Cards (Select which blood group to dispatch!) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
        {bloodStocks.map((b) => {
          const isSelected = b.type === selectedBloodType;
          const isEmpty = b.bags < 2;
          return (
            <button
              key={b.type}
              type="button"
              onClick={() => setSelectedBloodType(b.type)}
              className={`text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                isSelected
                  ? "bg-slate-900 text-white border-slate-900 shadow-md"
                  : isEmpty
                    ? "bg-rose-50 border-rose-300"
                    : b.bags < 10
                      ? "bg-rose-50/70 border-rose-200 hover:border-rose-300"
                      : "bg-[#F4F8FD] border-sky-100 hover:border-sky-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${isSelected ? "text-sky-300" : "text-slate-500"}`}
                >
                  Gol. {b.type}
                </span>
                {isSelected && (
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-500 text-white">
                    Dipilih
                  </span>
                )}
              </div>
              <p className={`text-2xl font-extrabold mt-1 ${isSelected ? "text-white" : "text-slate-900"}`}>
                {b.bags}
              </p>
              <span
                className={`text-[11px] font-bold ${
                  isEmpty
                    ? "text-rose-400"
                    : b.bags < 10
                      ? isSelected
                        ? "text-amber-300"
                        : "text-rose-600"
                      : isSelected
                        ? "text-emerald-300"
                        : "text-emerald-600"
                }`}
              >
                {isEmpty ? "Habis (<2)" : b.bags < 10 ? "Stok Kritis" : "Aman"}
              </span>
            </button>
          );
        })}
      </div>

      {!hasEnoughStock && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex flex-wrap items-center justify-between gap-2">
          <span>
            Stok Golongan <strong>{selectedBloodType}</strong> tersisa {activeStock?.bags ?? 0}{" "}
            kantong (minimal 2 kantong untuk pengiriman). Stok akan terisi otomatis dari{" "}
            <strong>Event Donor PMI</strong> yang berlangsung di peta.
          </span>
        </div>
      )}

      <div className="space-y-2 pt-1">
        <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
          <Droplets className="w-3.5 h-3.5 text-rose-500" />
          Kirim 2 Kantong {selectedBloodType} ke 13 RS Surabaya ({hospitalsOnly.length} tampil)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {hospitalsOnly.map((rs) => (
            <div
              key={rs.id}
              className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F4F8FD] border border-slate-100"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{rs.name}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  Stok RS: <strong>{rs.bloodStockBags} ktg</strong> · {rs.district}
                </p>
              </div>
              <button
                onClick={() => onDispatchBlood(rs.id, selectedBloodType)}
                disabled={!canOperatePmi || !hasEnoughStock}
                title={
                  !canOperatePmi
                    ? "Khusus Operator PMI / Super Admin"
                    : !hasEnoughStock
                      ? `Stok ${selectedBloodType} habis, tunggu pasokan dari event donor`
                      : `Kirim 2 kantong ${selectedBloodType} ke ${rs.shortName}`
                }
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-sky-200 text-sky-700 hover:bg-sky-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                {hasEnoughStock ? `Kirim ${selectedBloodType}` : "Stok Habis"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

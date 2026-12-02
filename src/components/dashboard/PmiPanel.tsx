"use client";

import { memo } from "react";
import { BloodStockItem, HospitalFacility } from "@/data/surabayaSeed";

interface PmiPanelProps {
  bloodStocks: BloodStockItem[];
  hospitalsOnly: HospitalFacility[];
  canOperatePmi: boolean;
  onRegisterDonor: () => void;
  onDispatchBlood: (rsId: string, bloodType?: BloodStockItem["type"]) => void;
}

export const PmiPanel = memo(function PmiPanel({
  bloodStocks,
  hospitalsOnly,
  canOperatePmi,
  onRegisterDonor,
  onDispatchBlood,
}: PmiPanelProps) {
  return (
    <section className="bg-white rounded-2xl p-5 shadow-soft border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            UDD PMI Kota Surabaya — Stok &amp; Distribusi Darah
          </h2>
          <p className="text-xs text-slate-500">
            Pantau stok golongan darah &amp; kirim suplai tercepat ke RS via Graph Dijkstra 3D.
          </p>
        </div>
        <button
          onClick={onRegisterDonor}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#4CC3E8] to-[#2B9FD9] text-white shadow-sm cursor-pointer"
        >
          + Daftar Donor (+3 O-)
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {bloodStocks.map((b) => (
          <div
            key={b.type}
            className={`p-3.5 rounded-2xl border ${
              b.bags < 10 ? "bg-rose-50/70 border-rose-200" : "bg-[#F4F8FD] border-sky-100"
            }`}
          >
            <span className="text-xs font-bold text-slate-500">Gol. {b.type}</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{b.bags}</p>
            <span
              className={`text-[11px] font-bold ${
                b.bags < 10 ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              {b.bags < 10 ? "Stok Kritis" : "Aman"}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-2">
        <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wide">
          Kirim Suplai Cepat ke 13 RS Surabaya (Graph Dijkstra → Peta 3D)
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
                onClick={() => onDispatchBlood(rs.id, "O-")}
                disabled={!canOperatePmi}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-sky-200 text-sky-700 hover:bg-sky-50 cursor-pointer disabled:opacity-40 shrink-0"
              >
                Kirim O-
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

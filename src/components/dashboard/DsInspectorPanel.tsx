"use client";

import { memo, useState } from "react";
import { GitBranch, Gauge, RotateCcw, Stethoscope, Zap } from "lucide-react";
import {
  CustomPriorityQueue,
  CustomQueue,
  RecursiveAggregationResult,
} from "@/core/structures";
import { DonorEventItem } from "@/data/surabayaSeed";
import { UndoEntry } from "./types";

interface DsInspectorPanelProps {
  treeStats: RecursiveAggregationResult;
  lastRouteText: string;
  facilityCount: number;
  edgeCount: number;
  undoStack: UndoEntry[];
  selectedEvent: DonorEventItem;
}

interface BenchmarkResult {
  n: number;
  fifoMs: string;
  pqMs: string;
  criticalWaitFifo: number;
  criticalWaitPq: number;
}

export const DsInspectorPanel = memo(function DsInspectorPanel({
  treeStats,
  lastRouteText,
  facilityCount,
  edgeCount,
  undoStack,
  selectedEvent,
}: DsInspectorPanelProps) {
  const [bench, setBench] = useState<BenchmarkResult | null>(null);

  const runQuickBenchmark = (n: number) => {
    const t0 = performance.now();
    const fifo = new CustomQueue<{ priority: number; seq: number }>();
    for (let i = 0; i < n; i++) {
      fifo.enqueue({ priority: (i % 3) + 1, seq: i });
    }
    let fifoCriticalPosSum = 0;
    let fifoCriticalCount = 0;
    for (let step = 1; step <= n; step++) {
      const item = fifo.dequeue();
      if (item && item.priority === 1) {
        fifoCriticalPosSum += step;
        fifoCriticalCount++;
      }
    }
    const fifoMs = (performance.now() - t0).toFixed(2);

    const t1 = performance.now();
    const pq = new CustomPriorityQueue<{ priority: number; seq: number }>();
    for (let i = 0; i < n; i++) {
      pq.enqueue({ priority: (i % 3) + 1, seq: i });
    }
    let pqCriticalPosSum = 0;
    let pqCriticalCount = 0;
    for (let step = 1; step <= n; step++) {
      const item = pq.dequeue();
      if (item && item.priority === 1) {
        pqCriticalPosSum += step;
        pqCriticalCount++;
      }
    }
    const pqMs = (performance.now() - t1).toFixed(2);

    setBench({
      n,
      fifoMs,
      pqMs,
      criticalWaitFifo: Math.round(fifoCriticalPosSum / Math.max(1, fifoCriticalCount)),
      criticalWaitPq: Math.round(pqCriticalPosSum / Math.max(1, pqCriticalCount)),
    });
  };

  return (
    <section className="bg-white rounded-2xl p-5 shadow-soft border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Live Data Structure Inspector &amp; Quick Benchmark (6 SD Wajib)
          </h2>
          <p className="text-xs text-slate-500">
            Implementasi manual di <code>src/core/structures/index.ts</code> (CPMK-1, 4, 10).
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {[1000, 5000].map((size) => (
            <button
              key={size}
              onClick={() => runQuickBenchmark(size)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#EAF6FE] text-[#1E8CC5] hover:bg-sky-100 cursor-pointer"
            >
              <Gauge className="w-3.5 h-3.5" />
              Uji {size.toLocaleString("id-ID")} Data
            </button>
          ))}
        </div>
      </div>

      {bench && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200/70 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <span className="text-slate-500 font-medium">Dataset Sintetis (N)</span>
            <p className="text-base font-extrabold text-slate-900">
              {bench.n.toLocaleString("id-ID")} pasien
            </p>
          </div>
          <div>
            <span className="text-slate-500 font-medium">Waktu Komputasi</span>
            <p className="text-sm font-extrabold text-slate-900">
              FIFO: {bench.fifoMs} ms · Heap PQ: {bench.pqMs} ms
            </p>
          </div>
          <div>
            <span className="text-slate-500 font-medium">Urutan Tunggu Pasien Kritis</span>
            <p className="text-sm font-extrabold text-emerald-700">
              PQ #{bench.criticalWaitPq} vs FIFO #{bench.criticalWaitFifo}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
        <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-1.5">
          <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <GitBranch className="w-4 h-4 text-[#2B9FD9]" />
            Tree + Rekursif DFS (O(N))
          </p>
          <p className="text-slate-600">
            Total panggilan rekursif: <strong>{treeStats.recursiveCalls} calls</strong>
          </p>
          <p className="text-slate-500 font-mono text-[11px] leading-relaxed">
            {treeStats.visitedNodes.join(" → ")}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-1.5">
          <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#2B9FD9]" />
            Graph Weighted Dijkstra (O((V+E) log V))
          </p>
          <p className="text-slate-600">{lastRouteText}</p>
          <p className="text-slate-500">
            Total Node: {facilityCount} · Total Ruas Jalan: {edgeCount}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-1.5">
          <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-[#2B9FD9]" />
            Stack LIFO Undo ({undoStack.length} item · O(1))
          </p>
          <p className="text-slate-500">
            {undoStack.length > 0
              ? `TOP → ${undoStack[undoStack.length - 1].label}`
              : "Stack kosong — lakukan aksi di peta atau unit RS untuk push."}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-1.5">
          <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <Stethoscope className="w-4 h-4 text-[#2B9FD9]" />
            Priority Queue &amp; Circular/Doubly Linked List
          </p>
          <p className="text-slate-600">
            Antrean IGD Total: <strong>{treeStats.igdWaiting} pasien</strong>
          </p>
          <p className="text-slate-500">
            Event Donor Aktif: <strong>{selectedEvent.title}</strong> ({selectedEvent.registeredCount}{" "}
            pendonor)
          </p>
        </div>
      </div>
    </section>
  );
});

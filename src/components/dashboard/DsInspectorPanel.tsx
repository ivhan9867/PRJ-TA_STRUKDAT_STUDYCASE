"use client";

import { memo, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gauge,
  GitBranch,
  Layers,
  Network,
  Plus,
  RotateCcw,
  Search,
  Stethoscope,
  Trash2,
  Zap,
} from "lucide-react";
import {
  CustomCircularLinkedList,
  CustomDoublyLinkedList,
  CustomPriorityQueue,
  CustomQueue,
  CustomStack,
  CustomWeightedGraph,
  findTreeNodeRecursive,
  RecursiveAggregationResult,
} from "@/core/structures";
import {
  DonorEventItem,
  HospitalFacility,
  SURABAYA_REGION_TREE,
} from "@/data/surabayaSeed";
import { UndoEntry } from "./types";

interface DsInspectorPanelProps {
  treeStats: RecursiveAggregationResult;
  lastRouteText: string;
  facilities: HospitalFacility[];
  cityGraph: CustomWeightedGraph;
  edgeCount: number;
  undoStack: UndoEntry[];
  donorEvents: DonorEventItem[];
  onUndoGlobal: () => void;
}

interface BenchmarkResult {
  n: number;
  fifoMs: string;
  pqMs: string;
  criticalWaitFifo: number;
  criticalWaitPq: number;
}

interface QueueLabItem {
  id: string;
  name: string;
  triage: "Merah" | "Kuning" | "Hijau";
  priority: 1 | 2 | 3;
  seq: number;
}

type LabTab = "stack" | "queue" | "linkedlist" | "tree" | "graph" | "benchmark";

export const DsInspectorPanel = memo(function DsInspectorPanel({
  treeStats,
  lastRouteText,
  facilities,
  cityGraph,
  edgeCount,
  undoStack,
  donorEvents,
  onUndoGlobal,
}: DsInspectorPanelProps) {
  const [activeLab, setActiveLab] = useState<LabTab>("stack");

  // --- 1. STACK LAB (Interactive CustomStack) ---
  const stackRef = useRef<CustomStack<string> | null>(null);
  if (!stackRef.current) {
    const s = new CustomStack<string>();
    s.push("Registrasi IGD #RM-3101");
    s.push("Triase Merah → ICU-01");
    s.push("Permintaan 2x O- PMI");
    stackRef.current = s;
  }
  const [stackInput, setStackInput] = useState("Terbitkan Surat Rujukan");
  const [stackLastPop, setStackLastPop] = useState<string | null>(null);
  const [, setStackTick] = useState(0);

  const stackItems = stackRef.current.toArrayTopFirst();

  // --- 2. QUEUE & PRIORITY QUEUE LAB (Interactive CustomQueue vs CustomPriorityQueue) ---
  const fifoRef = useRef<CustomQueue<QueueLabItem> | null>(null);
  const pqRef = useRef<CustomPriorityQueue<QueueLabItem> | null>(null);
  const seqRef = useRef(4);
  if (!fifoRef.current || !pqRef.current) {
    const f = new CustomQueue<QueueLabItem>();
    const p = new CustomPriorityQueue<QueueLabItem>();
    const seed: QueueLabItem[] = [
      { id: "Q1", name: "Dimas (Luka Ringan)", triage: "Hijau", priority: 3, seq: 1 },
      { id: "Q2", name: "Siti (Sesak Sedang)", triage: "Kuning", priority: 2, seq: 2 },
      { id: "Q3", name: "Budi (DBD Syok)", triage: "Merah", priority: 1, seq: 3 },
    ];
    seed.forEach((item) => {
      f.enqueue(item);
      p.enqueue(item);
    });
    fifoRef.current = f;
    pqRef.current = p;
  }
  const [qName, setQName] = useState("Rina (Trauma)");
  const [qTriage, setQTriage] = useState<"Merah" | "Kuning" | "Hijau">("Merah");
  const [lastDequeueLog, setLastDequeueLog] = useState<string>(
    "Bandingkan: Min-Heap mengeluarkan Merah (P1) dulu, FIFO mengeluarkan Hijau (datang duluan)."
  );
  const [, setQueueTick] = useState(0);

  // --- 3A. DOUBLY LINKED LIST LAB (Care Pathway) ---
  const dllRef = useRef<CustomDoublyLinkedList<string> | null>(null);
  if (!dllRef.current) {
    dllRef.current = new CustomDoublyLinkedList<string>([
      "Registrasi IGD",
      "Triase & Cek Bed",
      "Observasi ICU",
      "Resep Farmasi",
    ]);
  }
  const [dllStepInput, setDllStepInput] = useState("Transfusi PRC O-");
  const [, setDllTick] = useState(0);

  // --- 3B. CIRCULAR LINKED LIST LAB (Repeat Event Donor) ---
  const cllRef = useRef<CustomCircularLinkedList<string> | null>(null);
  if (!cllRef.current) {
    const c = new CustomCircularLinkedList<string>();
    donorEvents.forEach((ev) => c.append(`${ev.title} (${ev.dateDay} Des)`));
    if (c.size() === 0) {
      c.append("Donor Balai Kota (18 Des)");
      c.append("Donor UNESA Ketintang (22 Des)");
      c.append("Donor Pakuwon Barat (27 Des)");
    }
    cllRef.current = c;
  }
  const [cllInput, setCllInput] = useState("Donor Kampus ITS (30 Des)");
  const [, setCllTick] = useState(0);

  // --- 4. TREE & RECURSIVE DFS SEARCH LAB ---
  const [treeSearchId, setTreeSearchId] = useState<string>("timur");
  const treeSearchResult = useMemo(
    () => findTreeNodeRecursive(SURABAYA_REGION_TREE, treeSearchId),
    [treeSearchId]
  );

  // --- 5. GRAPH DIJKSTRA vs BFS LAB ---
  const [graphFrom, setGraphFrom] = useState<string>("pmi");
  const [graphTo, setGraphTo] = useState<string>("premier");
  const graphComparison = useMemo(() => {
    const dijkstra = cityGraph.dijkstra(graphFrom, graphTo);
    const bfs = cityGraph.bfs(graphFrom, graphTo);
    const nameOf = (id: string) => facilities.find((f) => f.id === id)?.shortName ?? id;
    return {
      dijkstra,
      bfs,
      dijkstraNames: dijkstra.path.map(nameOf),
      bfsNames: bfs.path.map(nameOf),
    };
  }, [cityGraph, graphFrom, graphTo, facilities]);

  // --- 6. BENCHMARK ---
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

  const labTabs: Array<{ id: LabTab; label: string; icon: typeof Layers }> = [
    { id: "stack", label: "1. Stack", icon: RotateCcw },
    { id: "queue", label: "2. Queue & PQ", icon: Stethoscope },
    { id: "linkedlist", label: "3. Linked List", icon: Layers },
    { id: "tree", label: "4. Tree & Rekursif", icon: GitBranch },
    { id: "graph", label: "5. Graph (Dijkstra/BFS)", icon: Network },
    { id: "benchmark", label: "6. Benchmark & CPMK", icon: Gauge },
  ];

  const treeOptions = useMemo(() => {
    const list: Array<{ id: string; label: string }> = [
      { id: SURABAYA_REGION_TREE.id, label: `Kota: ${SURABAYA_REGION_TREE.name}` },
    ];
    SURABAYA_REGION_TREE.children.forEach((reg) => {
      list.push({ id: reg.id, label: `Wilayah: ${reg.name}` });
      reg.children.forEach((rs) => {
        list.push({ id: rs.id, label: `  └ RS: ${rs.name}` });
      });
    });
    return list;
  }, []);

  return (
    <section className="bg-white rounded-2xl p-4 sm:p-5 shadow-soft border border-slate-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Lab Interaktif 6 Struktur Data Wajib (Uji Operasi Langsung)
          </h2>
          <p className="text-xs text-slate-500">
            Implementasi manual di <code>src/core/structures/index.ts</code> untuk uji Push/Pop,
            Enqueue/Dequeue, Insert/Delete/Repeat, DFS Rekursif, dan Dijkstra vs BFS.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {[1000, 5000].map((size) => (
            <button
              key={size}
              onClick={() => {
                setActiveLab("benchmark");
                runQuickBenchmark(size);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#EAF6FE] text-[#1E8CC5] hover:bg-sky-100 cursor-pointer"
            >
              <Gauge className="w-3.5 h-3.5" />
              Uji {size.toLocaleString("id-ID")}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Lab Tab Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {labTabs.map((t) => {
          const Icon = t.icon;
          const active = activeLab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveLab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-[#F4F8FD] text-slate-600 hover:bg-sky-50 hover:text-sky-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: STACK (LIFO) */}
      {activeLab === "stack" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-slate-900">
                Uji CustomStack (LIFO · Push / Pop / Peek O(1))
              </p>
              <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 font-mono font-bold">
                size = {stackItems.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                value={stackInput}
                onChange={(e) => setStackInput(e.target.value)}
                placeholder="Nama aksi baru..."
                className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
              <button
                type="button"
                onClick={() => {
                  if (!stackInput.trim()) return;
                  stackRef.current?.push(stackInput.trim());
                  setStackTick((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#2B9FD9] text-white font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Push
              </button>
              <button
                type="button"
                onClick={() => {
                  const popped = stackRef.current?.pop();
                  setStackLastPop(popped ?? "(Stack Kosong)");
                  setStackTick((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-rose-500 text-white font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Pop (LIFO)
              </button>
            </div>

            {stackLastPop && (
              <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
                Terakhir di-POP: <strong>{stackLastPop}</strong>
              </p>
            )}

            <div className="space-y-1.5">
              {stackItems.length === 0 ? (
                <p className="text-slate-400 italic py-2">Stack kosong, klik Push untuk menambah.</p>
              ) : (
                stackItems.map((item, idx) => (
                  <div
                    key={`${item}-${idx}`}
                    className={`px-3 py-2 rounded-xl border flex items-center justify-between ${
                      idx === 0
                        ? "bg-slate-900 text-white border-slate-900 font-bold"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    <span>{item}</span>
                    {idx === 0 && (
                      <span className="text-[10px] font-mono bg-sky-500 text-white px-2 py-0.5 rounded">
                        TOP / PEEK
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <p className="font-extrabold text-slate-900">
              Live App Undo Stack ({undoStack.length} aksi)
            </p>
            <p className="text-slate-600 leading-relaxed">
              Setiap aksi registrasi, masuk ICU, kirim darah PMI, atau daftar donor otomatis di-
              <code>push()</code> ke Undo Stack aplikasi dan dapat dibatalkan O(1).
            </p>
            <div className="p-3 rounded-xl bg-white border border-slate-200 font-mono text-[11px] text-slate-700">
              {undoStack.length > 0
                ? `TOP → ${undoStack[undoStack.length - 1].label}`
                : "Undo Stack aplikasi kosong."}
            </div>
            <button
              type="button"
              onClick={onUndoGlobal}
              disabled={undoStack.length === 0}
              className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold disabled:opacity-40 cursor-pointer"
            >
              Jalankan Undo Aplikasi (POP)
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: QUEUE FIFO vs PRIORITY QUEUE (BINARY MIN-HEAP) */}
      {activeLab === "queue" && (
        <div className="space-y-3.5 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F4F8FD] border border-sky-100 flex flex-wrap items-center gap-2">
            <input
              value={qName}
              onChange={(e) => setQName(e.target.value)}
              placeholder="Nama pasien..."
              className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-white border border-slate-200"
            />
            <select
              value={qTriage}
              onChange={(e) => setQTriage(e.target.value as "Merah" | "Kuning" | "Hijau")}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 font-bold"
            >
              <option value="Merah">Merah (P1 · Kritis)</option>
              <option value="Kuning">Kuning (P2 · Mendesak)</option>
              <option value="Hijau">Hijau (P3 · Ringan)</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!qName.trim()) return;
                const priority: 1 | 2 | 3 =
                  qTriage === "Merah" ? 1 : qTriage === "Kuning" ? 2 : 3;
                const item: QueueLabItem = {
                  id: `Q${seqRef.current}`,
                  name: qName.trim(),
                  triage: qTriage,
                  priority,
                  seq: seqRef.current++,
                };
                fifoRef.current?.enqueue(item);
                pqRef.current?.enqueue(item);
                setLastDequeueLog(`Enqueue "${item.name}" (${item.triage}) ke FIFO & Min-Heap.`);
                setQueueTick((v) => v + 1);
              }}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#2B9FD9] text-white font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Enqueue Keduanya
            </button>
          </div>

          <p className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
            {lastDequeueLog}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* FIFO Queue */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-slate-900">
                  CustomQueue (FIFO · Farmasi) [{fifoRef.current.size()}]
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const out = fifoRef.current?.dequeue();
                    setLastDequeueLog(
                      out
                        ? `FIFO Dequeue O(1): mengeluarkan "${out.name}" (${out.triage}, urutan datang #${out.seq}).`
                        : "FIFO Queue kosong."
                    );
                    setQueueTick((v) => v + 1);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                >
                  Dequeue FIFO
                </button>
              </div>
              <div className="space-y-1.5">
                {fifoRef.current.toArray().map((item, idx) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between"
                  >
                    <span>
                      #{idx + 1} · {item.name}
                    </span>
                    <span className="font-bold text-[11px]">{item.triage}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Priority Queue */}
            <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-slate-900">
                  CustomPriorityQueue (Min-Heap · IGD) [{pqRef.current.size()}]
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const out = pqRef.current?.dequeue();
                    setLastDequeueLog(
                      out
                        ? `Min-Heap Dequeue O(log n): memprioritaskan "${out.name}" (${out.triage}, P${out.priority})!`
                        : "Priority Queue kosong."
                    );
                    setQueueTick((v) => v + 1);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#2B9FD9] text-white font-bold cursor-pointer"
                >
                  Dequeue Min-Heap
                </button>
              </div>
              <div className="space-y-1.5">
                {pqRef.current.toSortedArray().map((item, idx) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 rounded-xl bg-white border border-sky-200 flex items-center justify-between"
                  >
                    <span>
                      #{idx + 1} · {item.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        item.priority === 1
                          ? "bg-rose-100 text-rose-700"
                          : item.priority === 2
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      P{item.priority} {item.triage}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DOUBLY LINKED LIST & CIRCULAR LINKED LIST */}
      {activeLab === "linkedlist" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {/* Doubly Linked List */}
          <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-slate-900">
                Doubly Linked List · Care Pathway ({dllRef.current.size()} node)
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    dllRef.current?.movePrev();
                    setDllTick((v) => v + 1);
                  }}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-sky-50 cursor-pointer"
                  title="Prev Node"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dllRef.current?.moveNext();
                    setDllTick((v) => v + 1);
                  }}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-sky-50 cursor-pointer"
                  title="Next Node"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {dllRef.current.toArrayWithCursor().map((node, i, arr) => (
                <div key={`${node.data}-${i}`} className="inline-flex items-center gap-1">
                  <span
                    className={`px-2.5 py-1.5 rounded-lg font-bold border ${
                      node.active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    {node.data}
                  </span>
                  {i < arr.length - 1 && <span className="text-slate-400 font-bold">↔</span>}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <input
                value={dllStepInput}
                onChange={(e) => setDllStepInput(e.target.value)}
                className="flex-1 min-w-[140px] px-3 py-1.5 rounded-xl bg-white border border-slate-200"
                placeholder="Sisipkan tahap baru..."
              />
              <button
                type="button"
                onClick={() => {
                  if (!dllStepInput.trim()) return;
                  dllRef.current?.insertAfterCursor(dllStepInput.trim());
                  setDllTick((v) => v + 1);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#2B9FD9] text-white font-bold cursor-pointer"
              >
                + Sisipkan
              </button>
              <button
                type="button"
                onClick={() => {
                  dllRef.current?.removeAtCursor();
                  setDllTick((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            </div>
          </div>

          {/* Circular Linked List */}
          <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-slate-900">
                Circular Linked List · Repeat Donor ({cllRef.current.size()} event)
              </p>
              <button
                type="button"
                onClick={() => {
                  cllRef.current?.advance();
                  setCllTick((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
              >
                Putar Repeat
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-white border border-emerald-200">
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                Pointer Aktif (tail.next → head)
              </span>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {cllRef.current.getCurrent() ?? "(Kosong)"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {cllRef.current.toArray().map((ev, i) => (
                <span
                  key={`${ev}-${i}`}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    i === 0 ? "bg-emerald-600 text-white" : "bg-white border border-emerald-200 text-slate-700"
                  }`}
                >
                  {ev} →
                </span>
              ))}
              <span className="text-[11px] font-mono text-emerald-700 font-bold">(kembali ke awal)</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <input
                value={cllInput}
                onChange={(e) => setCllInput(e.target.value)}
                className="flex-1 min-w-[140px] px-3 py-1.5 rounded-xl bg-white border border-slate-200"
                placeholder="Tambah event donor..."
              />
              <button
                type="button"
                onClick={() => {
                  if (!cllInput.trim()) return;
                  cllRef.current?.append(cllInput.trim());
                  setCllTick((v) => v + 1);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
              >
                + Tambah
              </button>
              <button
                type="button"
                onClick={() => {
                  cllRef.current?.removeCurrent();
                  setCllTick((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: N-ARY TREE + RECURSIVE DFS */}
      {activeLab === "tree" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-5 p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 space-y-3">
            <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Search className="w-4 h-4 text-[#2B9FD9]" />
              Cari Node Rekursif (<code>findTreeNodeRecursive</code>)
            </p>
            <select
              value={treeSearchId}
              onChange={(e) => setTreeSearchId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold"
            >
              {treeOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            {treeSearchResult && (
              <div className="p-3 rounded-xl bg-white border border-sky-200 space-y-1">
                <p className="font-extrabold text-slate-900">{treeSearchResult.name}</p>
                <p className="text-slate-600">
                  Level: <strong>{treeSearchResult.level}</strong> · Jumlah Sub-Node:{" "}
                  <strong>{treeSearchResult.children.length}</strong>
                </p>
                {treeSearchResult.children.length > 0 && (
                  <p className="text-[11px] text-sky-700">
                    Children: {treeSearchResult.children.map((c) => c.name).join(", ")}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold text-slate-900">
                Agregasi Rekursif DFS (<code>aggregateRegionRecursive</code>)
              </p>
              <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-[11px]">
                {treeStats.recursiveCalls} recursive calls · O(N)
              </span>
            </div>
            <p className="text-slate-600">
              Hasil Agregasi Kota: <strong>{treeStats.freeBeds}/{treeStats.totalBeds} Bed ICU</strong>{" "}
              · <strong>{treeStats.igdWaiting} Antrean IGD</strong>
            </p>
            <div className="p-3 rounded-xl bg-white border border-slate-200 font-mono text-[11px] text-slate-600 leading-relaxed max-h-36 overflow-y-auto">
              {treeStats.visitedNodes.join(" → ")}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: WEIGHTED GRAPH (DIJKSTRA vs BFS SIDE-BY-SIDE) */}
      {activeLab === "graph" && (
        <div className="space-y-3.5 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#F4F8FD] border border-sky-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Node Asal (14 Node Surabaya)</span>
              <select
                value={graphFrom}
                onChange={(e) => setGraphFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold"
              >
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.shortName} ({f.region})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Node Tujuan</span>
              <select
                value={graphTo}
                onChange={(e) => setGraphTo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 font-semibold"
              >
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.shortName} ({f.region})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-[#2B9FD9]" />
                  Weighted Dijkstra (Bobot Jarak × Macet)
                </p>
                <span className="font-mono text-[11px] font-bold text-sky-800">
                  {graphComparison.dijkstra.distanceKm} km
                </span>
              </div>
              <p className="font-mono text-[11px] bg-white p-2.5 rounded-xl border border-sky-200 text-slate-800">
                {graphComparison.dijkstraNames.join(" → ") || "Rute sama"}
              </p>
              <p className="text-slate-600">
                Bobot Kemacetan: <strong>{graphComparison.dijkstra.cost}</strong> · Node dikunjungi:{" "}
                <strong>{graphComparison.dijkstra.visitedCount}</strong>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-slate-900">
                  Unweighted BFS (Hop Terdikit)
                </p>
                <span className="font-mono text-[11px] font-bold text-slate-600">
                  {Math.max(0, graphComparison.bfs.path.length - 1)} hop
                </span>
              </div>
              <p className="font-mono text-[11px] bg-white p-2.5 rounded-xl border border-slate-200 text-slate-800">
                {graphComparison.bfsNames.join(" → ") || "Rute sama"}
              </p>
              <p className="text-slate-600">
                Node dikunjungi: <strong>{graphComparison.bfs.visitedCount}</strong> · Mengabaikan
                jarak/kemacetan jalan ({facilities.length} node, {edgeCount} ruas).
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            Rute live terakhir di Peta 3D: <strong className="text-slate-700">{lastRouteText}</strong>
          </p>
        </div>
      )}

      {/* TAB 6: BENCHMARK & CPMK-4 / CPMK-10 ANALYSIS */}
      {activeLab === "benchmark" && (
        <div className="space-y-4 text-xs">
          {bench ? (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200/70 grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                <span className="text-slate-500 font-medium">Rata-rata Urutan Pasien Kritis</span>
                <p className="text-sm font-extrabold text-emerald-700">
                  PQ #{bench.criticalWaitPq} vs FIFO #{bench.criticalWaitFifo}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-sky-100 flex flex-wrap items-center justify-between gap-2">
              <p className="text-slate-600">
                Klik tombol <strong>Uji 1.000</strong> atau <strong>Uji 5.000</strong> di pojok kanan
                atas untuk menjalankan benchmark kompleksitas waktu secara real-time!
              </p>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="p-2.5 rounded-tl-xl font-extrabold">Struktur Data</th>
                  <th className="p-2.5 font-extrabold">Kompleksitas</th>
                  <th className="p-2.5 font-extrabold">Kelebihan (CPMK-10)</th>
                  <th className="p-2.5 rounded-tr-xl font-extrabold">Keterbatasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-2.5 font-bold">Stack (LIFO)</td>
                  <td className="p-2.5 font-mono">Push/Pop O(1)</td>
                  <td className="p-2.5">Rollback aksi/Undo sangat instan &amp; ringan memori.</td>
                  <td className="p-2.5">Tidak mendukung akses acak di tengah riwayat.</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold">Queue &amp; Min-Heap PQ</td>
                  <td className="p-2.5 font-mono">FIFO O(1), Heap O(log n)</td>
                  <td className="p-2.5">Pasien kritis (Merah) langsung ditangani tanpa antre di belakang Hijau.</td>
                  <td className="p-2.5">Heap butuh penyeimbangan ulang (bubble/sink) tiap operasi.</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold">Doubly &amp; Circular LL</td>
                  <td className="p-2.5 font-mono">Insert/Del O(1)</td>
                  <td className="p-2.5">Navigasi maju-mundur Care Pathway &amp; siklus repeat event donor alami.</td>
                  <td className="p-2.5">Pencarian elemen acak bersifat linear O(n) + overhead pointer.</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold">N-ary Tree + Rekursif</td>
                  <td className="p-2.5 font-mono">DFS O(N)</td>
                  <td className="p-2.5">Agregasi bed &amp; pencarian hierarki Kota → 5 Wilayah → 13 RS otomatis.</td>
                  <td className="p-2.5">Kedalaman pohon besar memakan call stack rekursi O(h).</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-bold">Graph (Dijkstra &amp; BFS)</td>
                  <td className="p-2.5 font-mono">O((V+E) log V)</td>
                  <td className="p-2.5">Menghindari jalan macet dinamis untuk ambulans &amp; darah PMI.</td>
                  <td className="p-2.5">Tidak mendukung bobot negatif &amp; lebih berat dari BFS biasa.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
});

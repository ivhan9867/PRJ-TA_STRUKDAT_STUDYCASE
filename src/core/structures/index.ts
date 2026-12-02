/**
 * Custom Manual Implementation of All 6 Mandatory Data Structures
 * Proyek Akhir Struktur Data — S1 Pendidikan Teknologi Informasi UNESA
 *
 * 1. Stack (LIFO)                         -> Riwayat Aktivitas & Undo/Rollback O(1)
 * 2. Queue (FIFO) & PriorityQueue (Heap)  -> Antrean IGD, Farmasi, Request Darah PMI
 * 3. Doubly & Circular Linked List        -> Care Pathway Pasien & Siklus Event Donor Repeat
 * 4. N-ary Tree                           -> Hierarki Kota -> Wilayah -> RS Surabaya
 * 5. Recursive DFS Traversal              -> Agregasi Bed ICU & Antrean Bertingkat
 * 6. Weighted Graph (Dijkstra & BFS)      -> Rute Distribusi Darah PMI & Rujukan RS
 */

// ---------------------------------------------------------------------------
// 1. STACK (LIFO) — O(1) push, pop, peek
// ---------------------------------------------------------------------------
export class CustomStack<T> {
  private items: T[] = [];

  push(item: T): void {
    this.items.push(item);
  }

  pop(): T | undefined {
    return this.items.pop();
  }

  peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  size(): number {
    return this.items.length;
  }

  toArrayTopFirst(): T[] {
    return [...this.items].reverse();
  }
}

// ---------------------------------------------------------------------------
// 2A. FIFO QUEUE — O(1) enqueue, head-pointer dequeue
// ---------------------------------------------------------------------------
export class CustomQueue<T> {
  private items: T[] = [];
  private head = 0;

  enqueue(item: T): void {
    this.items.push(item);
  }

  dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    const item = this.items[this.head++];
    if (this.head > 32 && this.head * 2 >= this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }
    return item;
  }

  peek(): T | undefined {
    return this.items[this.head];
  }

  size(): number {
    return this.items.length - this.head;
  }

  toArray(): T[] {
    return this.items.slice(this.head);
  }
}

// ---------------------------------------------------------------------------
// 2B. PRIORITY QUEUE (Binary Min-Heap) — O(log n) enqueue/dequeue
// ---------------------------------------------------------------------------
export interface PriorityItem {
  priority: number; // 1 = Merah (Kritis), 2 = Kuning (Sedang), 3 = Hijau (Ringan)
  seq: number;
}

export class CustomPriorityQueue<T extends PriorityItem> {
  private heap: T[] = [];

  private compare(a: T, b: T): number {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.seq - b.seq;
  }

  enqueue(item: T): void {
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
  }

  dequeue(): T | undefined {
    if (this.heap.length === 0) return undefined;
    const min = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.sinkDown(0);
    }
    return min;
  }

  size(): number {
    return this.heap.length;
  }

  toSortedArray(): T[] {
    return [...this.heap].sort((a, b) => this.compare(a, b));
  }

  private bubbleUp(idx: number): void {
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (this.compare(this.heap[idx], this.heap[parent]) < 0) {
        [this.heap[idx], this.heap[parent]] = [this.heap[parent], this.heap[idx]];
        idx = parent;
      } else {
        break;
      }
    }
  }

  private sinkDown(idx: number): void {
    const n = this.heap.length;
    while (true) {
      let smallest = idx;
      const left = (idx << 1) + 1;
      const right = left + 1;
      if (left < n && this.compare(this.heap[left], this.heap[smallest]) < 0) smallest = left;
      if (right < n && this.compare(this.heap[right], this.heap[smallest]) < 0) smallest = right;
      if (smallest !== idx) {
        [this.heap[idx], this.heap[smallest]] = [this.heap[smallest], this.heap[idx]];
        idx = smallest;
      } else {
        break;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 3A. DOUBLY LINKED LIST (Care Pathway Pasien RS)
// ---------------------------------------------------------------------------
class DoublyNode<T> {
  data: T;
  prev: DoublyNode<T> | null = null;
  next: DoublyNode<T> | null = null;
  constructor(data: T) {
    this.data = data;
  }
}

export class CustomDoublyLinkedList<T> {
  private head: DoublyNode<T> | null = null;
  private tail: DoublyNode<T> | null = null;
  private cursor: DoublyNode<T> | null = null;
  private count = 0;

  constructor(initialItems: T[] = []) {
    initialItems.forEach((item) => this.append(item));
    this.cursor = this.head;
  }

  append(data: T): void {
    const node = new DoublyNode(data);
    if (!this.head) {
      this.head = this.tail = this.cursor = node;
    } else {
      this.tail!.next = node;
      node.prev = this.tail;
      this.tail = node;
    }
    this.count++;
  }

  insertAfterCursor(data: T): void {
    if (!this.cursor) {
      this.append(data);
      return;
    }
    const node = new DoublyNode(data);
    node.prev = this.cursor;
    node.next = this.cursor.next;
    if (this.cursor.next) this.cursor.next.prev = node;
    else this.tail = node;
    this.cursor.next = node;
    this.count++;
  }

  moveNext(): boolean {
    if (this.cursor?.next) {
      this.cursor = this.cursor.next;
      return true;
    }
    return false;
  }

  movePrev(): boolean {
    if (this.cursor?.prev) {
      this.cursor = this.cursor.prev;
      return true;
    }
    return false;
  }

  removeAtCursor(): T | null {
    if (!this.cursor) return null;
    const target = this.cursor;
    const prevNode = target.prev;
    const nextNode = target.next;

    if (prevNode) prevNode.next = nextNode;
    else this.head = nextNode;

    if (nextNode) nextNode.prev = prevNode;
    else this.tail = prevNode;

    this.cursor = nextNode ?? prevNode;
    this.count = Math.max(0, this.count - 1);
    return target.data;
  }

  find(predicate: (data: T) => boolean): T | null {
    let cur = this.head;
    while (cur) {
      if (predicate(cur.data)) return cur.data;
      cur = cur.next;
    }
    return null;
  }

  size(): number {
    return this.count;
  }

  toArrayWithCursor(): Array<{ data: T; active: boolean }> {
    const out: Array<{ data: T; active: boolean }> = [];
    let cur = this.head;
    while (cur) {
      out.push({ data: cur.data, active: cur === this.cursor });
      cur = cur.next;
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// 3B. CIRCULAR LINKED LIST (Event Donor PMI Repeat Cycle)
// ---------------------------------------------------------------------------
class CircularNode<T> {
  data: T;
  next: CircularNode<T> | null = null;
  constructor(data: T) {
    this.data = data;
  }
}

export class CustomCircularLinkedList<T> {
  private current: CircularNode<T> | null = null;
  private tail: CircularNode<T> | null = null;
  private count = 0;

  append(data: T): void {
    const node = new CircularNode(data);
    if (!this.current) {
      this.current = node;
      this.tail = node;
      node.next = node;
    } else {
      this.tail!.next = node;
      node.next = this.current;
      this.tail = node;
    }
    this.count++;
  }

  advance(): T | null {
    if (!this.current) return null;
    this.current = this.current.next;
    return this.current ? this.current.data : null;
  }

  prev(): T | null {
    if (!this.current || this.count <= 1) return this.current ? this.current.data : null;
    let ptr = this.current;
    for (let i = 0; i < this.count - 1; i++) {
      ptr = ptr.next!;
    }
    this.current = ptr;
    return this.current.data;
  }

  removeCurrent(): T | null {
    if (!this.current) return null;
    const removed = this.current.data;
    if (this.count === 1) {
      this.current = null;
      this.tail = null;
      this.count = 0;
      return removed;
    }
    let prevPtr = this.current;
    for (let i = 0; i < this.count - 1; i++) {
      prevPtr = prevPtr.next!;
    }
    prevPtr.next = this.current.next;
    if (this.tail === this.current) this.tail = prevPtr;
    this.current = this.current.next;
    this.count--;
    return removed;
  }

  size(): number {
    return this.count;
  }

  getCurrent(): T | null {
    return this.current ? this.current.data : null;
  }

  toArray(): T[] {
    if (!this.current) return [];
    const list: T[] = [];
    let ptr = this.current;
    for (let i = 0; i < this.count; i++) {
      list.push(ptr.data);
      ptr = ptr.next!;
    }
    return list;
  }
}

// ---------------------------------------------------------------------------
// 4 & 5. N-ARY TREE + RECURSIVE DFS AGGREGATION
// ---------------------------------------------------------------------------
export interface RegionTreeNode {
  id: string;
  name: string;
  level: "Kota" | "Wilayah" | "RS";
  facilityId?: string;
  children: RegionTreeNode[];
}

export interface RecursiveAggregationResult {
  freeBeds: number;
  totalBeds: number;
  igdWaiting: number;
  recursiveCalls: number;
  visitedNodes: string[];
}

export function findTreeNodeRecursive(
  node: RegionTreeNode,
  targetId: string
): RegionTreeNode | null {
  if (node.id === targetId) return node;
  for (const child of node.children) {
    const found = findTreeNodeRecursive(child, targetId);
    if (found) return found;
  }
  return null;
}

export function aggregateRegionRecursive(
  node: RegionTreeNode,
  lookup: Record<string, { freeBeds: number; totalBeds: number; igdWaiting: number }>,
  acc: RecursiveAggregationResult = {
    freeBeds: 0,
    totalBeds: 0,
    igdWaiting: 0,
    recursiveCalls: 0,
    visitedNodes: [],
  }
): RecursiveAggregationResult {
  acc.recursiveCalls += 1;
  acc.visitedNodes.push(node.name);

  if (node.facilityId && lookup[node.facilityId]) {
    const f = lookup[node.facilityId];
    acc.freeBeds += f.freeBeds;
    acc.totalBeds += f.totalBeds;
    acc.igdWaiting += f.igdWaiting;
  }

  for (const child of node.children) {
    aggregateRegionRecursive(child, lookup, acc);
  }
  return acc;
}

// ---------------------------------------------------------------------------
// 6. WEIGHTED GRAPH + DIJKSTRA & BFS
// ---------------------------------------------------------------------------
export interface GraphEdge {
  to: string;
  distanceKm: number;
  trafficFactor: number;
}

export interface ShortestPathResult {
  path: string[];
  cost: number;
  distanceKm: number;
  visitedCount: number;
}

export class CustomWeightedGraph {
  private adj = new Map<string, GraphEdge[]>();

  addVertex(id: string): void {
    if (!this.adj.has(id)) this.adj.set(id, []);
  }

  addEdge(u: string, v: string, distanceKm: number, trafficFactor = 1.0): void {
    this.addVertex(u);
    this.addVertex(v);
    this.adj.get(u)!.push({ to: v, distanceKm, trafficFactor });
    this.adj.get(v)!.push({ to: u, distanceKm, trafficFactor });
  }

  getEdge(u: string, v: string): GraphEdge | undefined {
    return this.adj.get(u)?.find((e) => e.to === v);
  }

  dijkstra(startId: string, endId: string): ShortestPathResult {
    const dist: Record<string, number> = {};
    const rawDist: Record<string, number> = {};
    const prev: Record<string, string | null> = {};
    const visited = new Set<string>();

    for (const v of this.adj.keys()) {
      dist[v] = Infinity;
      rawDist[v] = Infinity;
      prev[v] = null;
    }
    dist[startId] = 0;
    rawDist[startId] = 0;

    while (visited.size < this.adj.size) {
      let current: string | null = null;
      let bestDist = Infinity;

      for (const [node, d] of Object.entries(dist)) {
        if (!visited.has(node) && d < bestDist) {
          bestDist = d;
          current = node;
        }
      }

      if (!current || current === endId) break;
      visited.add(current);

      for (const edge of this.adj.get(current) || []) {
        if (visited.has(edge.to)) continue;
        const candidate = dist[current] + edge.distanceKm * edge.trafficFactor;
        if (candidate < dist[edge.to]) {
          dist[edge.to] = candidate;
          rawDist[edge.to] = rawDist[current] + edge.distanceKm;
          prev[edge.to] = current;
        }
      }
    }

    const path: string[] = [];
    let cur: string | null = endId;
    while (cur) {
      path.unshift(cur);
      cur = prev[cur] ?? null;
    }

    if (path[0] !== startId) {
      return { path: [], cost: Infinity, distanceKm: Infinity, visitedCount: visited.size };
    }
    return {
      path,
      cost: Number(dist[endId].toFixed(2)),
      distanceKm: Number(rawDist[endId].toFixed(2)),
      visitedCount: visited.size,
    };
  }

  bfs(startId: string, endId: string): { path: string[]; visitedCount: number } {
    const queue = new CustomQueue<string>();
    const visited = new Set<string>([startId]);
    const prev: Record<string, string | null> = { [startId]: null };
    queue.enqueue(startId);

    while (queue.size() > 0) {
      const current = queue.dequeue()!;
      if (current === endId) break;
      for (const edge of this.adj.get(current) || []) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          prev[edge.to] = current;
          queue.enqueue(edge.to);
        }
      }
    }

    const path: string[] = [];
    let cur: string | null = endId;
    while (cur) {
      path.unshift(cur);
      cur = prev[cur] ?? null;
    }
    return {
      path: path[0] === startId ? path : [],
      visitedCount: visited.size,
    };
  }
}

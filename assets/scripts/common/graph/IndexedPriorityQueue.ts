/************************************************************************************
 * FileName: IndexedPriorityQueue.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:26:18
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of Common/misc/PriorityQueue.h — IndexedPriorityQLow */
export class IndexedPriorityQLow {
    private keys: number[];
    private heap: number[];
    private invHeap: number[];
    private size = 0;
    private maxSize: number;

    constructor(keys: number[], maxSize: number) {
        this.keys = keys;
        this.maxSize = maxSize;
        this.heap = new Array(maxSize + 1).fill(0);
        this.invHeap = new Array(maxSize + 1).fill(0);
    }

    empty(): boolean {
        return this.size === 0;
    }

    insert(idx: number): void {
        ++this.size;
        this.heap[this.size] = idx;
        this.invHeap[idx] = this.size;
        this.reorderUpwards(this.size);
    }

    Pop(): number {
        this.swap(1, this.size);
        this.reorderDownwards(1, this.size - 1);
        return this.heap[this.size--];
    }

    ChangePriority(idx: number): void {
        this.reorderUpwards(this.invHeap[idx]);
    }

    private swap(a: number, b: number): void {
        const temp = this.heap[a];
        this.heap[a] = this.heap[b];
        this.heap[b] = temp;
        this.invHeap[this.heap[a]] = a;
        this.invHeap[this.heap[b]] = b;
    }

    private reorderUpwards(nd: number): void {
        while (nd > 1 && this.keys[this.heap[nd / 2]] > this.keys[this.heap[nd]]) {
            this.swap(Math.floor(nd / 2), nd);
            nd = Math.floor(nd / 2);
        }
    }

    private reorderDownwards(nd: number, heapSize: number): void {
        while (2 * nd <= heapSize) {
            let child = 2 * nd;
            if (child < heapSize && this.keys[this.heap[child]] > this.keys[this.heap[child + 1]]) {
                ++child;
            }
            if (this.keys[this.heap[nd]] > this.keys[this.heap[child]]) {
                this.swap(child, nd);
                nd = child;
            } else {
                break;
            }
        }
    }
}

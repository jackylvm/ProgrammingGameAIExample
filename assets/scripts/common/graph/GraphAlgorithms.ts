/************************************************************************************
 * FileName: GraphAlgorithms.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:25:50
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {GraphEdge} from './GraphEdge';
import {ConstEdgeIterator, SparseGraph} from './SparseGraph';
import {IndexedPriorityQLow} from './IndexedPriorityQueue';
import {HeuristicEuclid} from './AStarHeuristicPolicies';

const visited = 1;
const unvisited = 0;
const noParentAssigned = -1;

/** Port of Common/Graph/GraphAlgorithms.h — Graph_SearchDFS */
export class GraphSearchDFS {
    private graph: SparseGraph;
    private visited: number[];
    private route: number[];
    private spanningTree: GraphEdge[] = [];
    private source: number;
    private target: number;
    private found: boolean;

    constructor(graph: SparseGraph, source: number, target = -1) {
        this.graph = graph;
        this.source = source;
        this.target = target;
        this.found = false;
        this.visited = new Array(graph.NumNodes()).fill(unvisited);
        this.route = new Array(graph.NumNodes()).fill(noParentAssigned);
        this.found = this.search();
    }

    Found(): boolean {
        return this.found;
    }

    GetSearchTree(): GraphEdge[] {
        return this.spanningTree;
    }

    GetPathToTarget(): number[] {
        const path: number[] = [];
        if (!this.found || this.target < 0) return path;

        let nd = this.target;
        path.unshift(nd);
        while (nd !== this.source) {
            nd = this.route[nd];
            path.unshift(nd);
        }
        return path;
    }

    private search(): boolean {
        const stack: GraphEdge[] = [];
        const dummy = new GraphEdge(this.source, this.source, 0);
        stack.push(dummy);

        while (stack.length > 0) {
            const next = stack.pop()!;
            this.route[next.To()] = next.From();

            if (next !== dummy) {
                this.spanningTree.push(next);
            }

            this.visited[next.To()] = visited;

            if (next.To() === this.target) {
                return true;
            }

            const it = new ConstEdgeIterator(this.graph, next.To());
            for (let pE = it.begin(); !it.end(); pE = it.next()) {
                if (pE && this.visited[pE.To()] === unvisited) {
                    stack.push(pE);
                }
            }
        }
        return false;
    }
}

/** Port of Common/Graph/GraphAlgorithms.h — Graph_SearchBFS */
export class GraphSearchBFS {
    private graph: SparseGraph;
    private visited: number[];
    private route: number[];
    private spanningTree: GraphEdge[] = [];
    private source: number;
    private target: number;
    private found: boolean;

    constructor(graph: SparseGraph, source: number, target = -1) {
        this.graph = graph;
        this.source = source;
        this.target = target;
        this.found = false;
        this.visited = new Array(graph.NumNodes()).fill(unvisited);
        this.route = new Array(graph.NumNodes()).fill(noParentAssigned);
        this.found = this.search();
    }

    Found(): boolean {
        return this.found;
    }

    GetSearchTree(): GraphEdge[] {
        return this.spanningTree;
    }

    GetPathToTarget(): number[] {
        const path: number[] = [];
        if (!this.found || this.target < 0) return path;

        let nd = this.target;
        path.unshift(nd);
        while (nd !== this.source) {
            nd = this.route[nd];
            path.unshift(nd);
        }
        return path;
    }

    private search(): boolean {
        const queue: GraphEdge[] = [];
        const dummy = new GraphEdge(this.source, this.source, 0);
        queue.push(dummy);
        this.visited[this.source] = visited;

        while (queue.length > 0) {
            const next = queue.shift()!;
            this.route[next.To()] = next.From();

            if (next !== dummy) {
                this.spanningTree.push(next);
            }

            if (next.To() === this.target) {
                return true;
            }

            const it = new ConstEdgeIterator(this.graph, next.To());
            for (let pE = it.begin(); !it.end(); pE = it.next()) {
                if (pE && this.visited[pE.To()] === unvisited) {
                    queue.push(pE);
                    this.visited[pE.To()] = visited;
                }
            }
        }
        return false;
    }
}

/** Port of Common/Graph/GraphAlgorithms.h — Graph_SearchDijkstra */
export class GraphSearchDijkstra {
    private graph: SparseGraph;
    private shortestPathTree: (GraphEdge | null)[];
    private costToThisNode: number[];
    private searchFrontier: (GraphEdge | null)[];
    private source: number;
    private target: number;

    constructor(graph: SparseGraph, source: number, target = -1) {
        this.graph = graph;
        this.source = source;
        this.target = target;
        this.shortestPathTree = new Array(graph.NumNodes()).fill(null);
        this.searchFrontier = new Array(graph.NumNodes()).fill(null);
        this.costToThisNode = new Array(graph.NumNodes()).fill(0);
        this.search();
    }

    GetSPT(): GraphEdge[] {
        return this.shortestPathTree.filter((e): e is GraphEdge => e !== null);
    }

    GetSearchTree(): GraphEdge[] {
        return this.GetSPT();
    }

    GetPathToTarget(): number[] {
        const path: number[] = [];
        if (this.target < 0) return path;

        let nd = this.target;
        path.unshift(nd);

        while (nd !== this.source && this.shortestPathTree[nd] !== null) {
            nd = this.shortestPathTree[nd]!.From();
            path.unshift(nd);
        }
        return path;
    }

    GetCostToTarget(): number {
        return this.costToThisNode[this.target];
    }

    GetCostToNode(nd: number): number {
        return this.costToThisNode[nd];
    }

    private search(): void {
        const pq = new IndexedPriorityQLow(this.costToThisNode, this.graph.NumNodes());
        pq.insert(this.source);

        while (!pq.empty()) {
            const nextClosestNode = pq.Pop();
            this.shortestPathTree[nextClosestNode] = this.searchFrontier[nextClosestNode];

            if (nextClosestNode === this.target) return;

            const it = new ConstEdgeIterator(this.graph, nextClosestNode);
            for (let pE = it.begin(); !it.end(); pE = it.next()) {
                if (!pE) continue;
                const newCost = this.costToThisNode[nextClosestNode] + pE.Cost();

                if (this.searchFrontier[pE.To()] === null) {
                    this.costToThisNode[pE.To()] = newCost;
                    pq.insert(pE.To());
                    this.searchFrontier[pE.To()] = pE;
                } else if (
                    newCost < this.costToThisNode[pE.To()] &&
                    this.shortestPathTree[pE.To()] === null
                ) {
                    this.costToThisNode[pE.To()] = newCost;
                    pq.ChangePriority(pE.To());
                    this.searchFrontier[pE.To()] = pE;
                }
            }
        }
    }
}

/** Port of Common/Graph/GraphAlgorithms.h — Graph_SearchAStar */
export class GraphSearchAStar {
    private graph: SparseGraph;
    private gCosts: number[];
    private fCosts: number[];
    private shortestPathTree: (GraphEdge | null)[];
    private searchFrontier: (GraphEdge | null)[];
    private source: number;
    private target: number;

    constructor(graph: SparseGraph, source: number, target: number) {
        this.graph = graph;
        this.source = source;
        this.target = target;
        this.shortestPathTree = new Array(graph.NumNodes()).fill(null);
        this.searchFrontier = new Array(graph.NumNodes()).fill(null);
        this.gCosts = new Array(graph.NumNodes()).fill(0);
        this.fCosts = new Array(graph.NumNodes()).fill(0);
        this.search();
    }

    GetSPT(): GraphEdge[] {
        return this.shortestPathTree.filter((e): e is GraphEdge => e !== null);
    }

    GetSearchTree(): GraphEdge[] {
        return this.GetSPT();
    }

    GetPathToTarget(): number[] {
        const path: number[] = [];
        if (this.target < 0) return path;

        let nd = this.target;
        path.unshift(nd);

        while (nd !== this.source && this.shortestPathTree[nd] !== null) {
            nd = this.shortestPathTree[nd]!.From();
            path.unshift(nd);
        }
        return path;
    }

    GetCostToTarget(): number {
        return this.gCosts[this.target];
    }

    private search(): void {
        const pq = new IndexedPriorityQLow(this.fCosts, this.graph.NumNodes());
        pq.insert(this.source);

        while (!pq.empty()) {
            const nextClosestNode = pq.Pop();
            this.shortestPathTree[nextClosestNode] = this.searchFrontier[nextClosestNode];

            if (nextClosestNode === this.target) return;

            const it = new ConstEdgeIterator(this.graph, nextClosestNode);
            for (let pE = it.begin(); !it.end(); pE = it.next()) {
                if (!pE) continue;
                const hCost = HeuristicEuclid.Calculate(this.graph, this.target, pE.To());
                const gCost = this.gCosts[nextClosestNode] + pE.Cost();

                if (this.searchFrontier[pE.To()] === null) {
                    this.fCosts[pE.To()] = gCost + hCost;
                    this.gCosts[pE.To()] = gCost;
                    pq.insert(pE.To());
                    this.searchFrontier[pE.To()] = pE;
                } else if (gCost < this.gCosts[pE.To()] && this.shortestPathTree[pE.To()] === null) {
                    this.fCosts[pE.To()] = gCost + hCost;
                    this.gCosts[pE.To()] = gCost;
                    pq.ChangePriority(pE.To());
                    this.searchFrontier[pE.To()] = pE;
                }
            }
        }
    }
}

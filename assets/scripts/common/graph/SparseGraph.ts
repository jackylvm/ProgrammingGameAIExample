/************************************************************************************
 * FileName: SparseGraph.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:26:45
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {GraphEdge} from './GraphEdge';
import {NavGraphNode} from './NavGraphNode';
import {invalid_node_index} from './NodeTypeEnumerations';

/** Const edge iterator matching C++ SparseGraph::ConstEdgeIterator */
export class ConstEdgeIterator {
    private graph: SparseGraph;
    private nodeIndex: number;
    private cur = 0;

    constructor(graph: SparseGraph, nodeIndex: number) {
        this.graph = graph;
        this.nodeIndex = nodeIndex;
        this.cur = 0;
    }

    begin(): GraphEdge | null {
        this.cur = 0;
        const edges = this.graph.getEdges(this.nodeIndex);
        return edges.length > 0 ? edges[0] : null;
    }

    next(): GraphEdge | null {
        ++this.cur;
        const edges = this.graph.getEdges(this.nodeIndex);
        if (this.end()) return null;
        return edges[this.cur];
    }

    end(): boolean {
        return this.cur >= this.graph.getEdges(this.nodeIndex).length;
    }
}

/** Port of Common/Graph/SparseGraph.h */
export class SparseGraph {
    private nodes: NavGraphNode[] = [];
    private edges: GraphEdge[][] = [];
    private digraph: boolean;
    private nextNodeIndex = 0;

    constructor(digraph: boolean) {
        this.digraph = digraph;
    }

    GetNode(idx: number): NavGraphNode {
        return this.nodes[idx];
    }

    GetEdge(from: number, to: number): GraphEdge {
        for (const e of this.edges[from]) {
            if (e.To() === to) return e;
        }
        throw new Error(`SparseGraph::GetEdge: edge ${from}->${to} does not exist`);
    }

    GetNextFreeNodeIndex(): number {
        return this.nextNodeIndex;
    }

    AddNode(node: NavGraphNode): number {
        if (node.Index() < this.nodes.length) {
            this.nodes[node.Index()] = node;
            return this.nextNodeIndex;
        }
        this.nodes.push(node);
        this.edges.push([]);
        return this.nextNodeIndex++;
    }

    RemoveNode(node: number): void {
        this.nodes[node].SetIndex(invalid_node_index);

        if (!this.digraph) {
            for (const curEdge of this.edges[node]) {
                const toList = this.edges[curEdge.To()];
                for (let i = 0; i < toList.length; ++i) {
                    if (toList[i].To() === node) {
                        toList.splice(i, 1);
                        break;
                    }
                }
            }
            this.edges[node] = [];
        } else {
            this.cullInvalidEdges();
        }
    }

    AddEdge(edge: GraphEdge): void {
        if (
            this.nodes[edge.To()].Index() !== invalid_node_index &&
            this.nodes[edge.From()].Index() !== invalid_node_index
        ) {
            if (this.uniqueEdge(edge.From(), edge.To())) {
                this.edges[edge.From()].push(edge);
            }

            if (!this.digraph) {
                if (this.uniqueEdge(edge.To(), edge.From())) {
                    const newEdge = new GraphEdge(edge.To(), edge.From(), edge.Cost());
                    this.edges[edge.To()].push(newEdge);
                }
            }
        }
    }

    RemoveEdge(from: number, to: number): void {
        if (!this.digraph) {
            const toList = this.edges[to];
            for (let i = 0; i < toList.length; ++i) {
                if (toList[i].To() === from) {
                    toList.splice(i, 1);
                    break;
                }
            }
        }

        const fromList = this.edges[from];
        for (let i = 0; i < fromList.length; ++i) {
            if (fromList[i].To() === to) {
                fromList.splice(i, 1);
                break;
            }
        }
    }

    SetEdgeCost(from: number, to: number, cost: number): void {
        for (const curEdge of this.edges[from]) {
            if (curEdge.To() === to) {
                curEdge.SetCost(cost);
                break;
            }
        }
    }

    NumNodes(): number {
        return this.nodes.length;
    }

    NumActiveNodes(): number {
        let count = 0;
        for (const n of this.nodes) {
            if (n.Index() !== invalid_node_index) ++count;
        }
        return count;
    }

    NumEdges(): number {
        let tot = 0;
        for (const list of this.edges) tot += list.length;
        return tot;
    }

    isDigraph(): boolean {
        return this.digraph;
    }

    isEmpty(): boolean {
        return this.nodes.length === 0;
    }

    isNodePresent(nd: number): boolean {
        if (nd >= this.nodes.length || this.nodes[nd].Index() === invalid_node_index) {
            return false;
        }
        return true;
    }

    isEdgePresent(from: number, to: number): boolean {
        if (this.isNodePresent(from) && this.isNodePresent(to)) {
            for (const curEdge of this.edges[from]) {
                if (curEdge.To() === to) return true;
            }
            return false;
        }
        return false;
    }

    Clear(): void {
        this.nextNodeIndex = 0;
        this.nodes = [];
        this.edges = [];
    }

    getEdges(node: number): GraphEdge[] {
        return this.edges[node] ?? [];
    }

    private uniqueEdge(from: number, to: number): boolean {
        for (const curEdge of this.edges[from]) {
            if (curEdge.To() === to) return false;
        }
        return true;
    }

    private cullInvalidEdges(): void {
        for (const edgeList of this.edges) {
            for (let i = edgeList.length - 1; i >= 0; --i) {
                const curEdge = edgeList[i];
                if (
                    this.nodes[curEdge.To()].Index() === invalid_node_index ||
                    this.nodes[curEdge.From()].Index() === invalid_node_index
                ) {
                    edgeList.splice(i, 1);
                }
            }
        }
    }
}

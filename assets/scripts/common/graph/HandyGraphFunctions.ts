/************************************************************************************
 * FileName: HandyGraphFunctions.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:26:08
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../math/Vector2D';
import {GraphEdge} from './GraphEdge';
import {NavGraphNode} from './NavGraphNode';
import {ConstEdgeIterator, SparseGraph} from './SparseGraph';

function validNeighbour(x: number, y: number, numCellsX: number, numCellsY: number): boolean {
    return !(x < 0 || x >= numCellsX || y < 0 || y >= numCellsY);
}

/** Port of HandyGraphFunctions.h — GraphHelper_AddAllNeighboursToGridNode */
export function addNeighbours(
    graph: SparseGraph,
    row: number,
    col: number,
    cellsX: number,
    cellsY: number,
): void {
    for (let i = -1; i < 2; ++i) {
        for (let j = -1; j < 2; ++j) {
            const nodeX = col + j;
            const nodeY = row + i;

            if (i === 0 && j === 0) continue;

            if (validNeighbour(nodeX, nodeY, cellsX, cellsY)) {
                const posNode = graph.GetNode(row * cellsX + col).Pos();
                const posNeighbour = graph.GetNode(nodeY * cellsX + nodeX).Pos();
                const dist = posNode.Distance(posNeighbour);

                const newEdge = new GraphEdge(row * cellsX + col, nodeY * cellsX + nodeX, dist);
                graph.AddEdge(newEdge);
            }
        }
    }
}

/** Port of HandyGraphFunctions.h — GraphHelper_CreateGrid */
export function createGrid(
    graph: SparseGraph,
    cx: number,
    cy: number,
    cellsX: number,
    cellsY: number,
): void {
    const cellWidth = cx / cellsX;
    const cellHeight = cy / cellsY;
    const midX = cellWidth / 2;
    const midY = cellHeight / 2;

    for (let row = 0; row < cellsY; ++row) {
        for (let col = 0; col < cellsX; ++col) {
            graph.AddNode(
                new NavGraphNode(
                    graph.GetNextFreeNodeIndex(),
                    new Vector2D(midX + col * cellWidth, midY + row * cellHeight),
                ),
            );
        }
    }

    for (let row = 0; row < cellsY; ++row) {
        for (let col = 0; col < cellsX; ++col) {
            addNeighbours(graph, row, col, cellsX, cellsY);
        }
    }
}

/** Port of HandyGraphFunctions.h — WeightNavGraphNodeEdges */
export function weightNavGraphNodeEdges(graph: SparseGraph, node: number, weight: number): void {
    const it = new ConstEdgeIterator(graph, node);
    for (let pE = it.begin(); !it.end(); pE = it.next()) {
        if (!pE) continue;
        const dist = graph.GetNode(pE.From()).Pos().Distance(graph.GetNode(pE.To()).Pos());
        graph.SetEdgeCost(pE.From(), pE.To(), dist * weight);

        if (!graph.isDigraph()) {
            graph.SetEdgeCost(pE.To(), pE.From(), dist * weight);
        }
    }
}

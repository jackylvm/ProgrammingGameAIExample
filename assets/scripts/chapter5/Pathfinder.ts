/************************************************************************************
 * FileName: Pathfinder.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:16:19
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {MaxDouble} from '../common/misc/utils';
import {Vector2D} from '../common/math/Vector2D';
import {GraphEdge} from '../common/graph/GraphEdge';
import {NavGraphNode} from '../common/graph/NavGraphNode';
import {SparseGraph} from '../common/graph/SparseGraph';
import {GraphSearchAStar, GraphSearchBFS, GraphSearchDFS, GraphSearchDijkstra,} from '../common/graph/GraphAlgorithms';
import {addNeighbours, createGrid, weightNavGraphNodeEdges} from '../common/graph/HandyGraphFunctions';
import {AlgorithmType, BrushType, ClientHeight, ClientWidth,} from './constants';

/** Port of Buckland_Chapter5-Pathfinder/Pathfinder.cpp */
export class Pathfinder {
    private terrainType: number[] = [];
    private path: number[] = [];
    private graph: SparseGraph | null = null;
    private subTree: GraphEdge[] = [];
    private costToTarget = 0;
    private currentAlgorithm = AlgorithmType.non;
    private currentTerrainBrush = BrushType.normal;
    private cellWidth = 0;
    private cellHeight = 0;
    private cellsX = 0;
    private cellsY = 0;
    private cxClient = 0;
    private cyClient = 0;
    private sourceCell = 0;
    private targetCell = 0;
    private showGraph = false;
    private showTiles = true;
    private timeTaken = 0;

    CreateGraph(cellsUp: number, cellsAcross: number, clientW = ClientWidth, clientH = ClientHeight): void {
        this.cxClient = clientW;
        this.cyClient = clientH;
        this.terrainType = new Array(cellsUp * cellsAcross).fill(BrushType.normal);
        this.cellsX = cellsAcross;
        this.cellsY = cellsUp;
        this.cellWidth = clientW / cellsAcross;
        this.cellHeight = clientH / cellsUp;

        this.graph = new SparseGraph(false);
        createGrid(this.graph, clientW, clientH, cellsAcross, cellsUp);

        this.pointToIndex(this.cxClient / 2, this.cellHeight * 2, (idx) => {
            this.targetCell = idx;
        });
        this.pointToIndex(this.cxClient / 2, this.cyClient - this.cellHeight * 2, (idx) => {
            this.sourceCell = idx;
        });

        this.path = [];
        this.subTree = [];
        this.currentAlgorithm = AlgorithmType.non;
        this.timeTaken = 0;
    }

    PointToIndex(x: number, y: number): number {
        let result = -1;
        this.pointToIndex(x, y, (idx) => {
            result = idx;
        });
        return result;
    }

    private pointToIndex(x: number, y: number, out: (idx: number) => void): boolean {
        const cx = Math.floor(x / this.cellWidth);
        const cy = Math.floor(y / this.cellHeight);

        if (cx < 0 || cy < 0 || cx >= this.cellsX || cy >= this.cellsY) {
            out(-1);
            return false;
        }

        out(cy * this.cellsX + cx);
        return true;
    }

    GetTerrainCost(brush: BrushType): number {
        const costNormal = 1.0;
        const costWater = 2.0;
        const costMud = 1.5;

        switch (brush) {
            case BrushType.normal:
                return costNormal;
            case BrushType.water:
                return costWater;
            case BrushType.mud:
                return costMud;
            default:
                return MaxDouble;
        }
    }

    PaintTerrain(x: number, y: number): void {
        const cx = Math.floor(x / this.cellWidth);
        const cy = Math.floor(y / this.cellHeight);

        if (cx > this.cellsX || cy > this.cellsY - 1) return;

        this.subTree = [];
        this.path = [];

        if (this.currentTerrainBrush === BrushType.source || this.currentTerrainBrush === BrushType.target) {
            const cellIndex = cy * this.cellsX + cx;
            if (this.currentTerrainBrush === BrushType.source) {
                this.sourceCell = cellIndex;
            } else {
                this.targetCell = cellIndex;
            }
        } else {
            this.UpdateGraphFromBrush(this.currentTerrainBrush, cy * this.cellsX + cx);
        }

        this.UpdateAlgorithm();
    }

    UpdateGraphFromBrush(brush: number, cellIndex: number): void {
        if (!this.graph) return;

        this.terrainType[cellIndex] = brush;

        if (brush === BrushType.obstacle) {
            this.graph.RemoveNode(cellIndex);
        } else {
            if (!this.graph.isNodePresent(cellIndex)) {
                const y = Math.floor(cellIndex / this.cellsY);
                const x = cellIndex - y * this.cellsY;

                this.graph.AddNode(
                    new NavGraphNode(
                        cellIndex,
                        new Vector2D(
                            x * this.cellWidth + this.cellWidth / 2,
                            y * this.cellHeight + this.cellHeight / 2,
                        ),
                    ),
                );

                addNeighbours(this.graph, y, x, this.cellsX, this.cellsY);
            }

            weightNavGraphNodeEdges(this.graph, cellIndex, this.GetTerrainCost(brush as BrushType));
        }
    }

    UpdateAlgorithm(): void {
        switch (this.currentAlgorithm) {
            case AlgorithmType.non:
                break;
            case AlgorithmType.search_dfs:
                this.CreatePathDFS();
                break;
            case AlgorithmType.search_bfs:
                this.CreatePathBFS();
                break;
            case AlgorithmType.search_dijkstra:
                this.CreatePathDijkstra();
                break;
            case AlgorithmType.search_astar:
                this.CreatePathAStar();
                break;
            default:
                break;
        }
    }

    CreatePathDFS(): void {
        if (!this.graph) return;
        this.currentAlgorithm = AlgorithmType.search_dfs;
        this.path = [];
        this.subTree = [];

        const t0 = performance.now();
        const dfs = new GraphSearchDFS(this.graph, this.sourceCell, this.targetCell);
        this.timeTaken = performance.now() - t0;

        if (dfs.Found()) {
            this.path = dfs.GetPathToTarget();
        }
        this.subTree = dfs.GetSearchTree();
        this.costToTarget = 0;
    }

    CreatePathBFS(): void {
        if (!this.graph) return;
        this.currentAlgorithm = AlgorithmType.search_bfs;
        this.path = [];
        this.subTree = [];

        const t0 = performance.now();
        const bfs = new GraphSearchBFS(this.graph, this.sourceCell, this.targetCell);
        this.timeTaken = performance.now() - t0;

        if (bfs.Found()) {
            this.path = bfs.GetPathToTarget();
        }
        this.subTree = bfs.GetSearchTree();
        this.costToTarget = 0;
    }

    CreatePathDijkstra(): void {
        if (!this.graph) return;
        this.currentAlgorithm = AlgorithmType.search_dijkstra;

        const t0 = performance.now();
        const djk = new GraphSearchDijkstra(this.graph, this.sourceCell, this.targetCell);
        this.timeTaken = performance.now() - t0;

        this.path = djk.GetPathToTarget();
        this.subTree = djk.GetSPT();
        this.costToTarget = djk.GetCostToTarget();
    }

    CreatePathAStar(): void {
        if (!this.graph) return;
        this.currentAlgorithm = AlgorithmType.search_astar;

        const t0 = performance.now();
        const astar = new GraphSearchAStar(this.graph, this.sourceCell, this.targetCell);
        this.timeTaken = performance.now() - t0;

        this.path = astar.GetPathToTarget();
        this.subTree = astar.GetSPT();
        this.costToTarget = astar.GetCostToTarget();
    }

    SaveMapText(): string {
        const lines: string[] = [];
        lines.push(String(this.cellsX));
        lines.push(String(this.cellsY));
        for (let t = 0; t < this.terrainType.length; ++t) {
            if (t === this.sourceCell) {
                lines.push(String(BrushType.source));
            } else if (t === this.targetCell) {
                lines.push(String(BrushType.target));
            } else {
                lines.push(String(this.terrainType[t]));
            }
        }
        return lines.join('\n');
    }

    LoadMapText(text: string): void {
        const tokens = text
            .trim()
            .split(/\s+/)
            .map((s) => parseInt(s, 10));
        let i = 0;
        const cellsX = tokens[i++];
        const cellsY = tokens[i++];
        this.CreateGraph(cellsY, cellsX);

        for (let t = 0; t < cellsX * cellsY; ++t) {
            const terrain = tokens[i++];
            if (terrain === BrushType.source) {
                this.sourceCell = t;
            } else if (terrain === BrushType.target) {
                this.targetCell = t;
            } else {
                this.terrainType[t] = terrain;
                this.UpdateGraphFromBrush(terrain, t);
            }
        }
    }

    LoadFromTerrainArray(cellsX: number, cellsY: number, terrain: number[]): void {
        this.CreateGraph(cellsY, cellsX);
        for (let t = 0; t < terrain.length; ++t) {
            const val = terrain[t];
            if (val === BrushType.source) {
                this.sourceCell = t;
            } else if (val === BrushType.target) {
                this.targetCell = t;
            } else {
                this.terrainType[t] = val;
                this.UpdateGraphFromBrush(val, t);
            }
        }
    }

    ToggleShowGraph(): void {
        this.showGraph = !this.showGraph;
    }

    SwitchGraphOn(): void {
        this.showGraph = true;
    }

    SwitchGraphOff(): void {
        this.showGraph = false;
    }

    isShowGraphOn(): boolean {
        return this.showGraph;
    }

    ToggleShowTiles(): void {
        this.showTiles = !this.showTiles;
    }

    SwitchTilesOn(): void {
        this.showTiles = true;
    }

    SwitchTilesOff(): void {
        this.showTiles = false;
    }

    isShowTilesOn(): boolean {
        return this.showTiles;
    }

    ChangeBrush(newBrush: BrushType): void {
        this.currentTerrainBrush = newBrush;
    }

    ChangeSource(cell: number): void {
        this.sourceCell = cell;
    }

    ChangeTarget(cell: number): void {
        this.targetCell = cell;
    }

    SetAlgorithm(algo: AlgorithmType): void {
        this.currentAlgorithm = algo;
        this.UpdateAlgorithm();
    }

    GetNameOfCurrentSearchAlgorithm(): string {
        switch (this.currentAlgorithm) {
            case AlgorithmType.non:
                return '';
            case AlgorithmType.search_astar:
                return 'A Star';
            case AlgorithmType.search_bfs:
                return 'Breadth First';
            case AlgorithmType.search_dfs:
                return 'Depth First';
            case AlgorithmType.search_dijkstra:
                return 'Dijkstras';
            default:
                return 'UNKNOWN!';
        }
    }

    Graph(): SparseGraph | null {
        return this.graph;
    }

    Path(): number[] {
        return this.path;
    }

    SubTree(): GraphEdge[] {
        return this.subTree;
    }

    CostToTarget(): number {
        return this.costToTarget;
    }

    TimeTaken(): number {
        return this.timeTaken;
    }

    CurrentBrush(): BrushType {
        return this.currentTerrainBrush;
    }

    CurrentAlgorithm(): AlgorithmType {
        return this.currentAlgorithm;
    }

    SourceCell(): number {
        return this.sourceCell;
    }

    TargetCell(): number {
        return this.targetCell;
    }

    Terrain(): number[] {
        return this.terrainType;
    }

    TerrainAt(index: number): number {
        return this.terrainType[index];
    }

    CellWidth(): number {
        return this.cellWidth;
    }

    CellHeight(): number {
        return this.cellHeight;
    }

    CellsX(): number {
        return this.cellsX;
    }

    CellsY(): number {
        return this.cellsY;
    }

    ClientWidth(): number {
        return this.cxClient;
    }

    ClientHeight(): number {
        return this.cyClient;
    }
}

/************************************************************************************
 * FileName: RavenMap.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:21:14
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {LineIntersection2D} from '../common/geometry/LineGeometry';
import {Wall2D} from '../common/geometry/Wall2D';
import {GraphEdge} from '../common/graph/GraphEdge';
import {createGrid} from '../common/graph/HandyGraphFunctions';
import {SparseGraph} from '../common/graph/SparseGraph';
import {Vector2D} from '../common/math/Vector2D';
import {RandInt} from '../common/misc/utils';
import {RavenP} from './RavenParams';

const GRID_CELLS_X = 20;
const GRID_CELLS_Y = 15;

interface Aabb {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}

/** Port of Raven_Map — multi-room teaching arena with nav graph */
export class RavenMap {
    private walls: Wall2D[] = [];
    private graph: SparseGraph = new SparseGraph(false);
    private spawns: Vector2D[] = [];
    private healthPads: Vector2D[] = [];
    private solidBoxes: Aabb[] = [];
    private cx = 0;
    private cy = 0;

    CreateDefaultArena(w: number, h: number): void {
        this.cx = w;
        this.cy = h;
        this.walls = [];
        this.spawns = [];
        this.healthPads = [];
        this.solidBoxes = [];
        this.graph = new SparseGraph(false);

        // Outer boundary
        this.addWall(0, h, 0, 0);
        this.addWall(0, 0, w, 0);
        this.addWall(w, 0, w, h);
        this.addWall(w, h, 0, h);

        // --- Complex interior: rooms, corridors, cover ---
        // Four corner rooms (solid blocks)
        this.addSolidBox(70, 70, 170, 150);
        this.addSolidBox(w - 170, 70, w - 70, 150);
        this.addSolidBox(70, h - 150, 170, h - 70);
        this.addSolidBox(w - 170, h - 150, w - 70, h - 70);

        // Central bunker (with a small notch feeling via offset boxes)
        this.addSolidBox(270, 200, 370, 280);
        this.addSolidBox(250, 220, 270, 260);
        this.addSolidBox(370, 220, 390, 260);

        // Mid-left / mid-right cover pillars
        this.addSolidBox(200, 210, 230, 270);
        this.addSolidBox(410, 210, 440, 270);

        // Horizontal corridor chicanes (leave gaps as doorways)
        // Top lane barriers
        this.addWall(180, 175, 250, 175);
        this.addWall(390, 175, 460, 175);
        // Bottom lane barriers
        this.addWall(180, 305, 250, 305);
        this.addWall(390, 305, 460, 305);

        // Vertical corridor walls with mid openings
        this.addWall(195, 150, 195, 200);
        this.addWall(195, 280, 195, 330);
        this.addWall(445, 150, 445, 200);
        this.addWall(445, 280, 445, 330);

        // Angled / dog-leg cover near spawns approach
        this.addWall(230, 90, 310, 90);
        this.addWall(310, 90, 310, 130);
        this.addWall(330, 90, 410, 90);
        this.addWall(330, 90, 330, 130);

        this.addWall(230, 390, 310, 390);
        this.addWall(310, 350, 310, 390);
        this.addWall(330, 390, 410, 390);
        this.addWall(330, 350, 330, 390);

        // Side alcoves
        this.addSolidBox(20, 210, 55, 270);
        this.addSolidBox(w - 55, 210, w - 20, 270);

        createGrid(this.graph, w, h, GRID_CELLS_X, GRID_CELLS_Y);
        this.removeInvalidNodes();
        this.removeEdgesCrossingWalls();

        // Corner spawns remain in open lanes
        this.spawns.push(new Vector2D(40, 40));
        this.spawns.push(new Vector2D(w - 40, 40));
        this.spawns.push(new Vector2D(40, h - 40));
        this.spawns.push(new Vector2D(w - 40, h - 40));

        // Contested health pads
        this.healthPads.push(new Vector2D(w / 2, 55));
        this.healthPads.push(new Vector2D(w / 2, h - 55));
        this.healthPads.push(new Vector2D(110, h / 2));
        this.healthPads.push(new Vector2D(w - 110, h / 2));
    }

    Walls(): Wall2D[] {
        return this.walls;
    }

    GetNavGraph(): SparseGraph {
        return this.graph;
    }

    GetRandomNodeLocation(): Vector2D {
        const active: number[] = [];
        for (let i = 0; i < this.graph.NumNodes(); ++i) {
            if (this.graph.isNodePresent(i)) {
                active.push(i);
            }
        }
        if (active.length === 0) {
            return new Vector2D(this.cx / 2, this.cy / 2);
        }
        const idx = active[RandInt(0, active.length - 1)];
        return this.graph.GetNode(idx).Pos().clone();
    }

    GetSpawnPoints(): Vector2D[] {
        return this.spawns;
    }

    HealthPads(): Vector2D[] {
        return this.healthPads;
    }

    Cx(): number {
        return this.cx;
    }

    Cy(): number {
        return this.cy;
    }

    isPathObstructed(a: Vector2D, b: Vector2D): boolean {
        for (const wall of this.walls) {
            if (LineIntersection2D(a, b, wall.From(), wall.To())) {
                return true;
            }
        }
        return false;
    }

    /** Center-segment LOS plus radius clearance at destination */
    canWalkBetween(from: Vector2D, to: Vector2D, radius = RavenP.Bot_Scale): boolean {
        if (this.isPathObstructed(from, to)) return false;
        if (this.isInsideAnySolid(to)) return false;
        return !this.isTooCloseToWalls(to, radius);
    }

    private isInsideAnySolid(p: Vector2D): boolean {
        for (const box of this.solidBoxes) {
            if (this.isInsideObstacle(p, box.minX, box.minY, box.maxX, box.maxY)) {
                return true;
            }
        }
        return false;
    }

    private addWall(x1: number, y1: number, x2: number, y2: number): void {
        this.walls.push(new Wall2D(new Vector2D(x1, y1), new Vector2D(x2, y2)));
    }

    /** Closed rectangle obstacle (four walls + AABB for node culling) */
    private addSolidBox(minX: number, minY: number, maxX: number, maxY: number): void {
        this.solidBoxes.push({minX, minY, maxX, maxY});
        this.addWall(minX, minY, maxX, minY);
        this.addWall(maxX, minY, maxX, maxY);
        this.addWall(maxX, maxY, minX, maxY);
        this.addWall(minX, maxY, minX, minY);
    }

    private removeInvalidNodes(): void {
        const margin = RavenP.Bot_Scale;
        for (let i = 0; i < this.graph.NumNodes(); ++i) {
            if (!this.graph.isNodePresent(i)) continue;

            const pos = this.graph.GetNode(i).Pos();
            let inside = false;
            for (const box of this.solidBoxes) {
                if (this.isInsideObstacle(pos, box.minX, box.minY, box.maxX, box.maxY)) {
                    inside = true;
                    break;
                }
            }
            if (inside || this.isTooCloseToWalls(pos, margin)) {
                this.graph.RemoveNode(i);
            }
        }
    }

    private removeEdgesCrossingWalls(): void {
        const toRemove: GraphEdge[] = [];
        for (let n = 0; n < this.graph.NumNodes(); ++n) {
            if (!this.graph.isNodePresent(n)) continue;
            for (const edge of this.graph.getEdges(n)) {
                if (edge.From() !== n) continue;
                const from = this.graph.GetNode(edge.From()).Pos();
                const to = this.graph.GetNode(edge.To()).Pos();
                if (this.isPathObstructed(from, to)) {
                    toRemove.push(edge);
                }
            }
        }
        for (const edge of toRemove) {
            this.graph.RemoveEdge(edge.From(), edge.To());
        }
    }

    private isInsideObstacle(
        p: Vector2D, minX: number, minY: number, maxX: number, maxY: number,
    ): boolean {
        return p.x > minX && p.x < maxX && p.y > minY && p.y < maxY;
    }

    private isTooCloseToWalls(p: Vector2D, margin: number): boolean {
        for (const wall of this.walls) {
            if (this.distPointToSegment(p, wall.From(), wall.To()) < margin) {
                return true;
            }
        }
        return false;
    }

    private distPointToSegment(p: Vector2D, a: Vector2D, b: Vector2D): number {
        const ab = b.sub(a);
        const ap = p.sub(a);
        const abLenSq = ab.LengthSq();
        if (abLenSq < 1e-9) return p.Distance(a);

        let t = ap.Dot(ab) / abLenSq;
        t = Math.max(0, Math.min(1, t));
        const closest = a.add(ab.mul(t));
        return p.Distance(closest);
    }
}

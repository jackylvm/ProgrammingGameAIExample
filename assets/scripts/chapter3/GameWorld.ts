/************************************************************************************
 * FileName: GameWorld.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:46:50
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import {BaseGameEntity} from '../common/game/BaseGameEntity';
import {Wall2D} from '../common/geometry/Wall2D';
import {RandFloat, RandInt, RandomClamped, TwoPi} from '../common/misc/utils';
import {Obstacle} from './Obstacle';
import {Path} from './Path';
import {DEFAULT_STEERING_PARAMS, loadFromJson, SteeringParamsData} from './SteeringParams';
import {Vehicle} from './Vehicle';

function tagNeighbors<T extends BaseGameEntity>(
    entity: BaseGameEntity,
    container: T[],
    radius: number,
): void {
    for (const other of container) {
        other.UnTag();
        const to = other.Pos().sub(entity.Pos());
        const range = radius + other.BRadius();
        if (other !== entity && to.LengthSq() < range * range) {
            other.Tag();
        }
    }
}

function twoCirclesOverlapped(
    c1: Vector2D, r1: number, c2: Vector2D, r2: number,
): boolean {
    const distSq = c1.DistanceSq(c2);
    return distSq < (r1 + r2) * (r1 + r2);
}

function overlapped(ob: Obstacle, obstacles: Obstacle[], minGap: number): boolean {
    for (const o of obstacles) {
        if (twoCirclesOverlapped(
            ob.Pos(), ob.BRadius() + minGap,
            o.Pos(), o.BRadius(),
        )) {
            return true;
        }
    }
    return false;
}

/** Port of Buckland Ch3 GameWorld */
export class GameWorld {
    private vehicles: Vehicle[] = [];
    private obstacles: Obstacle[] = [];
    private walls: Wall2D[] = [];
    private path: Path;
    private paused = false;
    private cx: number;
    private cy: number;
    private crosshair: Vector2D;
    private params: SteeringParamsData;

    constructor(cx: number, cy: number, params: SteeringParamsData = DEFAULT_STEERING_PARAMS) {
        this.cx = cx;
        this.cy = cy;
        this.params = params;
        this.crosshair = new Vector2D(cx / 2, cy / 2);

        const border = 30;
        this.path = new Path(5, border, border, cx - border, cy - border, true);

        for (let a = 0; a < params.numAgents; a++) {
            const spawnPos = new Vector2D(
                cx / 2 + RandomClamped() * cx / 2,
                cy / 2 + RandomClamped() * cy / 2,
            );
            const vehicle = new Vehicle(
                this,
                spawnPos,
                RandFloat() * TwoPi,
                new Vector2D(),
                params.vehicleMass,
                params.maxSteeringForce,
                params.maxSpeed,
                params.maxTurnRatePerSecond,
                params.vehicleScale,
                params,
            );
            vehicle.Steering().FlockingOn();
            this.vehicles.push(vehicle);
        }

        this.CreateWalls();
        this.CreateObstacles();
    }

    static fromJson(cx: number, cy: number, json: Record<string, unknown>): GameWorld {
        return new GameWorld(cx, cy, loadFromJson(json));
    }

    Update(time_elapsed: number): void {
        if (this.paused) return;
        for (const v of this.vehicles) {
            v.Update(time_elapsed);
        }
    }

    TogglePause(): void {
        this.paused = !this.paused;
    }

    Paused(): boolean {
        return this.paused;
    }

    Agents(): Vehicle[] {
        return this.vehicles;
    }

    Obstacles(): BaseGameEntity[] {
        return this.obstacles;
    }

    Walls(): Wall2D[] {
        return this.walls;
    }

    Crosshair(): Vector2D {
        return this.crosshair;
    }

    Params(): SteeringParamsData {
        return this.params;
    }

    PathRef(): Path {
        return this.path;
    }

    cxClient(): number {
        return this.cx;
    }

    cyClient(): number {
        return this.cy;
    }

    SetCrosshair(v: Vector2D): void {
        for (const ob of this.obstacles) {
            if (ob.Pos().Distance(v) < ob.BRadius()) return;
        }
        this.crosshair = v.clone();
    }

    TagVehiclesWithinViewRange(vehicle: BaseGameEntity, range: number): void {
        tagNeighbors(vehicle, this.vehicles, range);
    }

    TagObstaclesWithinViewRange(vehicle: BaseGameEntity, range: number): void {
        tagNeighbors(vehicle, this.obstacles, range);
    }

    CreateWalls(): void {
        this.walls = [];
        const borderSize = 20;
        const cornerSize = 0.2;
        const vDist = this.cy - 2 * borderSize;
        const hDist = this.cx - 2 * borderSize;

        const verts = [
            new Vector2D(hDist * cornerSize + borderSize, borderSize),
            new Vector2D(this.cx - borderSize - hDist * cornerSize, borderSize),
            new Vector2D(this.cx - borderSize, borderSize + vDist * cornerSize),
            new Vector2D(this.cx - borderSize, this.cy - borderSize - vDist * cornerSize),
            new Vector2D(this.cx - borderSize - hDist * cornerSize, this.cy - borderSize),
            new Vector2D(hDist * cornerSize + borderSize, this.cy - borderSize),
            new Vector2D(borderSize, this.cy - borderSize - vDist * cornerSize),
            new Vector2D(borderSize, borderSize + vDist * cornerSize),
        ];

        for (let w = 0; w < verts.length - 1; w++) {
            this.walls.push(new Wall2D(verts[w], verts[w + 1]));
        }
        this.walls.push(new Wall2D(verts[verts.length - 1], verts[0]));
    }

    CreateObstacles(): void {
        this.obstacles = [];
        const minGap = 20;
        const border = 10;

        for (let o = 0; o < this.params.numObstacles; o++) {
            let tries = 0;
            while (tries < 2000) {
                tries++;
                const radius = RandInt(this.params.minObstacleRadius, this.params.maxObstacleRadius);
                const ob = new Obstacle(
                    RandInt(radius + border, this.cx - radius - border),
                    RandInt(radius + border, this.cy - radius - 30 - border),
                    radius,
                );
                if (!overlapped(ob, this.obstacles, minGap)) {
                    this.obstacles.push(ob);
                    break;
                }
            }
        }
    }

    ClearObstacles(): void {
        this.obstacles = [];
    }

    ConfigureAllBehaviors(fn: (v: Vehicle) => void): void {
        for (const v of this.vehicles) fn(v);
    }
}

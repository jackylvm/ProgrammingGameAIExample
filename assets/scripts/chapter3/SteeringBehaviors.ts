/************************************************************************************
 * FileName: SteeringBehaviors.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:47:31
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {BaseGameEntity} from '../common/game/BaseGameEntity';
import {Wall2D} from '../common/geometry/Wall2D';
import {HalfPi, MaxDouble, RandFloat, RandomClamped, TwoPi,} from '../common/misc/utils';
import {Path} from './Path';
import {DEFAULT_STEERING_PARAMS, SteeringParamsData} from './SteeringParams';
import {Vehicle} from './Vehicle';

export enum SummingMethod {
    weighted_average = 0,
    prioritized = 1,
    dithered = 2,
}

enum BehaviorType {
    none = 0,
    seek = 0x00002,
    flee = 0x00004,
    arrive = 0x00008,
    wander = 0x00010,
    cohesion = 0x00020,
    separation = 0x00040,
    alignment = 0x00080,
    obstacle_avoidance = 0x00100,
    wall_avoidance = 0x00200,
    follow_path = 0x00400,
    pursuit = 0x00800,
    evade = 0x01000,
    flock = 0x08000,
}

enum Deceleration {
    slow = 3,
    normal = 2,
    fast = 1,
}

const WanderRad = 1.2;
const WanderDist = 2.0;
const WanderJitterPerSec = 80.0;
const WaypointSeekDist = 20;

function pointToWorldSpace(
    point: Vector2D, heading: Vector2D, side: Vector2D, position: Vector2D,
): Vector2D {
    const rx = point.x * heading.x + point.y * side.x;
    const ry = point.x * heading.y + point.y * side.y;
    return new Vector2D(rx + position.x, ry + position.y);
}

function pointToLocalSpace(
    point: Vector2D, heading: Vector2D, side: Vector2D, position: Vector2D,
): Vector2D {
    const tx = point.x - position.x;
    const ty = point.y - position.y;
    return new Vector2D(tx * heading.x + ty * heading.y, tx * side.x + ty * side.y);
}

function vectorToWorldSpace(vec: Vector2D, heading: Vector2D, side: Vector2D): Vector2D {
    return new Vector2D(
        vec.x * heading.x + vec.y * side.x,
        vec.x * heading.y + vec.y * side.y,
    );
}

function rotateAroundOrigin(v: Vector2D, ang: number): Vector2D {
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    return new Vector2D(v.x * cos - v.y * sin, v.x * sin + v.y * cos);
}

function lineIntersection2D(
    A: Vector2D, B: Vector2D, C: Vector2D, D: Vector2D,
    dist: { value: number }, point: Vector2D,
): boolean {
    const rTop = (A.y - C.y) * (D.x - C.x) - (A.x - C.x) * (D.y - C.y);
    const rBot = (B.x - A.x) * (D.y - C.y) - (B.y - A.y) * (D.x - C.x);
    const sTop = (A.y - C.y) * (B.x - A.x) - (A.x - C.x) * (B.y - A.y);
    const sBot = rBot;

    if (rBot === 0 || sBot === 0) return false;

    const r = rTop / rBot;
    const s = sTop / sBot;

    if (r > 0 && r < 1 && s > 0 && s < 1) {
        dist.value = A.Distance(B) * r;
        point.x = A.x + r * (B.x - A.x);
        point.y = A.y + r * (B.y - A.y);
        return true;
    }

    dist.value = 0;
    return false;
}

/** Port of Buckland Ch3 SteeringBehavior */
export class SteeringBehavior {
    private vehicle: Vehicle;
    private params: SteeringParamsData;
    private steeringForce = new Vector2D();
    private flags = 0;
    private target = new Vector2D();
    private targetAgent1: Vehicle | null = null;
    private dBoxLength: number;
    private feelers: Vector2D[] = [new Vector2D(), new Vector2D(), new Vector2D()];
    private wanderTarget = new Vector2D();
    private wanderJitter = WanderJitterPerSec;
    private wanderRadius = WanderRad;
    private wanderDistance = WanderDist;
    private waypointSeekDistSq = WaypointSeekDist * WaypointSeekDist;
    private path: Path;
    private deceleration = Deceleration.normal;
    private summingMethod = SummingMethod.prioritized;

    constructor(vehicle: Vehicle, params: SteeringParamsData = DEFAULT_STEERING_PARAMS) {
        this.vehicle = vehicle;
        this.params = params;
        this.dBoxLength = params.minDetectionBoxLength;

        const theta = RandFloat() * TwoPi;
        this.wanderTarget = new Vector2D(
            this.wanderRadius * Math.cos(theta),
            this.wanderRadius * Math.sin(theta),
        );

        this.path = new Path();
        this.path.LoopOn();
    }

    Force(): Vector2D {
        return this.steeringForce;
    }

    SetTarget(t: Vector2D): void {
        this.target = t.clone();
    }

    SetTargetAgent1(agent: Vehicle | null): void {
        this.targetAgent1 = agent;
    }

    SetSummingMethod(sm: SummingMethod): void {
        this.summingMethod = sm;
    }

    PathRef(): Path {
        return this.path;
    }

    private On(bt: BehaviorType): boolean {
        return (this.flags & bt) === bt;
    }

    private SetFlag(bt: BehaviorType, on: boolean): void {
        if (on) this.flags |= bt;
        else if (this.On(bt)) this.flags ^= bt;
    }

    SeekOn(): void {
        this.flags |= BehaviorType.seek;
    }

    SeekOff(): void {
        this.SetFlag(BehaviorType.seek, false);
    }

    isSeekOn(): boolean {
        return this.On(BehaviorType.seek);
    }

    FleeOn(): void {
        this.flags |= BehaviorType.flee;
    }

    FleeOff(): void {
        this.SetFlag(BehaviorType.flee, false);
    }

    isFleeOn(): boolean {
        return this.On(BehaviorType.flee);
    }

    ArriveOn(): void {
        this.flags |= BehaviorType.arrive;
    }

    ArriveOff(): void {
        this.SetFlag(BehaviorType.arrive, false);
    }

    isArriveOn(): boolean {
        return this.On(BehaviorType.arrive);
    }

    WanderOn(): void {
        this.flags |= BehaviorType.wander;
    }

    WanderOff(): void {
        this.SetFlag(BehaviorType.wander, false);
    }

    isWanderOn(): boolean {
        return this.On(BehaviorType.wander);
    }

    PursuitOn(v: Vehicle): void {
        this.flags |= BehaviorType.pursuit;
        this.targetAgent1 = v;
    }

    PursuitOff(): void {
        this.SetFlag(BehaviorType.pursuit, false);
    }

    isPursuitOn(): boolean {
        return this.On(BehaviorType.pursuit);
    }

    EvadeOn(v: Vehicle): void {
        this.flags |= BehaviorType.evade;
        this.targetAgent1 = v;
    }

    EvadeOff(): void {
        this.SetFlag(BehaviorType.evade, false);
    }

    isEvadeOn(): boolean {
        return this.On(BehaviorType.evade);
    }

    CohesionOn(): void {
        this.flags |= BehaviorType.cohesion;
    }

    CohesionOff(): void {
        this.SetFlag(BehaviorType.cohesion, false);
    }

    isCohesionOn(): boolean {
        return this.On(BehaviorType.cohesion);
    }

    SeparationOn(): void {
        this.flags |= BehaviorType.separation;
    }

    SeparationOff(): void {
        this.SetFlag(BehaviorType.separation, false);
    }

    isSeparationOn(): boolean {
        return this.On(BehaviorType.separation);
    }

    AlignmentOn(): void {
        this.flags |= BehaviorType.alignment;
    }

    AlignmentOff(): void {
        this.SetFlag(BehaviorType.alignment, false);
    }

    isAlignmentOn(): boolean {
        return this.On(BehaviorType.alignment);
    }

    ObstacleAvoidanceOn(): void {
        this.flags |= BehaviorType.obstacle_avoidance;
    }

    ObstacleAvoidanceOff(): void {
        this.SetFlag(BehaviorType.obstacle_avoidance, false);
    }

    isObstacleAvoidanceOn(): boolean {
        return this.On(BehaviorType.obstacle_avoidance);
    }

    WallAvoidanceOn(): void {
        this.flags |= BehaviorType.wall_avoidance;
    }

    WallAvoidanceOff(): void {
        this.SetFlag(BehaviorType.wall_avoidance, false);
    }

    isWallAvoidanceOn(): boolean {
        return this.On(BehaviorType.wall_avoidance);
    }

    FollowPathOn(): void {
        this.flags |= BehaviorType.follow_path;
    }

    FollowPathOff(): void {
        this.SetFlag(BehaviorType.follow_path, false);
    }

    isFollowPathOn(): boolean {
        return this.On(BehaviorType.follow_path);
    }

    FlockingOn(): void {
        this.CohesionOn();
        this.AlignmentOn();
        this.SeparationOn();
        this.WanderOn();
    }

    FlockingOff(): void {
        this.CohesionOff();
        this.AlignmentOff();
        this.SeparationOff();
        this.WanderOff();
    }

    AllOff(): void {
        this.flags = BehaviorType.none;
    }

    Calculate(): Vector2D {
        this.steeringForce.Zero();

        if (this.On(BehaviorType.separation) || this.On(BehaviorType.alignment) || this.On(BehaviorType.cohesion)) {
            this.vehicle.World()?.TagVehiclesWithinViewRange(this.vehicle, this.params.viewDistance);
        }

        switch (this.summingMethod) {
            case SummingMethod.weighted_average:
                this.steeringForce = this.CalculateWeightedSum();
                break;
            case SummingMethod.dithered:
                this.steeringForce = this.CalculateDithered();
                break;
            default:
                this.steeringForce = this.CalculatePrioritized();
                break;
        }

        return this.steeringForce;
    }

    private AccumulateForce(runningTot: Vector2D, forceToAdd: Vector2D): boolean {
        const magnitudeSoFar = runningTot.Length();
        const magnitudeRemaining = this.vehicle.MaxForce() - magnitudeSoFar;
        if (magnitudeRemaining <= 0) return false;

        const magnitudeToAdd = forceToAdd.Length();
        if (magnitudeToAdd < magnitudeRemaining) {
            runningTot.x += forceToAdd.x;
            runningTot.y += forceToAdd.y;
        } else {
            const n = Vec2DNormalize(forceToAdd);
            runningTot.x += n.x * magnitudeRemaining;
            runningTot.y += n.y * magnitudeRemaining;
        }
        return true;
    }

    private CalculatePrioritized(): Vector2D {
        const force = new Vector2D();
        const world = this.vehicle.World();
        if (!world) return force;

        if (this.On(BehaviorType.wall_avoidance)) {
            const f = this.WallAvoidance(world.Walls()).mul(this.params.wallAvoidanceWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.obstacle_avoidance)) {
            const f = this.ObstacleAvoidance(world.Obstacles()).mul(this.params.obstacleAvoidanceWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.evade) && this.targetAgent1) {
            const f = this.Evade(this.targetAgent1).mul(this.params.evadeWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.flee)) {
            const f = this.Flee(world.Crosshair()).mul(this.params.fleeWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.separation)) {
            const f = this.Separation(world.Agents()).mul(this.params.separationWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.alignment)) {
            const f = this.Alignment(world.Agents()).mul(this.params.alignmentWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.cohesion)) {
            const f = this.Cohesion(world.Agents()).mul(this.params.cohesionWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.seek)) {
            const f = this.Seek(world.Crosshair()).mul(this.params.seekWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.arrive)) {
            const f = this.Arrive(world.Crosshair(), this.deceleration).mul(this.params.arriveWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.wander)) {
            const f = this.Wander().mul(this.params.wanderWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.pursuit) && this.targetAgent1) {
            const f = this.Pursuit(this.targetAgent1).mul(this.params.pursuitWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        if (this.On(BehaviorType.follow_path)) {
            const f = this.FollowPath().mul(this.params.followPathWeight);
            if (!this.AccumulateForce(this.steeringForce, f)) return this.steeringForce;
        }

        return this.steeringForce;
    }

    private CalculateWeightedSum(): Vector2D {
        const world = this.vehicle.World();
        if (!world) return this.steeringForce;

        if (this.On(BehaviorType.wall_avoidance)) {
            this.steeringForce = this.steeringForce.add(
                this.WallAvoidance(world.Walls()).mul(this.params.wallAvoidanceWeight),
            );
        }
        if (this.On(BehaviorType.obstacle_avoidance)) {
            this.steeringForce = this.steeringForce.add(
                this.ObstacleAvoidance(world.Obstacles()).mul(this.params.obstacleAvoidanceWeight),
            );
        }
        if (this.On(BehaviorType.evade) && this.targetAgent1) {
            this.steeringForce = this.steeringForce.add(this.Evade(this.targetAgent1).mul(this.params.evadeWeight));
        }
        if (this.On(BehaviorType.separation)) {
            this.steeringForce = this.steeringForce.add(
                this.Separation(world.Agents()).mul(this.params.separationWeight),
            );
        }
        if (this.On(BehaviorType.alignment)) {
            this.steeringForce = this.steeringForce.add(
                this.Alignment(world.Agents()).mul(this.params.alignmentWeight),
            );
        }
        if (this.On(BehaviorType.cohesion)) {
            this.steeringForce = this.steeringForce.add(
                this.Cohesion(world.Agents()).mul(this.params.cohesionWeight),
            );
        }
        if (this.On(BehaviorType.wander)) {
            this.steeringForce = this.steeringForce.add(this.Wander().mul(this.params.wanderWeight));
        }
        if (this.On(BehaviorType.seek)) {
            this.steeringForce = this.steeringForce.add(this.Seek(world.Crosshair()).mul(this.params.seekWeight));
        }
        if (this.On(BehaviorType.flee)) {
            this.steeringForce = this.steeringForce.add(this.Flee(world.Crosshair()).mul(this.params.fleeWeight));
        }
        if (this.On(BehaviorType.arrive)) {
            this.steeringForce = this.steeringForce.add(
                this.Arrive(world.Crosshair(), this.deceleration).mul(this.params.arriveWeight),
            );
        }
        if (this.On(BehaviorType.pursuit) && this.targetAgent1) {
            this.steeringForce = this.steeringForce.add(
                this.Pursuit(this.targetAgent1).mul(this.params.pursuitWeight),
            );
        }
        if (this.On(BehaviorType.follow_path)) {
            this.steeringForce = this.steeringForce.add(this.FollowPath().mul(this.params.followPathWeight));
        }

        this.steeringForce.Truncate(this.vehicle.MaxForce());
        return this.steeringForce;
    }

    private CalculateDithered(): Vector2D {
        const world = this.vehicle.World();
        if (!world) return this.steeringForce;
        const p = this.params;

        const tryReturn = (f: Vector2D): Vector2D | null => {
            if (!f.isZero()) {
                f.Truncate(this.vehicle.MaxForce());
                return f;
            }
            return null;
        };

        if (this.On(BehaviorType.wall_avoidance) && RandFloat() < p.prWallAvoidance) {
            const r = tryReturn(this.WallAvoidance(world.Walls()).mul(p.wallAvoidanceWeight / p.prWallAvoidance));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.obstacle_avoidance) && RandFloat() < p.prObstacleAvoidance) {
            const r = tryReturn(this.ObstacleAvoidance(world.Obstacles()).mul(p.obstacleAvoidanceWeight / p.prObstacleAvoidance));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.separation) && RandFloat() < p.prSeparation) {
            const r = tryReturn(this.Separation(world.Agents()).mul(p.separationWeight / p.prSeparation));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.flee) && RandFloat() < p.prFlee) {
            const r = tryReturn(this.Flee(world.Crosshair()).mul(p.fleeWeight / p.prFlee));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.evade) && this.targetAgent1 && RandFloat() < p.prEvade) {
            const r = tryReturn(this.Evade(this.targetAgent1).mul(p.evadeWeight / p.prEvade));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.alignment) && RandFloat() < p.prAlignment) {
            const r = tryReturn(this.Alignment(world.Agents()).mul(p.alignmentWeight / p.prAlignment));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.cohesion) && RandFloat() < p.prCohesion) {
            const r = tryReturn(this.Cohesion(world.Agents()).mul(p.cohesionWeight / p.prCohesion));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.wander) && RandFloat() < p.prWander) {
            const r = tryReturn(this.Wander().mul(p.wanderWeight / p.prWander));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.seek) && RandFloat() < p.prSeek) {
            const r = tryReturn(this.Seek(world.Crosshair()).mul(p.seekWeight / p.prSeek));
            if (r) return this.steeringForce = r;
        }
        if (this.On(BehaviorType.arrive) && RandFloat() < p.prArrive) {
            const r = tryReturn(this.Arrive(world.Crosshair(), this.deceleration).mul(p.arriveWeight / p.prArrive));
            if (r) return this.steeringForce = r;
        }

        return this.steeringForce;
    }

    Seek(targetPos: Vector2D): Vector2D {
        const desired = Vec2DNormalize(targetPos.sub(this.vehicle.Pos())).mul(this.vehicle.MaxSpeed());
        return desired.sub(this.vehicle.Velocity());
    }

    Flee(targetPos: Vector2D): Vector2D {
        const desired = Vec2DNormalize(this.vehicle.Pos().sub(targetPos)).mul(this.vehicle.MaxSpeed());
        return desired.sub(this.vehicle.Velocity());
    }

    Arrive(targetPos: Vector2D, deceleration: Deceleration): Vector2D {
        const toTarget = targetPos.sub(this.vehicle.Pos());
        const dist = toTarget.Length();
        if (dist > 0) {
            const decelerationTweaker = 0.3;
            let speed = dist / (deceleration * decelerationTweaker);
            speed = Math.min(speed, this.vehicle.MaxSpeed());
            const desired = toTarget.mul(speed / dist);
            return desired.sub(this.vehicle.Velocity());
        }
        return new Vector2D();
    }

    Pursuit(evader: Vehicle): Vector2D {
        const toEvader = evader.Pos().sub(this.vehicle.Pos());
        const relativeHeading = this.vehicle.Heading().Dot(evader.Heading());
        if (toEvader.Dot(this.vehicle.Heading()) > 0 && relativeHeading < -0.95) {
            return this.Seek(evader.Pos());
        }
        const lookAhead = toEvader.Length() / (this.vehicle.MaxSpeed() + evader.Speed());
        return this.Seek(evader.Pos().add(evader.Velocity().mul(lookAhead)));
    }

    Evade(pursuer: Vehicle): Vector2D {
        const toPursuer = pursuer.Pos().sub(this.vehicle.Pos());
        const threatRange = 100;
        if (toPursuer.LengthSq() > threatRange * threatRange) return new Vector2D();
        const lookAhead = toPursuer.Length() / (this.vehicle.MaxSpeed() + pursuer.Speed());
        return this.Flee(pursuer.Pos().add(pursuer.Velocity().mul(lookAhead)));
    }

    Wander(): Vector2D {
        const jitter = this.wanderJitter * this.vehicle.TimeElapsed();
        this.wanderTarget.x += RandomClamped() * jitter;
        this.wanderTarget.y += RandomClamped() * jitter;
        this.wanderTarget.Normalize();
        this.wanderTarget = this.wanderTarget.mul(this.wanderRadius);

        const target = this.wanderTarget.add(new Vector2D(this.wanderDistance, 0));
        const worldTarget = pointToWorldSpace(
            target,
            this.vehicle.Heading(),
            this.vehicle.Side(),
            this.vehicle.Pos(),
        );
        return worldTarget.sub(this.vehicle.Pos());
    }

    ObstacleAvoidance(obstacles: BaseGameEntity[]): Vector2D {
        this.dBoxLength = this.params.minDetectionBoxLength +
            (this.vehicle.Speed() / this.vehicle.MaxSpeed()) * this.params.minDetectionBoxLength;

        this.vehicle.World()?.TagObstaclesWithinViewRange(this.vehicle, this.dBoxLength);

        let closest: BaseGameEntity | null = null;
        let distToClosestIP = MaxDouble;
        const localPosOfClosest = new Vector2D();

        for (const ob of obstacles) {
            if (!ob.IsTagged()) continue;

            const localPos = pointToLocalSpace(
                ob.Pos(), this.vehicle.Heading(), this.vehicle.Side(), this.vehicle.Pos(),
            );

            if (localPos.x >= 0) {
                const expandedRadius = ob.BRadius() + this.vehicle.BRadius();
                if (Math.abs(localPos.y) < expandedRadius) {
                    const cX = localPos.x;
                    const cY = localPos.y;
                    const sqrtPart = Math.sqrt(expandedRadius * expandedRadius - cY * cY);
                    let ip = cX - sqrtPart;
                    if (ip <= 0) ip = cX + sqrtPart;

                    if (ip < distToClosestIP) {
                        distToClosestIP = ip;
                        closest = ob;
                        localPosOfClosest.x = localPos.x;
                        localPosOfClosest.y = localPos.y;
                    }
                }
            }
        }

        const steeringForce = new Vector2D();
        if (closest) {
            const multiplier = 1.0 + (this.dBoxLength - localPosOfClosest.x) / this.dBoxLength;
            steeringForce.y = (closest.BRadius() - localPosOfClosest.y) * multiplier;
            const brakingWeight = 0.2;
            steeringForce.x = (closest.BRadius() - localPosOfClosest.x) * brakingWeight;
        }

        return vectorToWorldSpace(steeringForce, this.vehicle.Heading(), this.vehicle.Side());
    }

    private CreateFeelers(): void {
        this.feelers[0] = this.vehicle.Pos().add(
            this.vehicle.Heading().mul(this.params.wallDetectionFeelerLength),
        );
        let temp = rotateAroundOrigin(this.vehicle.Heading().clone(), HalfPi * 3.5);
        this.feelers[1] = this.vehicle.Pos().add(temp.mul(this.params.wallDetectionFeelerLength / 2));
        temp = rotateAroundOrigin(this.vehicle.Heading().clone(), HalfPi * 0.5);
        this.feelers[2] = this.vehicle.Pos().add(temp.mul(this.params.wallDetectionFeelerLength / 2));
    }

    WallAvoidance(walls: Wall2D[]): Vector2D {
        this.CreateFeelers();
        let distToClosestIP = MaxDouble;
        let closestWall = -1;
        const steeringForce = new Vector2D();
        const closestPoint = new Vector2D();
        const dist = {value: 0};

        for (let flr = 0; flr < this.feelers.length; flr++) {
            for (let w = 0; w < walls.length; w++) {
                const point = new Vector2D();
                if (lineIntersection2D(
                    this.vehicle.Pos(), this.feelers[flr],
                    walls[w].From(), walls[w].To(),
                    dist, point,
                )) {
                    if (dist.value < distToClosestIP) {
                        distToClosestIP = dist.value;
                        closestWall = w;
                        closestPoint.x = point.x;
                        closestPoint.y = point.y;
                    }
                }
            }

            if (closestWall >= 0) {
                const overShoot = this.feelers[flr].sub(closestPoint);
                const sf = walls[closestWall].Normal().mul(overShoot.Length());
                steeringForce.x += sf.x;
                steeringForce.y += sf.y;
            }
        }

        return steeringForce;
    }

    FollowPath(): Vector2D {
        if (this.vehicle.Pos().DistanceSq(this.path.CurrentWaypoint()) < this.waypointSeekDistSq) {
            this.path.SetNextWaypoint();
        }
        if (!this.path.Finished()) {
            return this.Seek(this.path.CurrentWaypoint());
        }
        return this.Arrive(this.path.CurrentWaypoint(), Deceleration.normal);
    }

    Separation(neighbors: Vehicle[]): Vector2D {
        const steeringForce = new Vector2D();
        for (const n of neighbors) {
            if (n !== this.vehicle && n.IsTagged() && n !== this.targetAgent1) {
                const toAgent = this.vehicle.Pos().sub(n.Pos());
                const len = toAgent.Length();
                if (len > 0) {
                    steeringForce.x += toAgent.x / len / len;
                    steeringForce.y += toAgent.y / len / len;
                }
            }
        }
        return steeringForce;
    }

    Alignment(neighbors: Vehicle[]): Vector2D {
        const averageHeading = new Vector2D();
        let count = 0;
        for (const n of neighbors) {
            if (n !== this.vehicle && n.IsTagged() && n !== this.targetAgent1) {
                averageHeading.x += n.Heading().x;
                averageHeading.y += n.Heading().y;
                count++;
            }
        }
        if (count > 0) {
            averageHeading.x /= count;
            averageHeading.y /= count;
            return averageHeading.sub(this.vehicle.Heading());
        }
        return averageHeading;
    }

    Cohesion(neighbors: Vehicle[]): Vector2D {
        const centerOfMass = new Vector2D();
        let count = 0;
        for (const n of neighbors) {
            if (n !== this.vehicle && n.IsTagged() && n !== this.targetAgent1) {
                centerOfMass.x += n.Pos().x;
                centerOfMass.y += n.Pos().y;
                count++;
            }
        }
        if (count > 0) {
            centerOfMass.x /= count;
            centerOfMass.y /= count;
            return Vec2DNormalize(this.Seek(centerOfMass));
        }
        return new Vector2D();
    }
}
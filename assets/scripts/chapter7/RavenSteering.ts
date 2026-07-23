/************************************************************************************
 * FileName: RavenSteering.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:22:08
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {LineIntersection2DWithDist} from '../common/geometry/LineGeometry';
import {Wall2D} from '../common/geometry/Wall2D';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {HalfPi, MaxDouble, RandomClamped, TwoPi} from '../common/misc/utils';
import {RavenP} from './RavenParams';
import type {RavenBot} from './RavenBot';

enum BehaviorType {
    none = 0,
    seek = 0x00002,
    arrive = 0x00008,
    wander = 0x00010,
    separation = 0x00040,
    wall_avoidance = 0x00200,
}

const WanderRad = 1.2;
const WanderDist = 2.0;
const Deceleration = 2;

function pointToWorldSpace(
    point: Vector2D, heading: Vector2D, side: Vector2D, position: Vector2D,
): Vector2D {
    const rx = point.x * heading.x + point.y * side.x;
    const ry = point.x * heading.y + point.y * side.y;
    return new Vector2D(rx + position.x, ry + position.y);
}

function rotateAroundOrigin(v: Vector2D, ang: number): Vector2D {
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    return new Vector2D(v.x * cos - v.y * sin, v.x * sin + v.y * cos);
}

/** Simplified Raven steering for RavenBot */
export class RavenSteering {
    private owner: RavenBot;
    private flags = BehaviorType.none;
    private target = new Vector2D();
    private steeringForce = new Vector2D();
    private feelers: Vector2D[] = [new Vector2D(), new Vector2D(), new Vector2D()];
    private wanderTarget = new Vector2D();

    constructor(owner: RavenBot) {
        this.owner = owner;
        const theta = Math.random() * TwoPi;
        this.wanderTarget = new Vector2D(
            WanderRad * Math.cos(theta),
            WanderRad * Math.sin(theta),
        );
    }

    Force(): Vector2D {
        return this.steeringForce;
    }

    SetTarget(t: Vector2D): void {
        this.target = t.clone();
    }

    SeekOn(): void {
        this.flags |= BehaviorType.seek;
    }

    SeekOff(): void {
        this.flags &= ~BehaviorType.seek;
    }

    ArriveOn(): void {
        this.flags |= BehaviorType.arrive;
    }

    ArriveOff(): void {
        this.flags &= ~BehaviorType.arrive;
    }

    WanderOn(): void {
        this.flags |= BehaviorType.wander;
    }

    WanderOff(): void {
        this.flags &= ~BehaviorType.wander;
    }

    SeparationOn(): void {
        this.flags |= BehaviorType.separation;
    }

    SeparationOff(): void {
        this.flags &= ~BehaviorType.separation;
    }

    WallAvoidanceOn(): void {
        this.flags |= BehaviorType.wall_avoidance;
    }

    WallAvoidanceOff(): void {
        this.flags &= ~BehaviorType.wall_avoidance;
    }

    AllOff(): void {
        this.flags = BehaviorType.none;
    }

    Calculate(): Vector2D {
        this.steeringForce.Zero();
        const world = this.owner.GetWorld();
        const walls = world.GetMap().Walls();

        if (this.flags & BehaviorType.wall_avoidance) {
            this.accumulate(this.WallAvoidance(walls).mul(RavenP.WallAvoidanceWeight));
        }
        if (this.flags & BehaviorType.separation) {
            this.accumulate(this.Separation().mul(RavenP.SeparationWeight));
        }
        if (this.flags & BehaviorType.seek) {
            this.accumulate(this.Seek(this.target).mul(RavenP.SeekWeight));
        }
        if (this.flags & BehaviorType.arrive) {
            this.accumulate(this.Arrive(this.target).mul(RavenP.ArriveWeight));
        }
        if (this.flags & BehaviorType.wander) {
            this.accumulate(this.Wander().mul(RavenP.WanderWeight));
        }

        return this.steeringForce;
    }

    private accumulate(force: Vector2D): void {
        const remaining = this.owner.MaxForce() - this.steeringForce.Length();
        if (remaining <= 0) return;
        const mag = force.Length();
        if (mag <= remaining) {
            this.steeringForce = this.steeringForce.add(force);
        } else {
            const n = Vec2DNormalize(force);
            this.steeringForce = this.steeringForce.add(n.mul(remaining));
        }
    }

    private Seek(targetPos: Vector2D): Vector2D {
        const desired = Vec2DNormalize(targetPos.sub(this.owner.Pos())).mul(this.owner.MaxSpeed());
        return desired.sub(this.owner.Velocity());
    }

    private Arrive(targetPos: Vector2D): Vector2D {
        const toTarget = targetPos.sub(this.owner.Pos());
        const dist = toTarget.Length();
        if (dist <= 0) return new Vector2D();
        const decelerationTweaker = 0.3;
        let speed = dist / (Deceleration * decelerationTweaker);
        speed = Math.min(speed, this.owner.MaxSpeed());
        return toTarget.mul(speed / dist).sub(this.owner.Velocity());
    }

    private Wander(): Vector2D {
        this.wanderTarget.x += RandomClamped() * 0.5;
        this.wanderTarget.y += RandomClamped() * 0.5;
        this.wanderTarget.Normalize();
        this.wanderTarget = this.wanderTarget.mul(WanderRad);

        const localTarget = this.wanderTarget.add(new Vector2D(WanderDist, 0));
        const worldTarget = pointToWorldSpace(
            localTarget,
            this.owner.Heading(),
            this.owner.Side(),
            this.owner.Pos(),
        );
        return worldTarget.sub(this.owner.Pos());
    }

    private Separation(): Vector2D {
        const force = new Vector2D();
        const viewDistSq = RavenP.ViewDistance * RavenP.ViewDistance;
        for (const bot of this.owner.GetWorld().GetAllBots()) {
            if (bot.ID() === this.owner.ID() || !bot.isAlive()) continue;
            const toAgent = this.owner.Pos().sub(bot.Pos());
            const distSq = toAgent.LengthSq();
            if (distSq > 0 && distSq < viewDistSq) {
                const len = Math.sqrt(distSq);
                force.x += toAgent.x / len / len;
                force.y += toAgent.y / len / len;
            }
        }
        return force;
    }

    private CreateFeelers(): void {
        const heading = this.owner.Heading();
        const pos = this.owner.Pos();
        const len = RavenP.WallDetectionFeelerLength;
        this.feelers[0] = pos.add(heading.mul(len));
        let temp = rotateAroundOrigin(heading.clone(), HalfPi * 3.5);
        this.feelers[1] = pos.add(temp.mul(len / 2));
        temp = rotateAroundOrigin(heading.clone(), HalfPi * 0.5);
        this.feelers[2] = pos.add(temp.mul(len / 2));
    }

    private WallAvoidance(walls: Wall2D[]): Vector2D {
        this.CreateFeelers();
        const steeringForce = new Vector2D();
        const dist = {value: 0};

        for (let flr = 0; flr < this.feelers.length; flr++) {
            let distToClosestIP = MaxDouble;
            let closestWall = -1;
            const closestPoint = new Vector2D();
            const feelerEnd = this.feelers[flr];
            const feelerVec = feelerEnd.sub(this.owner.Pos());
            const feelerLen = feelerVec.Length();

            for (let w = 0; w < walls.length; w++) {
                if (LineIntersection2DWithDist(
                    this.owner.Pos(), feelerEnd,
                    walls[w].From(), walls[w].To(),
                    dist,
                )) {
                    if (dist.value < distToClosestIP) {
                        distToClosestIP = dist.value;
                        closestWall = w;
                        const t = feelerLen > 0 ? dist.value / feelerLen : 0;
                        closestPoint.x = this.owner.Pos().x + feelerVec.x * t;
                        closestPoint.y = this.owner.Pos().y + feelerVec.y * t;
                    }
                }
            }

            if (closestWall >= 0) {
                const overShoot = feelerEnd.sub(closestPoint);
                const sf = walls[closestWall].Normal().mul(overShoot.Length());
                steeringForce.x += sf.x;
                steeringForce.y += sf.y;
            }
        }

        return steeringForce;
    }
}

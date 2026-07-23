/************************************************************************************
 * FileName: SoccerBall.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:14:18
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {MovingEntity} from '../common/game/MovingEntity';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {Wall2D} from '../common/geometry/Wall2D';
import {Telegram} from '../common/messaging/Telegram';
import {Pi, RandomClamped} from '../common/misc/utils';
import {Prm} from './SoccerParams';
import {DistanceToRayPlaneIntersection, LineIntersection2D, MaxDouble, span_type, Vec2DDistanceSq, Vec2DRotateAroundOrigin, WhereIsPoint,} from './geometry';

/** Port of SoccerBall.h / SoccerBall.cpp */
export class SoccerBall extends MovingEntity {
    private vOldPos: Vector2D;
    private pitchBoundary: Wall2D[];

    constructor(
        pos: Vector2D,
        BallSize: number,
        mass: number,
        PitchBoundary: Wall2D[],
    ) {
        super(
            pos,
            BallSize,
            new Vector2D(0, 0),
            -1.0,
            new Vector2D(0, 1),
            mass,
            new Vector2D(1, 1),
            0,
            0,
        );
        this.vOldPos = pos.clone();
        this.pitchBoundary = PitchBoundary;
    }

    override HandleMessage(_msg: Telegram): boolean {
        return false;
    }

    Kick(direction: Vector2D, force: number): void {
        direction.Normalize();
        const acceleration = direction.mul(force).div(this.dMass);
        this.vVelocity = acceleration;
    }

    override Update(_dt?: number): void {
        this.vOldPos = this.vPosition.clone();
        this.TestCollisionWithWalls(this.pitchBoundary);
        if (this.vVelocity.LengthSq() > Prm.Friction * Prm.Friction) {
            this.vVelocity = this.vVelocity.add(
                Vec2DNormalize(this.vVelocity).mul(Prm.Friction),
            );
            this.vPosition = this.vPosition.add(this.vVelocity);
            this.vHeading = Vec2DNormalize(this.vVelocity);
        }
        // If tunneling / overshoot left the ball outside, push it back in
        this.ResolveWallPenetration(this.pitchBoundary);
    }

    TimeToCoverDistance(A: Vector2D, B: Vector2D, force: number): number {
        const speed = force / this.dMass;
        const DistanceToCover = Vec2DDistanceSq(A, B) > 0 ? A.Distance(B) : 0;
        const term = speed * speed + 2.0 * DistanceToCover * Prm.Friction;
        if (term <= 0.0) return -1.0;
        const v = Math.sqrt(term);
        return (v - speed) / Prm.Friction;
    }

    FuturePosition(time: number): Vector2D {
        const ut = this.vVelocity.mul(time);
        const half_a_t_squared = 0.5 * Prm.Friction * time * time;
        const velNorm = Vec2DNormalize(this.vVelocity);
        const ScalarToVector = velNorm.mul(half_a_t_squared);
        return this.Pos().add(ut).add(ScalarToVector);
    }

    Trap(): void {
        this.vVelocity.Zero();
    }

    OldPos(): Vector2D {
        return this.vOldPos.clone();
    }

    PlaceAtPosition(NewPos: Vector2D): void {
        this.vPosition = NewPos.clone();
        this.vOldPos = this.vPosition.clone();
        this.vVelocity.Zero();
    }

    TestCollisionWithWalls(walls: Wall2D[]): void {
        let idxClosest = -1;
        const VelNormal = Vec2DNormalize(this.vVelocity);
        let DistToIntersection = MaxDouble;
        let CollisionPoint = new Vector2D();

        for (let w = 0; w < walls.length; ++w) {
            const ThisCollisionPoint = this.Pos().sub(walls[w].Normal().mul(this.BRadius()));
            let IntersectionPoint: Vector2D;

            if (WhereIsPoint(ThisCollisionPoint, walls[w].From(), walls[w].Normal()) === span_type.plane_backside) {
                const DistToWall = DistanceToRayPlaneIntersection(
                    ThisCollisionPoint, walls[w].Normal(), walls[w].From(), walls[w].Normal(),
                );
                IntersectionPoint = ThisCollisionPoint.add(walls[w].Normal().mul(DistToWall));
            } else {
                const DistToWall = DistanceToRayPlaneIntersection(
                    ThisCollisionPoint, VelNormal, walls[w].From(), walls[w].Normal(),
                );
                IntersectionPoint = ThisCollisionPoint.add(VelNormal.mul(DistToWall));
            }

            const OnLineSegment = LineIntersection2D(
                walls[w].From(), walls[w].To(),
                ThisCollisionPoint.sub(walls[w].Normal().mul(20.0)),
                ThisCollisionPoint.add(walls[w].Normal().mul(20.0)),
            );

            const distSq = Vec2DDistanceSq(ThisCollisionPoint, IntersectionPoint);
            if (distSq <= this.vVelocity.LengthSq() && distSq < DistToIntersection && OnLineSegment) {
                DistToIntersection = distSq;
                idxClosest = w;
                CollisionPoint = IntersectionPoint;
            }
        }

        if (idxClosest >= 0 && VelNormal.Dot(walls[idxClosest].Normal()) < 0) {
            this.vVelocity.Reflect(walls[idxClosest].Normal());
        }
    }

    /** Nudge ball back inside if its radius already crosses a wall */
    private ResolveWallPenetration(walls: Wall2D[]): void {
        for (const wall of walls) {
            const sidePoint = this.Pos().sub(wall.Normal().mul(this.BRadius()));
            if (WhereIsPoint(sidePoint, wall.From(), wall.Normal()) !== span_type.plane_backside) {
                continue;
            }

            // Only correct against the finite wall segment (goals stay open)
            const onSeg = LineIntersection2D(
                wall.From(), wall.To(),
                sidePoint.sub(wall.Normal().mul(20.0)),
                sidePoint.add(wall.Normal().mul(20.0)),
            );
            if (!onSeg) continue;

            const DistToWall = DistanceToRayPlaneIntersection(
                sidePoint, wall.Normal(), wall.From(), wall.Normal(),
            );
            if (DistToWall < 0) continue;

            this.vPosition = this.vPosition.add(wall.Normal().mul(DistToWall + 0.5));

            // Kill outward velocity so it doesn't immediately tunnel again
            const vn = this.vVelocity.Dot(wall.Normal());
            if (vn < 0) {
                this.vVelocity = this.vVelocity.sub(wall.Normal().mul(vn));
            }
        }
    }
}

export function AddNoiseToKick(BallPos: Vector2D, BallTarget: Vector2D): Vector2D {
    const displacement = (Pi - Pi * Prm.PlayerKickingAccuracy) * RandomClamped();
    const toTarget = BallTarget.sub(BallPos);
    Vec2DRotateAroundOrigin(toTarget, displacement);
    return toTarget.add(BallPos);
}

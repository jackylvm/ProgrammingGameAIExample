/************************************************************************************
 * FileName: MovingEntity.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:24:53
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vec2DNormalize, Vector2D} from '../math/Vector2D';
import {Clamp} from '../misc/utils';
import {BaseGameEntity} from './BaseGameEntity';

/** Port of Common/Game/MovingEntity.h */
export class MovingEntity extends BaseGameEntity {
    protected vVelocity: Vector2D;
    protected vHeading: Vector2D;
    protected vSide: Vector2D;
    protected dMass: number;
    protected dMaxSpeed: number;
    protected dMaxForce: number;
    protected dMaxTurnRate: number;

    constructor(
        position: Vector2D,
        radius: number,
        velocity: Vector2D,
        max_speed: number,
        heading: Vector2D,
        mass: number,
        scale: Vector2D,
        turn_rate: number,
        max_force: number,
    ) {
        super(BaseGameEntity.GetNextValidID());
        this.vPosition = position;
        this.dBoundingRadius = radius;
        this.vScale = scale;
        this.vVelocity = velocity;
        this.vHeading = heading;
        this.vSide = heading.Perp();
        this.dMass = mass;
        this.dMaxSpeed = max_speed;
        this.dMaxTurnRate = turn_rate;
        this.dMaxForce = max_force;
    }

    Velocity(): Vector2D {
        return this.vVelocity;
    }

    SetVelocity(v: Vector2D): void {
        this.vVelocity = v;
    }

    Mass(): number {
        return this.dMass;
    }

    Side(): Vector2D {
        return this.vSide;
    }

    MaxSpeed(): number {
        return this.dMaxSpeed;
    }

    SetMaxSpeed(s: number): void {
        this.dMaxSpeed = s;
    }

    MaxForce(): number {
        return this.dMaxForce;
    }

    SetMaxForce(f: number): void {
        this.dMaxForce = f;
    }

    Speed(): number {
        return this.vVelocity.Length();
    }

    SpeedSq(): number {
        return this.vVelocity.LengthSq();
    }

    Heading(): Vector2D {
        return this.vHeading;
    }

    SetHeading(new_heading: Vector2D): void {
        this.vHeading = new_heading;
        this.vSide = this.vHeading.Perp();
    }

    MaxTurnRate(): number {
        return this.dMaxTurnRate;
    }

    SetMaxTurnRate(v: number): void {
        this.dMaxTurnRate = v;
    }

    RotateHeadingToFacePosition(target: Vector2D): boolean {
        const toTarget = Vec2DNormalize(target.sub(this.vPosition));
        let dot = Clamp(this.vHeading.Dot(toTarget), -1, 1);
        let angle = Math.acos(dot);
        if (angle < 0.00001) return true;
        if (angle > this.dMaxTurnRate) angle = this.dMaxTurnRate;
        const sign = this.vHeading.Sign(toTarget);
        const cos = Math.cos(angle * sign);
        const sin = Math.sin(angle * sign);
        const hx = this.vHeading.x * cos - this.vHeading.y * sin;
        const hy = this.vHeading.x * sin + this.vHeading.y * cos;
        this.vHeading = new Vector2D(hx, hy);
        this.vHeading.Normalize();
        const vx = this.vVelocity.x * cos - this.vVelocity.y * sin;
        const vy = this.vVelocity.x * sin + this.vVelocity.y * cos;
        this.vVelocity = new Vector2D(vx, vy);
        this.vSide = this.vHeading.Perp();
        return false;
    }
}

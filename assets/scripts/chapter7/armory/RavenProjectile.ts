/************************************************************************************
 * FileName: RavenProjectile.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:17:48
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../../common/math/Vector2D';
import type {IRavenWorld} from '../IRavenWorld';

/** Base projectile for Raven armory demos */
export class RavenProjectile {
    protected pos: Vector2D;
    protected velocity: Vector2D;
    protected damage: number;
    protected shooterID: number;
    protected targetPos: Vector2D;
    protected world: IRavenWorld;
    protected dead = false;

    constructor(
        pos: Vector2D,
        velocity: Vector2D,
        damage: number,
        shooterID: number,
        targetPos: Vector2D,
        world: IRavenWorld,
    ) {
        this.pos = pos.clone();
        this.velocity = velocity.clone();
        this.damage = damage;
        this.shooterID = shooterID;
        this.targetPos = targetPos.clone();
        this.world = world;
    }

    Pos(): Vector2D {
        return this.pos;
    }

    Velocity(): Vector2D {
        return this.velocity;
    }

    Damage(): number {
        return this.damage;
    }

    ShooterID(): number {
        return this.shooterID;
    }

    TargetPos(): Vector2D {
        return this.targetPos;
    }

    isDead(): boolean {
        return this.dead;
    }

    HasImpacted(): boolean {
        return this.dead;
    }

    Update(_dt: number): void {
    }
}

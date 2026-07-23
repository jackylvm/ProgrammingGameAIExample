/************************************************************************************
 * FileName: ProjectileBolt.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:17:39
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Dispatcher, SEND_MSG_IMMEDIATELY,} from '../../common/messaging/MessageDispatcher';
import {Vec2DNormalize, Vector2D} from '../../common/math/Vector2D';
import {RavenMsg} from '../constants';
import type {IRavenWorld} from '../IRavenWorld';
import {RavenP} from '../RavenParams';
import {RavenProjectile} from './RavenProjectile';

/** Blaster bolt — straight flight with wall and bot impact tests */
export class ProjectileBolt extends RavenProjectile {
    constructor(
        pos: Vector2D,
        target: Vector2D,
        shooterID: number,
        world: IRavenWorld,
    ) {
        const heading = Vec2DNormalize(target.sub(pos));
        const velocity = heading.mul(RavenP.Bolt_MaxSpeed);
        super(pos, velocity, RavenP.Bolt_Damage, shooterID, target, world);
    }

    override Update(dt: number): void {
        if (this.dead) return;

        const oldPos = this.pos.clone();
        this.pos = this.pos.add(this.velocity.mul(dt));

        if (this.world.GetMap().isPathObstructed(oldPos, this.pos)) {
            this.dead = true;
            return;
        }

        for (const bot of this.world.GetAllBots()) {
            if (!bot.isAlive() || bot.ID() === this.shooterID) continue;

            const hitRadius = bot.BRadius() + RavenP.Bolt_Scale;
            if (this.pos.DistanceSq(bot.Pos()) <= hitRadius * hitRadius) {
                Dispatcher.DispatchMessage(
                    SEND_MSG_IMMEDIATELY,
                    this.shooterID,
                    bot.ID(),
                    RavenMsg.TakeThatMF,
                    this.damage,
                );
                this.dead = true;
                return;
            }
        }
    }
}

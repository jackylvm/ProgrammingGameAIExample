/************************************************************************************
 * FileName: RavenWeaponSystem.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:22:24
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {CrudeTimer} from '../common/time/CrudeTimer';
import {Vector2D} from '../common/math/Vector2D';
import {RandInRange} from '../common/misc/utils';
import {ProjectileBolt} from './armory/ProjectileBolt';
import {RavenP} from './RavenParams';
import type {RavenBot} from './RavenBot';
import type {RavenTargetingSystem} from './RavenTargetingSystem';

/** Blaster-only weapon system for Raven bots */
export class RavenWeaponSystem {
    private owner: RavenBot;
    private targeting: RavenTargetingSystem;
    private nextShotTime = 0;

    constructor(owner: RavenBot, targeting: RavenTargetingSystem) {
        this.owner = owner;
        this.targeting = targeting;
    }

    TakeAimAndShoot(): void {
        if (!this.targeting.isTargetPresent()) return;

        const target = this.targeting.GetTarget();
        if (!target) return;

        const aimPos = target.Pos().clone();
        this.owner.RotateHeadingToFacePosition(aimPos);

        if (!this.targeting.isTargetShootable()) return;

        const now = CrudeTimer.Instance().GetCurrentTime();
        if (now < this.nextShotTime) return;

        const noise = RavenP.Bot_AimAccuracy;
        aimPos.x += RandInRange(-noise, noise);
        aimPos.y += RandInRange(-noise, noise);
        this.ShootAt(aimPos);
        this.nextShotTime = now + 1.0 / RavenP.Blaster_FiringFreq;
    }

    ShootAt(pos: Vector2D): void {
        const bolt = new ProjectileBolt(
            this.owner.Pos().clone(),
            pos,
            this.owner.ID(),
            this.owner.GetWorld(),
        );
        this.owner.GetWorld().AddBolt(bolt);
    }
}

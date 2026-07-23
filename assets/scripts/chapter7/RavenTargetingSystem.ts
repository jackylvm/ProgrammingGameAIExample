/************************************************************************************
 * FileName: RavenTargetingSystem.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:22:16
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import type {RavenBot} from './RavenBot';
import type {RavenSensoryMemory} from './RavenSensoryMemory';

/** Target selection for Raven bots */
export class RavenTargetingSystem {
    private owner: RavenBot;
    private memory: RavenSensoryMemory;
    private currentTarget: RavenBot | null = null;

    constructor(owner: RavenBot, memory: RavenSensoryMemory) {
        this.owner = owner;
        this.memory = memory;
    }

    Update(): void {
        const opponents = this.memory.GetListOfRecentlySensedOpponents();
        if (opponents.length === 0) {
            this.currentTarget = null;
            return;
        }

        let best: RavenBot | null = null;
        let bestScore = Number.MAX_VALUE;

        for (const opp of opponents) {
            const visible = this.memory.isOpponentWithinFOV(opp);
            const dist = this.owner.Pos().Distance(opp.Pos());
            const score = dist - (visible ? 1000 : 0);
            if (score < bestScore) {
                bestScore = score;
                best = opp;
            }
        }

        this.currentTarget = best;
    }

    GetTarget(): RavenBot | null {
        return this.currentTarget;
    }

    isTargetPresent(): boolean {
        return this.currentTarget !== null && this.currentTarget.isAlive();
    }

    isTargetShootable(): boolean {
        if (!this.isTargetPresent() || !this.currentTarget) return false;
        return this.memory.isOpponentShootable(this.currentTarget);
    }

    GetLastRecordedPosition(): Vector2D {
        if (!this.currentTarget) return new Vector2D();
        return this.memory.GetLastRecordedPositionOfOpponent(this.currentTarget);
    }
}

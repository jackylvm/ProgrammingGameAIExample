/************************************************************************************
 * FileName: RavenSensoryMemory.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:21:29
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {CrudeTimer} from '../common/time/CrudeTimer';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {DegsToRads} from '../common/misc/utils';
import {RavenP} from './RavenParams';
import type {RavenBot} from './RavenBot';

class MemoryRecord {
    botID = -1;
    lastSensedPosition = new Vector2D();
    timeLastSensed = 0;
    timeLastVisible = 0;
    withinFOV = false;
    shootable = false;
}

/** Opponent memory for Raven bots */
export class RavenSensoryMemory {
    private owner: RavenBot;
    private memoryMap = new Map<number, MemoryRecord>();

    constructor(owner: RavenBot) {
        this.owner = owner;
    }

    UpdateVision(): void {
        const now = CrudeTimer.Instance().GetCurrentTime();
        const halfFOV = DegsToRads(RavenP.Bot_FOV / 2);
        const cosFOV = Math.cos(halfFOV);

        for (const bot of this.owner.GetWorld().GetAllBots()) {
            if (bot.ID() === this.owner.ID() || !bot.isAlive()) continue;

            const other = bot as RavenBot;
            let record = this.memoryMap.get(other.ID());
            if (!record) {
                record = new MemoryRecord();
                record.botID = other.ID();
                this.memoryMap.set(other.ID(), record);
            }

            const hasLOS = this.owner.hasLOSto(other);
            const toOpponent = other.Pos().sub(this.owner.Pos());
            const dist = toOpponent.Length();
            const withinFOV = dist > 0
                && this.owner.Facing().Dot(Vec2DNormalize(toOpponent)) >= cosFOV;

            if (hasLOS && withinFOV) {
                record.lastSensedPosition = other.Pos().clone();
                record.timeLastSensed = now;
                record.timeLastVisible = now;
                record.withinFOV = true;
                record.shootable = true;
            } else if (hasLOS) {
                record.lastSensedPosition = other.Pos().clone();
                record.timeLastSensed = now;
                record.withinFOV = false;
                record.shootable = false;
            } else {
                record.withinFOV = false;
                record.shootable = false;
            }
        }

        for (const [id, record] of this.memoryMap) {
            if (now - record.timeLastSensed > RavenP.Bot_MemorySpan) {
                this.memoryMap.delete(id);
            }
        }
    }

    GetListOfRecentlySensedOpponents(): RavenBot[] {
        const result: RavenBot[] = [];
        for (const bot of this.owner.GetWorld().GetAllBots()) {
            if (bot.ID() === this.owner.ID() || !bot.isAlive()) continue;
            if (this.memoryMap.has(bot.ID())) {
                result.push(bot as RavenBot);
            }
        }
        return result;
    }

    isOpponentShootable(bot: RavenBot): boolean {
        const record = this.memoryMap.get(bot.ID());
        return record?.shootable ?? false;
    }

    isOpponentWithinFOV(bot: RavenBot): boolean {
        const record = this.memoryMap.get(bot.ID());
        return record?.withinFOV ?? false;
    }

    GetLastRecordedPositionOfOpponent(bot: RavenBot): Vector2D {
        const record = this.memoryMap.get(bot.ID());
        return record ? record.lastSensedPosition.clone() : bot.Pos().clone();
    }
}

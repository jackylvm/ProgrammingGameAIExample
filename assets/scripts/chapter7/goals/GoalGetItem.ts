/************************************************************************************
 * FileName: GoalGetItem.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:19:06
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {GoalStatus} from '../../common/goals/Goal';
import {GoalComposite} from '../../common/goals/GoalComposite';
import {Telegram} from '../../common/messaging/Telegram';
import {Vector2D} from '../../common/math/Vector2D';
import {RavenGoalType, RavenMsg} from '../constants';
import {RavenP} from '../RavenParams';
import type {RavenBot} from '../RavenBot';
import {GoalFollowPath} from './GoalFollowPath';
import {GoalSeekToPosition} from './GoalSeekToPosition';

/**
 * Move to nearest active health pad.
 * Healing itself is applied only by RavenGame trigger (single source).
 */
export class GoalGetItem extends GoalComposite<RavenBot> {
    private healthPadPos: Vector2D;

    constructor(owner: RavenBot) {
        super(owner, RavenGoalType.get_health);
        this.healthPadPos = this.pickNearestPad(owner);
    }

    Activate(): void {
        this.status = GoalStatus.active;
        this.RemoveAllSubgoals();
        this.healthPadPos = this.pickNearestPad(this.owner);
        this.AddSubgoal(new GoalSeekToPosition(this.owner, this.healthPadPos));
        this.owner.GetPathPlanner().RequestPathToPosition(this.healthPadPos);
    }

    Process(): GoalStatus {
        this.ActivateIfInactive();
        const subStatus = this.ProcessSubgoals();

        // Arrive near pad — world giver applies heal; goal just completes
        if (subStatus === GoalStatus.completed
            || this.owner.isAtPosition(this.healthPadPos, RavenP.DefaultGiverTriggerRange)) {
            this.status = GoalStatus.completed;
        } else if (subStatus === GoalStatus.failed) {
            this.status = GoalStatus.failed;
        }

        return this.status;
    }

    Terminate(): void {
        this.RemoveAllSubgoals();
    }

    override HandleMessage(msg: Telegram): boolean {
        if (msg.Msg === RavenMsg.PathReady) {
            const path = this.owner.GetPathPlanner().GetPath();
            this.RemoveAllSubgoals();
            if (path.length === 0) {
                this.status = GoalStatus.completed;
            } else {
                this.AddSubgoal(new GoalFollowPath(this.owner, path));
            }
            return true;
        }
        if (msg.Msg === RavenMsg.NoPathAvailable) {
            this.RemoveAllSubgoals();
            this.status = GoalStatus.failed;
            return true;
        }
        return this.ForwardMessageToFrontMostSubgoal(msg);
    }

    private pickNearestPad(owner: RavenBot): Vector2D {
        const pads = owner.GetWorld().HealthPadStates();
        let best: Vector2D | null = null;
        let bestDist = Number.MAX_VALUE;

        for (const pad of pads) {
            if (!pad.active) continue;
            const d = owner.Pos().DistanceSq(pad.pos);
            if (d < bestDist) {
                bestDist = d;
                best = pad.pos;
            }
        }

        if (best) return best.clone();

        const fallback = owner.GetWorld().GetMap().HealthPads();
        return fallback.length > 0 ? fallback[0].clone() : new Vector2D();
    }
}

/************************************************************************************
 * FileName: GoalHuntTarget.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:19:15
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {GoalStatus} from '../../common/goals/Goal';
import {GoalComposite} from '../../common/goals/GoalComposite';
import {Telegram} from '../../common/messaging/Telegram';
import {RavenGoalType, RavenMsg} from '../constants';
import type {RavenBot} from '../RavenBot';
import {GoalFollowPath} from './GoalFollowPath';
import {GoalSeekToPosition} from './GoalSeekToPosition';

/** Hunt a target to its last known position */
export class GoalHuntTarget extends GoalComposite<RavenBot> {
    constructor(owner: RavenBot) {
        super(owner, RavenGoalType.hunt_target);
    }

    Activate(): void {
        this.status = GoalStatus.active;
        this.RemoveAllSubgoals();

        if (!this.owner.GetTargetSys().isTargetPresent()) {
            this.status = GoalStatus.completed;
            return;
        }

        const lastPos = this.owner.GetTargetSys().GetLastRecordedPosition();
        this.AddSubgoal(new GoalSeekToPosition(this.owner, lastPos));
        this.owner.GetPathPlanner().RequestPathToPosition(lastPos);
    }

    Process(): GoalStatus {
        this.ActivateIfInactive();

        if (!this.owner.GetTargetSys().isTargetPresent()) {
            this.status = GoalStatus.completed;
            return this.status;
        }

        this.status = this.ProcessSubgoals();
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
}

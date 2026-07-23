/************************************************************************************
 * FileName: GoalExplore.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:18:47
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

/** Explore the map via random nav-graph destinations */
export class GoalExplore extends GoalComposite<RavenBot> {
    constructor(owner: RavenBot) {
        super(owner, RavenGoalType.explore);
    }

    Activate(): void {
        this.status = GoalStatus.active;
        this.RemoveAllSubgoals();
        const dest = this.owner.GetWorld().GetMap().GetRandomNodeLocation();
        // Seek first so sync PathReady can replace it with FollowPath
        this.AddSubgoal(new GoalSeekToPosition(this.owner, dest));
        this.owner.GetPathPlanner().RequestPathToPosition(dest);
    }

    Process(): GoalStatus {
        this.ActivateIfInactive();
        const subStatus = this.ProcessSubgoals();

        if (subStatus === GoalStatus.completed) {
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
            this.onPathReady();
            return true;
        }
        if (msg.Msg === RavenMsg.NoPathAvailable) {
            this.onNoPath();
            return true;
        }
        return this.ForwardMessageToFrontMostSubgoal(msg);
    }

    onPathReady(): void {
        const path = this.owner.GetPathPlanner().GetPath();
        this.RemoveAllSubgoals();
        if (path.length === 0) {
            // Already at destination
            this.status = GoalStatus.completed;
        } else {
            this.AddSubgoal(new GoalFollowPath(this.owner, path));
        }
    }

    onNoPath(): void {
        this.RemoveAllSubgoals();
        this.status = GoalStatus.failed;
    }
}

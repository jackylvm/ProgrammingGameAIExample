/************************************************************************************
 * FileName: GoalAttackTarget.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:18:23
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {GoalStatus} from '../../common/goals/Goal';
import {GoalComposite} from '../../common/goals/GoalComposite';
import {Telegram} from '../../common/messaging/Telegram';
import {RavenGoalType} from '../constants';
import type {RavenBot} from '../RavenBot';
import {GoalHuntTarget} from './GoalHuntTarget';
import {GoalSeekToPosition} from './GoalSeekToPosition';

/** Attack current target — chase if shootable, hunt otherwise */
export class GoalAttackTarget extends GoalComposite<RavenBot> {
    constructor(owner: RavenBot) {
        super(owner, RavenGoalType.attack_target);
    }

    Activate(): void {
        this.status = GoalStatus.active;
        this.RemoveAllSubgoals();

        if (!this.owner.GetTargetSys().isTargetPresent()) {
            this.status = GoalStatus.completed;
            return;
        }

        const target = this.owner.GetTargetSys().GetTarget()!;
        if (this.owner.GetTargetSys().isTargetShootable()) {
            this.AddSubgoal(new GoalSeekToPosition(this.owner, target.Pos()));
        } else {
            this.AddSubgoal(new GoalHuntTarget(this.owner));
        }
    }

    Process(): GoalStatus {
        this.ActivateIfInactive();

        if (!this.owner.GetTargetSys().isTargetPresent()) {
            this.status = GoalStatus.completed;
            return this.status;
        }

        this.ReactivateIfFailed();

        const shootable = this.owner.GetTargetSys().isTargetShootable();
        const hunting = this.subGoals.length > 0
            && this.subGoals[0].GetType() === RavenGoalType.hunt_target;

        // Switch tactics when visibility changes
        if ((shootable && hunting) || (!shootable && !hunting && this.subGoals.length > 0)) {
            this.status = GoalStatus.inactive;
            this.Activate();
            return this.status;
        }

        // Keep chase point on the live target
        if (shootable) {
            const target = this.owner.GetTargetSys().GetTarget();
            if (target) {
                this.owner.GetSteering().SetTarget(target.Pos());
            }
        }

        this.status = this.ProcessSubgoals();

        if ((this.isComplete() || this.hasFailed()) && this.owner.GetTargetSys().isTargetPresent()) {
            this.status = GoalStatus.inactive;
            this.Activate();
        }

        return this.status;
    }

    Terminate(): void {
        this.RemoveAllSubgoals();
    }

    override HandleMessage(msg: Telegram): boolean {
        return this.ForwardMessageToFrontMostSubgoal(msg);
    }
}

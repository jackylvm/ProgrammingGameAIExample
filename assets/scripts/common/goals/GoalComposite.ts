/************************************************************************************
 * FileName: GoalComposite.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:25:31
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Telegram} from '../messaging/Telegram';
import {Goal, GoalStatus} from './Goal';

/** Port of Common/Goals/Goal_Composite.h */
export abstract class GoalComposite<TOwner> extends Goal<TOwner> {
    protected subGoals: Goal<TOwner>[] = [];

    protected ProcessSubgoals(): GoalStatus {
        // Remove completed/failed goals already marked before processing
        while (
            this.subGoals.length > 0
            && (this.subGoals[0].isComplete() || this.subGoals[0].hasFailed())
            ) {
            this.subGoals[0].Terminate();
            this.subGoals.shift();
        }

        if (this.subGoals.length === 0) {
            return GoalStatus.completed;
        }

        const status = this.subGoals[0].Process();

        // Pop completed/failed immediately so parent can advance same frame
        if (status === GoalStatus.completed || status === GoalStatus.failed) {
            this.subGoals[0].Terminate();
            this.subGoals.shift();
            if (this.subGoals.length > 0 && status === GoalStatus.completed) {
                return GoalStatus.active;
            }
            return status;
        }

        return status;
    }

    RemoveAllSubgoals(): void {
        for (const g of this.subGoals) {
            g.Terminate();
        }
        this.subGoals = [];
    }

    ForwardMessageToFrontMostSubgoal(msg: Telegram): boolean {
        if (this.subGoals.length > 0) {
            return this.subGoals[0].HandleMessage(msg);
        }
        return false;
    }

    override AddSubgoal(g: Goal<TOwner>): void {
        this.subGoals.unshift(g);
    }
}

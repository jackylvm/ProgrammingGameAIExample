/************************************************************************************
 * FileName: GetHealthGoalEvaluator.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:18:14
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {RavenP} from '../RavenParams';
import type {RavenBot} from '../RavenBot';
import {GoalEvaluator} from './GoalEvaluator';

/** Get health goal evaluator */
export class GetHealthGoalEvaluator extends GoalEvaluator {
    constructor() {
        super(RavenP.Bot_HealthGoalTweaker);
    }

    CalculateDesirability(bot: RavenBot): number {
        const ratio = bot.Health() / RavenP.Bot_MaxHealth;
        if (ratio >= 0.5) {
            this.desirability = 0.05 * this.tweaker;
        } else {
            this.desirability = (1.0 - ratio) * this.tweaker;
        }
        return this.desirability;
    }

    SetGoal(bot: RavenBot): void {
        bot.GetBrain().AddGoal_GetItem();
    }
}

/************************************************************************************
 * FileName: ExploreGoalEvaluator.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:18:06
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {RavenP} from '../RavenParams';
import type {RavenBot} from '../RavenBot';
import {GoalEvaluator} from './GoalEvaluator';

/** Explore goal evaluator */
export class ExploreGoalEvaluator extends GoalEvaluator {
    constructor() {
        super(RavenP.Bot_ExploreGoalTweaker);
    }

    CalculateDesirability(_bot: RavenBot): number {
        this.desirability = 0.5 * this.tweaker;
        return this.desirability;
    }

    SetGoal(bot: RavenBot): void {
        bot.GetBrain().AddGoal_Explore();
    }
}

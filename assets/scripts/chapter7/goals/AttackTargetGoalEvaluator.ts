/************************************************************************************
 * FileName: AttackTargetGoalEvaluator.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:17:57
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {RavenP} from '../RavenParams';
import type {RavenBot} from '../RavenBot';
import {GoalEvaluator} from './GoalEvaluator';

/** Attack target goal evaluator */
export class AttackTargetGoalEvaluator extends GoalEvaluator {
    constructor() {
        super(RavenP.Bot_AttackGoalTweaker);
    }

    CalculateDesirability(bot: RavenBot): number {
        if (!bot.GetTargetSys().isTargetPresent()) {
            this.desirability = 0;
            return 0;
        }
        this.desirability = 0.9 * this.tweaker * bot.GetAggro();
        return this.desirability;
    }

    SetGoal(bot: RavenBot): void {
        bot.GetBrain().AddGoal_AttackTarget();
    }
}

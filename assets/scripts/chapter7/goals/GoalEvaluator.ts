/************************************************************************************
 * FileName: GoalEvaluator.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:18:34
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import type {RavenBot} from '../RavenBot';

/** Abstract goal evaluator for Raven think goal */
export abstract class GoalEvaluator {
    protected desirability = 0;
    protected tweaker = 1;

    constructor(tweaker = 1) {
        this.tweaker = tweaker;
    }

    abstract CalculateDesirability(bot: RavenBot): number;

    abstract SetGoal(bot: RavenBot): void;

    GetDesirability(): number {
        return this.desirability;
    }
}

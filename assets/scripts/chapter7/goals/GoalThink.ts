/************************************************************************************
 * FileName: GoalThink.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:19:31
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
import {AttackTargetGoalEvaluator} from './AttackTargetGoalEvaluator';
import {ExploreGoalEvaluator} from './ExploreGoalEvaluator';
import {GetHealthGoalEvaluator} from './GetHealthGoalEvaluator';
import {GoalEvaluator} from './GoalEvaluator';
import {GoalAttackTarget} from './GoalAttackTarget';
import {GoalExplore} from './GoalExplore';
import {GoalGetItem} from './GoalGetItem';

const GOAL_NAMES: Record<number, string> = {
    [RavenGoalType.think]: 'Think',
    [RavenGoalType.explore]: 'Explore',
    [RavenGoalType.attack_target]: 'Attack',
    [RavenGoalType.move_to_position]: 'Move',
    [RavenGoalType.seek_to_position]: 'Seek',
    [RavenGoalType.follow_path]: 'Follow Path',
    [RavenGoalType.get_health]: 'Get Health',
    [RavenGoalType.hunt_target]: 'Hunt',
};

/** Top-level think goal — arbitrates between evaluators */
export class GoalThink extends GoalComposite<RavenBot> {
    private evaluators: GoalEvaluator[];

    constructor(owner: RavenBot) {
        super(owner, RavenGoalType.think);
        this.evaluators = [
            new ExploreGoalEvaluator(),
            new AttackTargetGoalEvaluator(),
            new GetHealthGoalEvaluator(),
        ];
    }

    Activate(): void {
        this.status = GoalStatus.active;
        this.RemoveAllSubgoals();
        this.Arbitrate();
    }

    Process(): GoalStatus {
        this.ActivateIfInactive();
        const subStatus = this.ProcessSubgoals();

        if (subStatus === GoalStatus.completed || subStatus === GoalStatus.failed) {
            this.Arbitrate();
        }

        return this.status;
    }

    Terminate(): void {
        this.RemoveAllSubgoals();
    }

    Arbitrate(): void {
        this.evaluators.forEach((e) => e.CalculateDesirability(this.owner));

        let best = this.evaluators[0];
        for (let i = 1; i < this.evaluators.length; ++i) {
            if (this.evaluators[i].GetDesirability() > best.GetDesirability()) {
                best = this.evaluators[i];
            }
        }

        best.SetGoal(this.owner);
    }

    ReconsiderGoals(): void {
        this.Arbitrate();
    }

    AddGoal_Explore(): void {
        if (!this.notPresent(RavenGoalType.explore)) return;
        this.RemoveAllSubgoals();
        this.AddSubgoal(new GoalExplore(this.owner));
    }

    AddGoal_AttackTarget(): void {
        if (!this.notPresent(RavenGoalType.attack_target)) return;
        this.RemoveAllSubgoals();
        this.AddSubgoal(new GoalAttackTarget(this.owner));
    }

    AddGoal_GetItem(): void {
        if (!this.notPresent(RavenGoalType.get_health)) return;
        this.RemoveAllSubgoals();
        this.AddSubgoal(new GoalGetItem(this.owner));
    }

    GetCurrentGoalName(): string {
        if (this.subGoals.length === 0) return GOAL_NAMES[RavenGoalType.think];
        return GOAL_NAMES[this.subGoals[0].GetType()] ?? 'Unknown';
    }

    override HandleMessage(msg: Telegram): boolean {
        return this.ForwardMessageToFrontMostSubgoal(msg);
    }

    private notPresent(goalType: number): boolean {
        if (this.subGoals.length === 0) return true;
        return this.subGoals[0].GetType() !== goalType;
    }
}

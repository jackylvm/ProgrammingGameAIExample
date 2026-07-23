/************************************************************************************
 * FileName: Goal.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:25:22
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Telegram} from '../messaging/Telegram';

/** Port of Common/Goals/Goal.h — goal_status */
export enum GoalStatus {
    active = 0,
    inactive = 1,
    completed = 2,
    failed = 3,
}

/** Port of Common/Goals/Goal.h */
export abstract class Goal<TOwner> {
    protected owner: TOwner;
    protected type: number;
    protected status: GoalStatus;

    constructor(owner: TOwner, type: number) {
        this.owner = owner;
        this.type = type;
        this.status = GoalStatus.inactive;
    }

    protected ActivateIfInactive(): void {
        if (this.isInactive()) {
            this.Activate();
        }
    }

    protected ReactivateIfFailed(): void {
        if (this.hasFailed()) {
            this.status = GoalStatus.inactive;
        }
    }

    abstract Activate(): void;

    abstract Process(): GoalStatus;

    abstract Terminate(): void;

    HandleMessage(_msg: Telegram): boolean {
        return false;
    }

    AddSubgoal(_g: Goal<TOwner>): void {
        throw new Error('Cannot add subgoals to a simple goal');
    }

    isComplete(): boolean {
        return this.status === GoalStatus.completed;
    }

    isActive(): boolean {
        return this.status === GoalStatus.active;
    }

    isInactive(): boolean {
        return this.status === GoalStatus.inactive;
    }

    hasFailed(): boolean {
        return this.status === GoalStatus.failed;
    }

    GetType(): number {
        return this.type;
    }

    GetStatus(): GoalStatus {
        return this.status;
    }
}

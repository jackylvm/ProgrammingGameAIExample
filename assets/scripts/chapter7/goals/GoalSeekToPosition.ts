/************************************************************************************
 * FileName: GoalSeekToPosition.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:19:23
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Goal, GoalStatus} from '../../common/goals/Goal';
import {Vector2D} from '../../common/math/Vector2D';
import {RavenGoalType} from '../constants';
import {RavenP} from '../RavenParams';
import type {RavenBot} from '../RavenBot';

/** Seek/arrive to a world position */
export class GoalSeekToPosition extends Goal<RavenBot> {
    private targetPos: Vector2D;

    constructor(owner: RavenBot, pos: Vector2D) {
        super(owner, RavenGoalType.seek_to_position);
        this.targetPos = pos.clone();
    }

    Activate(): void {
        this.status = GoalStatus.active;
        const steering = this.owner.GetSteering();
        steering.AllOff();
        steering.ArriveOn();
        steering.WallAvoidanceOn();
        steering.SeparationOn();
        steering.SetTarget(this.targetPos);
    }

    Process(): GoalStatus {
        this.ActivateIfInactive();
        if (this.owner.isAtPosition(this.targetPos, RavenP.WaypointSeekDist)) {
            this.status = GoalStatus.completed;
        }
        return this.status;
    }

    Terminate(): void {
        this.owner.GetSteering().ArriveOff();
    }
}

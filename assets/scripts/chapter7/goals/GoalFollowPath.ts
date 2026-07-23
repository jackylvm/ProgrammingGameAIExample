/************************************************************************************
 * FileName: GoalFollowPath.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:18:57
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Goal, GoalStatus} from '../../common/goals/Goal';
import {RavenGoalType} from '../constants';
import {RavenP} from '../RavenParams';
import type {RavenBot} from '../RavenBot';
import {PathEdge} from '../navigation/PathEdge';

/** Follow a world-space path edge by edge */
export class GoalFollowPath extends Goal<RavenBot> {
    private path: PathEdge[];
    private currentEdge = 0;

    constructor(owner: RavenBot, path: PathEdge[]) {
        super(owner, RavenGoalType.follow_path);
        this.path = path.map((e) => new PathEdge(e.Source(), e.Destination(), e.Behavior()));
    }

    Activate(): void {
        this.status = GoalStatus.active;
        this.currentEdge = 0;
        const steering = this.owner.GetSteering();
        steering.AllOff();
        steering.SeekOn();
        steering.WallAvoidanceOn();
        steering.SeparationOn();
        this.setCurrentWaypoint();
    }

    Process(): GoalStatus {
        this.ActivateIfInactive();

        if (this.path.length === 0 || this.currentEdge >= this.path.length) {
            this.status = GoalStatus.completed;
            return this.status;
        }

        const dest = this.path[this.currentEdge].Destination();
        if (this.owner.isAtPosition(dest, RavenP.WaypointSeekDist)) {
            ++this.currentEdge;
            if (this.currentEdge >= this.path.length) {
                this.status = GoalStatus.completed;
            } else {
                this.setCurrentWaypoint();
            }
        }

        return this.status;
    }

    Terminate(): void {
        this.owner.GetSteering().AllOff();
    }

    private setCurrentWaypoint(): void {
        if (this.currentEdge < this.path.length) {
            this.owner.GetSteering().SetTarget(this.path[this.currentEdge].Destination());
        }
    }
}

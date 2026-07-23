/************************************************************************************
 * FileName: Goal.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:12:28
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import {LineIntersection2D} from './geometry';
import type {SoccerBall} from './SoccerBall';

/** Port of Goal.h */
export class Goal {
    private vLeftPost: Vector2D;
    private vRightPost: Vector2D;
    private vFacing: Vector2D;
    private vCenter: Vector2D;
    private iNumGoalsScored = 0;

    constructor(left: Vector2D, right: Vector2D, facing: Vector2D) {
        this.vLeftPost = left;
        this.vRightPost = right;
        this.vCenter = left.add(right).div(2.0);
        this.vFacing = facing;
    }

    Scored(ball: SoccerBall): boolean {
        if (LineIntersection2D(ball.Pos(), ball.OldPos(), this.vLeftPost, this.vRightPost)) {
            ++this.iNumGoalsScored;
            return true;
        }
        return false;
    }

    Center(): Vector2D {
        return this.vCenter.clone();
    }

    Facing(): Vector2D {
        return this.vFacing.clone();
    }

    LeftPost(): Vector2D {
        return this.vLeftPost.clone();
    }

    RightPost(): Vector2D {
        return this.vRightPost.clone();
    }

    NumGoalsScored(): number {
        return this.iNumGoalsScored;
    }

    ResetGoalsScored(): void {
        this.iNumGoalsScored = 0;
    }
}

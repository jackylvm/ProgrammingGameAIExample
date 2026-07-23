/************************************************************************************
 * FileName: Wall2D.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:25:12
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vec2DNormalize, Vector2D} from '../math/Vector2D';

/** Port of Common/2D/Wall2D.h */
export class Wall2D {
    private vA: Vector2D;
    private vB: Vector2D;
    private vN: Vector2D;

    constructor(A: Vector2D, B: Vector2D) {
        this.vA = A;
        this.vB = B;
        this.vN = new Vector2D();
        this.CalculateNormal();
    }

    private CalculateNormal(): void {
        const temp = Vec2DNormalize(this.vB.sub(this.vA));
        this.vN = new Vector2D(-temp.y, temp.x);
    }

    From(): Vector2D {
        return this.vA;
    }

    To(): Vector2D {
        return this.vB;
    }

    Normal(): Vector2D {
        return this.vN;
    }

    Center(): Vector2D {
        return this.vA.add(this.vB).div(2);
    }
}

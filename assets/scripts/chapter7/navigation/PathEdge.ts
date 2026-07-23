/************************************************************************************
 * FileName: PathEdge.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:19:45
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../../common/math/Vector2D';

/** Port of Raven navigation PathEdge — world-space endpoints */
export class PathEdge {
    private source: Vector2D;
    private destination: Vector2D;
    private behavior = 0;

    constructor(src: Vector2D, dest: Vector2D, behavior = 0) {
        this.source = src.clone();
        this.destination = dest.clone();
        this.behavior = behavior;
    }

    Source(): Vector2D {
        return this.source;
    }

    Destination(): Vector2D {
        return this.destination;
    }

    Behavior(): number {
        return this.behavior;
    }

    SetBehavior(b: number): void {
        this.behavior = b;
    }
}

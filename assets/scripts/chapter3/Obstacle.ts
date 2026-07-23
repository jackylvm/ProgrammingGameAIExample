/************************************************************************************
 * FileName: Obstacle.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:47:10
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {BaseGameEntity} from '../common/game/BaseGameEntity';
import {Vector2D} from '../common/math/Vector2D';

/** Port of Buckland Ch3 Obstacle — circular obstacle with position + radius */
export class Obstacle extends BaseGameEntity {
    constructor(x: number, y: number, radius: number) {
        super();
        this.vPosition = new Vector2D(x, y);
        this.dBoundingRadius = radius;
    }
}

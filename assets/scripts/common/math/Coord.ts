/************************************************************************************
 * FileName: Coord.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:26:54
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vec3} from 'cc';
import {Vector2D} from './Vector2D';

/**
 * Book AI uses Y-down (Windows GDI). Cocos 2D UI uses Y-up.
 * Convert between AI world coords and Cocos node local positions.
 */
export function worldToNode(pos: Vector2D, worldH: number): Vec3 {
    return new Vec3(pos.x, worldH - pos.y, 0);
}

export function nodeToWorld(x: number, y: number, worldH: number): Vector2D {
    return new Vector2D(x, worldH - y);
}

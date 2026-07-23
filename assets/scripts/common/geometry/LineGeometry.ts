/************************************************************************************
 * FileName: LineGeometry.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:25:03
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../math/Vector2D';
import {isEqual} from '../misc/utils';

export function Vec2DDistance(v1: Vector2D, v2: Vector2D): number {
    return v1.Distance(v2);
}

/** Port of chapter4/geometry.ts — LineIntersection2D */
export function LineIntersection2D(
    A: Vector2D, B: Vector2D, C: Vector2D, D: Vector2D,
): boolean {
    const rTop = (A.y - C.y) * (D.x - C.x) - (A.x - C.x) * (D.y - C.y);
    const sTop = (A.y - C.y) * (B.x - A.x) - (A.x - C.x) * (B.y - A.y);
    const Bot = (B.x - A.x) * (D.y - C.y) - (B.y - A.y) * (D.x - C.x);
    if (Bot === 0) return false;
    const invBot = 1.0 / Bot;
    const r = rTop * invBot;
    const s = sTop * invBot;
    return r > 0 && r < 1 && s > 0 && s < 1;
}

/** Port of chapter4/geometry.ts — LineIntersection2DWithDist */
export function LineIntersection2DWithDist(
    A: Vector2D, B: Vector2D, C: Vector2D, D: Vector2D,
    dist: { value: number },
): boolean {
    const rTop = (A.y - C.y) * (D.x - C.x) - (A.x - C.x) * (D.y - C.y);
    const sTop = (A.y - C.y) * (B.x - A.x) - (A.x - C.x) * (B.y - A.y);
    const Bot = (B.x - A.x) * (D.y - C.y) - (B.y - A.y) * (D.x - C.x);
    if (Bot === 0) {
        if (isEqual(rTop, 0) && isEqual(sTop, 0)) return true;
        return false;
    }
    const r = rTop / Bot;
    const s = sTop / Bot;
    if (r > 0 && r < 1 && s > 0 && s < 1) {
        dist.value = Vec2DDistance(A, B) * r;
        return true;
    }
    dist.value = 0;
    return false;
}

/************************************************************************************
 * FileName: Vector2D.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:27:03
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of Common/2D/Vector2D.h — Y-down book coordinates */
import {isEqual, MinDouble} from '../misc/utils';

export class Vector2D {
    x = 0;
    y = 0;

    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    Zero(): void {
        this.x = 0;
        this.y = 0;
    }

    isZero(): boolean {
        return this.x * this.x + this.y * this.y < MinDouble;
    }

    Length(): number {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    LengthSq(): number {
        return this.x * this.x + this.y * this.y;
    }

    Normalize(): void {
        const len = this.Length();
        if (len > Number.EPSILON) {
            this.x /= len;
            this.y /= len;
        }
    }

    Dot(v2: Vector2D): number {
        return this.x * v2.x + this.y * v2.y;
    }

    /** +1 clockwise, -1 anticlockwise (Y down) */
    Sign(v2: Vector2D): number {
        if (this.y * v2.x > this.x * v2.y) return -1;
        return 1;
    }

    Perp(): Vector2D {
        return new Vector2D(-this.y, this.x);
    }

    Distance(v2: Vector2D): number {
        const dx = v2.x - this.x;
        const dy = v2.y - this.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    DistanceSq(v2: Vector2D): number {
        const dx = v2.x - this.x;
        const dy = v2.y - this.y;
        return dx * dx + dy * dy;
    }

    Truncate(max: number): void {
        if (this.Length() > max) {
            this.Normalize();
            this.x *= max;
            this.y *= max;
        }
    }

    /** Buckland: *this += 2.0 * Dot(norm) * norm.GetReverse()  →  v -= 2(v·n)n */
    Reflect(norm: Vector2D): void {
        const scaled = Vec2DMultiply(norm.GetReverse(), 2.0 * this.Dot(norm));
        this.x += scaled.x;
        this.y += scaled.y;
    }

    GetReverse(): Vector2D {
        return new Vector2D(-this.x, -this.y);
    }

    clone(): Vector2D {
        return new Vector2D(this.x, this.y);
    }

    add(rhs: Vector2D): Vector2D {
        return new Vector2D(this.x + rhs.x, this.y + rhs.y);
    }

    sub(rhs: Vector2D): Vector2D {
        return new Vector2D(this.x - rhs.x, this.y - rhs.y);
    }

    mul(rhs: number): Vector2D {
        return new Vector2D(this.x * rhs, this.y * rhs);
    }

    div(rhs: number): Vector2D {
        return new Vector2D(this.x / rhs, this.y / rhs);
    }

    equals(rhs: Vector2D): boolean {
        return isEqual(this.x, rhs.x) && isEqual(this.y, rhs.y);
    }
}

export function Vec2DNormalize(v: Vector2D): Vector2D {
    const vec = v.clone();
    vec.Normalize();
    return vec;
}

export function Vec2DMultiply(v: Vector2D, s: number): Vector2D {
    return new Vector2D(v.x * s, v.y * s);
}

export function WrapAround(pos: Vector2D, MaxX: number, MaxY: number): void {
    if (pos.x > MaxX) pos.x = 0;
    if (pos.x < 0) pos.x = MaxX;
    if (pos.y < 0) pos.y = MaxY;
    if (pos.y > MaxY) pos.y = 0;
}

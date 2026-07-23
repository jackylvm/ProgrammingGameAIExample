/************************************************************************************
 * FileName: utils.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:27:47
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of Common/misc/utils.h — Buckland Game AI */

export const MaxDouble = Number.MAX_VALUE;
export const MinDouble = Number.MIN_VALUE;
export const Pi = Math.PI;
export const TwoPi = Math.PI * 2;
export const HalfPi = Math.PI / 2;

export function DegsToRads(degs: number): number {
    return TwoPi * (degs / 360.0);
}

export function IsZero(val: number): boolean {
    return -MinDouble < val && val < MinDouble;
}

export function InRange(start: number, end: number, val: number): boolean {
    if (start < end) {
        return val > start && val < end;
    }
    return val < start && val > end;
}

export function Maximum<T>(v1: T, v2: T): T {
    return v1 > v2 ? v1 : v2;
}

export function RandInt(x: number, y: number): number {
    return Math.floor(Math.random() * (y - x + 1)) + x;
}

export function RandFloat(): number {
    return Math.random();
}

export function RandInRange(x: number, y: number): number {
    return x + RandFloat() * (y - x);
}

export function RandBool(): boolean {
    return RandFloat() > 0.5;
}

export function RandomClamped(): number {
    return RandFloat() - RandFloat();
}

export function Clamp(arg: number, minVal: number, maxVal: number): number {
    if (arg < minVal) return minVal;
    if (arg > maxVal) return maxVal;
    return arg;
}

export function isEqual(a: number, b: number): boolean {
    return Math.abs(a - b) < 1e-12;
}

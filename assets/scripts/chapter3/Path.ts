/************************************************************************************
 * FileName: Path.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:47:20
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import {RandInRange, TwoPi} from '../common/misc/utils';

/** Port of Buckland Ch3 Path — waypoint list for follow-path behavior */
export class Path {
    private wayPoints: Vector2D[] = [];
    private curIndex = 0;
    private looped = false;

    constructor(numWaypoints?: number, minX?: number, minY?: number, maxX?: number, maxY?: number, looped = false) {
        this.looped = looped;
        if (numWaypoints !== undefined && minX !== undefined && minY !== undefined &&
            maxX !== undefined && maxY !== undefined) {
            this.CreateRandomPath(numWaypoints, minX, minY, maxX, maxY);
        }
    }

    CurrentWaypoint(): Vector2D {
        if (this.wayPoints.length === 0) return new Vector2D();
        return this.wayPoints[this.curIndex];
    }

    Finished(): boolean {
        return this.curIndex >= this.wayPoints.length;
    }

    SetNextWaypoint(): void {
        if (this.wayPoints.length === 0) return;
        this.curIndex++;
        if (this.curIndex >= this.wayPoints.length) {
            if (this.looped) {
                this.curIndex = 0;
            }
        }
    }

    LoopOn(): void {
        this.looped = true;
    }

    LoopOff(): void {
        this.looped = false;
    }

    CreateRandomPath(numWaypoints: number, minX: number, minY: number, maxX: number, maxY: number): Vector2D[] {
        this.wayPoints = [];
        const midX = (maxX + minX) / 2;
        const midY = (maxY + minY) / 2;
        const smaller = Math.min(midX - minX, midY - minY);
        const spacing = TwoPi / numWaypoints;

        for (let i = 0; i < numWaypoints; i++) {
            const radialDist = RandInRange(smaller * 0.2, smaller);
            const temp = new Vector2D(
                radialDist * Math.cos(i * spacing),
                radialDist * Math.sin(i * spacing),
            );
            temp.x += midX;
            temp.y += midY;
            this.wayPoints.push(temp);
        }

        this.curIndex = 0;
        return this.wayPoints;
    }

    Set(newPath: Vector2D[]): void {
        this.wayPoints = newPath.map((p) => p.clone());
        this.curIndex = 0;
    }

    GetPath(): Vector2D[] {
        return this.wayPoints;
    }

    Clear(): void {
        this.wayPoints = [];
        this.curIndex = 0;
    }
}

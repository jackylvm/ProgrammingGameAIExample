/************************************************************************************
 * FileName: DebugDraw.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:22:36
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Color, Graphics} from 'cc';
import {Vector2D} from '../math/Vector2D';
import {worldToNode} from '../math/Coord';

/** GDI replacement using Cocos Graphics (AI world Y-down → node Y-up) */
export class DebugDraw {
    private g: Graphics;
    private worldH: number;
    private color = new Color(255, 255, 255, 255);

    constructor(graphics: Graphics, worldHeight: number) {
        this.g = graphics;
        this.worldH = worldHeight;
    }

    setWorldHeight(h: number): void {
        this.worldH = h;
    }

    clear(): void {
        this.g.clear();
    }

    setColor(r: number, g: number, b: number, a = 255): void {
        this.color.set(r, g, b, a);
        this.g.strokeColor = this.color;
        this.g.fillColor = this.color;
    }

    private toLocal(p: Vector2D): { x: number; y: number } {
        const v = worldToNode(p, this.worldH);
        return {x: v.x, y: v.y};
    }

    line(a: Vector2D, b: Vector2D, width = 1): void {
        const p0 = this.toLocal(a);
        const p1 = this.toLocal(b);
        this.g.lineWidth = width;
        this.g.moveTo(p0.x, p0.y);
        this.g.lineTo(p1.x, p1.y);
        this.g.stroke();
    }

    circle(center: Vector2D, radius: number, filled = false): void {
        const p = this.toLocal(center);
        this.g.circle(p.x, p.y, radius);
        if (filled) this.g.fill();
        else this.g.stroke();
    }

    closedShape(points: Vector2D[], filled = false): void {
        if (points.length < 2) return;
        const p0 = this.toLocal(points[0]);
        this.g.moveTo(p0.x, p0.y);
        for (let i = 1; i < points.length; i++) {
            const p = this.toLocal(points[i]);
            this.g.lineTo(p.x, p.y);
        }
        this.g.close();
        if (filled) this.g.fill();
        else this.g.stroke();
    }

    cross(center: Vector2D, size = 8): void {
        this.line(
            new Vector2D(center.x - size, center.y),
            new Vector2D(center.x + size, center.y),
        );
        this.line(
            new Vector2D(center.x, center.y - size),
            new Vector2D(center.x, center.y + size),
        );
    }

    /** Axis-aligned filled rect in world coords (Y-down) */
    rect(x: number, y: number, w: number, h: number, filled = true): void {
        const tl = this.toLocal(new Vector2D(x, y));
        const br = this.toLocal(new Vector2D(x + w, y + h));
        const left = Math.min(tl.x, br.x);
        const bottom = Math.min(tl.y, br.y);
        const width = Math.abs(br.x - tl.x);
        const height = Math.abs(br.y - tl.y);
        this.g.rect(left, bottom, width, height);
        if (filled) this.g.fill();
        else this.g.stroke();
    }
}

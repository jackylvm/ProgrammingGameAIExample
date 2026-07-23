/************************************************************************************
 * FileName: Region.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:14:02
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import {RandInRange} from '../common/misc/utils';

/** Port of Common/Game/Region.h */
export enum RegionModifier {
    halfsize = 0,
    normal = 1,
}

export class Region {
    private dTop: number;
    private dLeft: number;
    private dRight: number;
    private dBottom: number;
    private dWidth: number;
    private dHeight: number;
    private vCenter: Vector2D;
    private iID: number;

    constructor(left = 0, top = 0, right = 0, bottom = 0, id = -1) {
        this.dTop = top;
        this.dLeft = left;
        this.dRight = right;
        this.dBottom = bottom;
        this.iID = id;
        this.vCenter = new Vector2D((left + right) * 0.5, (top + bottom) * 0.5);
        this.dWidth = Math.abs(right - left);
        this.dHeight = Math.abs(bottom - top);
    }

    Inside(pos: Vector2D, r: RegionModifier = RegionModifier.normal): boolean {
        if (r === RegionModifier.normal) {
            return pos.x > this.dLeft && pos.x < this.dRight
                && pos.y > this.dTop && pos.y < this.dBottom;
        }
        const marginX = this.dWidth * 0.25;
        const marginY = this.dHeight * 0.25;
        return pos.x > this.dLeft + marginX && pos.x < this.dRight - marginX
            && pos.y > this.dTop + marginY && pos.y < this.dBottom - marginY;
    }

    GetRandomPosition(): Vector2D {
        return new Vector2D(
            RandInRange(this.dLeft, this.dRight),
            RandInRange(this.dTop, this.dBottom),
        );
    }

    Top(): number {
        return this.dTop;
    }

    Bottom(): number {
        return this.dBottom;
    }

    Left(): number {
        return this.dLeft;
    }

    Right(): number {
        return this.dRight;
    }

    Width(): number {
        return Math.abs(this.dRight - this.dLeft);
    }

    Height(): number {
        return Math.abs(this.dTop - this.dBottom);
    }

    Length(): number {
        return Math.max(this.Width(), this.Height());
    }

    Breadth(): number {
        return Math.min(this.Width(), this.Height());
    }

    Center(): Vector2D {
        return this.vCenter.clone();
    }

    ID(): number {
        return this.iID;
    }
}

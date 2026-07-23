/************************************************************************************
 * FileName: NavGraphNode.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:26:26
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../math/Vector2D';
import {invalid_node_index} from './NodeTypeEnumerations';

/** Port of Common/Graph/GraphNodeTypes.h — NavGraphNode */
export class NavGraphNode {
    private mIndex: number;
    private mPos: Vector2D;

    constructor(index = invalid_node_index, pos = new Vector2D()) {
        this.mIndex = index;
        this.mPos = pos;
    }

    Index(): number {
        return this.mIndex;
    }

    SetIndex(index: number): void {
        this.mIndex = index;
    }

    Pos(): Vector2D {
        return this.mPos;
    }

    SetPos(pos: Vector2D): void {
        this.mPos = pos;
    }
}

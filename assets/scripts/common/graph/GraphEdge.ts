/************************************************************************************
 * FileName: GraphEdge.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:25:59
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {invalid_node_index} from './NodeTypeEnumerations';

/** Port of Common/Graph/GraphEdgeTypes.h — GraphEdge */
export class GraphEdge {
    private mFrom: number;
    private mTo: number;
    private mCost: number;

    constructor(from = invalid_node_index, to = invalid_node_index, cost = 1.0) {
        this.mFrom = from;
        this.mTo = to;
        this.mCost = cost;
    }

    From(): number {
        return this.mFrom;
    }

    To(): number {
        return this.mTo;
    }

    Cost(): number {
        return this.mCost;
    }

    SetFrom(index: number): void {
        this.mFrom = index;
    }

    SetTo(index: number): void {
        this.mTo = index;
    }

    SetCost(cost: number): void {
        this.mCost = cost;
    }
}

/************************************************************************************
 * FileName: AStarHeuristicPolicies.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:25:42
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {SparseGraph} from './SparseGraph';

/** Port of Common/Graph/AStarHeuristicPolicies.h — Heuristic_Euclid */
export class HeuristicEuclid {
    static Calculate(graph: SparseGraph, nd1: number, nd2: number): number {
        return graph.GetNode(nd1).Pos().Distance(graph.GetNode(nd2).Pos());
    }
}

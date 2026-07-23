/************************************************************************************
 * FileName: constants.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:16:11
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of Buckland_Chapter5-Pathfinder/constants.h */
export const ClientWidth = 500;
export const ClientHeight = 500;
export const NumCellsX = 19;
export const NumCellsY = 19;

export enum BrushType {
    normal = 0,
    obstacle = 1,
    water = 2,
    mud = 3,
    source = 4,
    target = 5,
}

export enum AlgorithmType {
    non = 0,
    search_astar = 1,
    search_bfs = 2,
    search_dfs = 3,
    search_dijkstra = 4,
}

/************************************************************************************
 * FileName: constants.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:16:51
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
export const TirednessThreshold = 2;

export enum ScriptLoc {
    shack = 'shack',
    goldmine = 'goldmine',
}

export const ScriptLocNames: Record<string, string> = {
    shack: 'Home',
    goldmine: 'Gold Mine',
};

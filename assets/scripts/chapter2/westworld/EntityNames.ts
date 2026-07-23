/************************************************************************************
 * FileName: EntityNames.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:44:06
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
export enum EntityId {
    ent_Miner_Bob = 0,
    ent_Elsa = 1,
}

export function GetNameOfEntity(n: number): string {
    switch (n) {
        case EntityId.ent_Miner_Bob:
            return 'Miner Bob';
        case EntityId.ent_Elsa:
            return 'Elsa';
        default:
            return 'UNKNOWN!';
    }
}

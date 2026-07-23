/************************************************************************************
 * FileName: Locations.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:44:40
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
export enum location_type {
    shack = 0,
    goldmine = 1,
    bank = 2,
    saloon = 3,
}

export const LocationNames: Record<location_type, string> = {
    [location_type.shack]: 'Home',
    [location_type.goldmine]: 'Gold Mine',
    [location_type.bank]: 'Bank',
    [location_type.saloon]: 'Saloon',
};

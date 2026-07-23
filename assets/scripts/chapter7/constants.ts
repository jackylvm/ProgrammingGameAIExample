/************************************************************************************
 * FileName: constants.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:20:03
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
export const WORLD_W = 640;
export const WORLD_H = 480;

export enum RavenGoalType {
    think = 0,
    explore = 1,
    attack_target = 2,
    move_to_position = 3,
    seek_to_position = 4,
    follow_path = 5,
    get_health = 6,
    hunt_target = 7,
}

export enum RavenMsg {
    Blank = 0,
    PathReady = 1,
    NoPathAvailable = 2,
    TakeThatMF = 3,
    YouGotMeYouSOB = 4,
    GunshotSound = 5,
}

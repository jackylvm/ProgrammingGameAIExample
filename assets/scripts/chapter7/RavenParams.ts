/************************************************************************************
 * FileName: RavenParams.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:21:22
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of Raven Params.lua subset — mutable singleton RavenP */
export const RavenP = {
    NumBots: 3,
    Bot_MaxHealth: 100,
    Bot_MaxSpeed: 80,
    Bot_Mass: 1,
    Bot_MaxForce: 200,
    Bot_MaxHeadTurnRate: 3,
    Bot_Scale: 8,
    Bot_FOV: 180,
    Bot_MemorySpan: 5,
    Bot_ReactionTime: 0.2,
    Bot_AimPersistance: 1,
    Bot_AimAccuracy: 0.05,

    Bot_GoalAppraisalUpdateFreq: 4,
    Bot_TargetUpdateFreq: 4,
    Bot_WeaponSelectionFreq: 0.5,

    Bot_HealthGoalTweaker: 1,
    Bot_ExploreGoalTweaker: 0.3,
    Bot_AttackGoalTweaker: 1,
    Bot_AggroGoalTweaker: 2,

    HitFlashTime: 0.2,
    FrameRate: 60,

    WaypointSeekDist: 12,

    Blaster_FiringFreq: 3,
    Bolt_MaxSpeed: 250,
    Bolt_Damage: 10,
    Bolt_Scale: 3,

    Health_RespawnDelay: 10,
    DefaultGiverTriggerRange: 15,

    ViewDistance: 40,

    SeparationWeight: 10,
    SeekWeight: 1,
    ArriveWeight: 1,
    WanderWeight: 1,
    WallAvoidanceWeight: 10,
    WallDetectionFeelerLength: 25,
};

export function applyRavenParamsJson(json: any): void {
    for (const key of Object.keys(RavenP)) {
        if (key in json && typeof json[key] === 'number') {
            (RavenP as Record<string, number>)[key] = json[key];
        }
    }
}

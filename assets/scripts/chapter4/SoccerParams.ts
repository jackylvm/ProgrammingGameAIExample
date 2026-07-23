/************************************************************************************
 * FileName: SoccerParams.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:14:46
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of ParamLoader.h / Params.ini */
export interface SoccerParamsData {
    GoalWidth: number;
    NumSupportSpotsX: number;
    NumSupportSpotsY: number;
    Spot_PassSafeScore: number;
    Spot_CanScoreFromPositionScore: number;
    Spot_DistFromControllingPlayerScore: number;
    Spot_ClosenessToSupportingPlayerScore: number;
    Spot_AheadOfAttackerScore: number;
    SupportSpotUpdateFreq: number;
    ChancePlayerAttemptsPotShot: number;
    ChanceOfUsingArriveTypeReceiveBehavior: number;
    BallSize: number;
    BallMass: number;
    Friction: number;
    KeeperInBallRange: number;
    KeeperInBallRangeSq: number;
    PlayerInTargetRange: number;
    PlayerInTargetRangeSq: number;
    PlayerKickingDistance: number;
    PlayerKickingDistanceSq: number;
    PlayerKickFrequency: number;
    PlayerMass: number;
    PlayerMaxForce: number;
    PlayerMaxSpeedWithBall: number;
    PlayerMaxSpeedWithoutBall: number;
    PlayerMaxTurnRate: number;
    PlayerScale: number;
    PlayerComfortZone: number;
    PlayerComfortZoneSq: number;
    PlayerKickingAccuracy: number;
    NumAttemptsToFindValidStrike: number;
    MaxDribbleForce: number;
    MaxShootingForce: number;
    MaxPassingForce: number;
    WithinRangeOfHome: number;
    WithinRangeOfSupportSpot: number;
    WithinRangeOfSupportSpotSq: number;
    MinPassDist: number;
    GoalkeeperMinPassDist: number;
    GoalKeeperTendingDistance: number;
    GoalKeeperInterceptRange: number;
    GoalKeeperInterceptRangeSq: number;
    BallWithinReceivingRange: number;
    BallWithinReceivingRangeSq: number;
    bStates: boolean;
    bIDs: boolean;
    bSupportSpots: boolean;
    bRegions: boolean;
    bShowControllingTeam: boolean;
    bViewTargets: boolean;
    bHighlightIfThreatened: boolean;
    FrameRate: number;
    SeparationCoefficient: number;
    ViewDistance: number;
    bNonPenetrationConstraint: boolean;
}

export const DEFAULT_SOCCER_PARAMS: SoccerParamsData = {
    GoalWidth: 100,
    NumSupportSpotsX: 13,
    NumSupportSpotsY: 6,
    Spot_PassSafeScore: 2.0,
    Spot_CanScoreFromPositionScore: 1.0,
    Spot_DistFromControllingPlayerScore: 2.0,
    Spot_ClosenessToSupportingPlayerScore: 0.0,
    Spot_AheadOfAttackerScore: 0.0,
    SupportSpotUpdateFreq: 1,
    ChancePlayerAttemptsPotShot: 0.005,
    ChanceOfUsingArriveTypeReceiveBehavior: 0.5,
    BallSize: 5.0,
    BallMass: 1.0,
    Friction: -0.015,
    KeeperInBallRange: 10.0,
    KeeperInBallRangeSq: 0,
    PlayerInTargetRange: 10.0,
    PlayerInTargetRangeSq: 0,
    PlayerKickingDistance: 6.0,
    PlayerKickingDistanceSq: 0,
    PlayerKickFrequency: 8,
    PlayerMass: 3.0,
    PlayerMaxForce: 1.0,
    PlayerMaxSpeedWithBall: 1.2,
    PlayerMaxSpeedWithoutBall: 1.6,
    PlayerMaxTurnRate: 0.4,
    PlayerScale: 1.0,
    PlayerComfortZone: 60.0,
    PlayerComfortZoneSq: 0,
    PlayerKickingAccuracy: 0.99,
    NumAttemptsToFindValidStrike: 5,
    MaxDribbleForce: 1.5,
    MaxShootingForce: 6.0,
    MaxPassingForce: 3.0,
    WithinRangeOfHome: 15.0,
    WithinRangeOfSupportSpot: 15.0,
    WithinRangeOfSupportSpotSq: 0,
    MinPassDist: 120.0,
    GoalkeeperMinPassDist: 50.0,
    GoalKeeperTendingDistance: 20.0,
    GoalKeeperInterceptRange: 100.0,
    GoalKeeperInterceptRangeSq: 0,
    BallWithinReceivingRange: 10.0,
    BallWithinReceivingRangeSq: 0,
    bStates: true,
    bIDs: true,
    bSupportSpots: true,
    bRegions: false,
    bShowControllingTeam: true,
    bViewTargets: false,
    bHighlightIfThreatened: false,
    FrameRate: 60,
    SeparationCoefficient: 10.0,
    ViewDistance: 30.0,
    bNonPenetrationConstraint: false,
};

function computeDerived(p: SoccerParamsData): void {
    p.BallWithinReceivingRangeSq = p.BallWithinReceivingRange * p.BallWithinReceivingRange;
    p.KeeperInBallRangeSq = p.KeeperInBallRange * p.KeeperInBallRange;
    p.PlayerInTargetRangeSq = p.PlayerInTargetRange * p.PlayerInTargetRange;
    p.PlayerKickingDistance += p.BallSize;
    p.PlayerKickingDistanceSq = p.PlayerKickingDistance * p.PlayerKickingDistance;
    p.PlayerComfortZoneSq = p.PlayerComfortZone * p.PlayerComfortZone;
    p.GoalKeeperInterceptRangeSq = p.GoalKeeperInterceptRange * p.GoalKeeperInterceptRange;
    p.WithinRangeOfSupportSpotSq = p.WithinRangeOfSupportSpot * p.WithinRangeOfSupportSpot;
}

computeDerived(DEFAULT_SOCCER_PARAMS);

function num(obj: Record<string, unknown>, key: string, fallback: number): number {
    const v = obj[key];
    return typeof v === 'number' ? v : fallback;
}

function bool(obj: Record<string, unknown>, key: string, fallback: boolean): boolean {
    const v = obj[key];
    return typeof v === 'boolean' ? v : fallback;
}

export function loadFromJson(obj: Record<string, unknown>): SoccerParamsData {
    const d: SoccerParamsData = {...DEFAULT_SOCCER_PARAMS};
    d.GoalWidth = num(obj, 'GoalWidth', d.GoalWidth);
    d.NumSupportSpotsX = num(obj, 'NumSupportSpotsX', d.NumSupportSpotsX);
    d.NumSupportSpotsY = num(obj, 'NumSupportSpotsY', d.NumSupportSpotsY);
    d.Spot_PassSafeScore = num(obj, 'Spot_PassSafeScore', d.Spot_PassSafeScore);
    d.Spot_CanScoreFromPositionScore = num(obj, 'Spot_CanScoreFromPositionScore', d.Spot_CanScoreFromPositionScore);
    d.Spot_DistFromControllingPlayerScore = num(obj, 'Spot_DistFromControllingPlayerScore', d.Spot_DistFromControllingPlayerScore);
    d.Spot_ClosenessToSupportingPlayerScore = num(obj, 'Spot_ClosenessToSupportingPlayerScore', d.Spot_ClosenessToSupportingPlayerScore);
    d.Spot_AheadOfAttackerScore = num(obj, 'Spot_AheadOfAttackerScore', d.Spot_AheadOfAttackerScore);
    d.SupportSpotUpdateFreq = num(obj, 'SupportSpotUpdateFreq', d.SupportSpotUpdateFreq);
    d.ChancePlayerAttemptsPotShot = num(obj, 'ChancePlayerAttemptsPotShot', d.ChancePlayerAttemptsPotShot);
    d.ChanceOfUsingArriveTypeReceiveBehavior = num(obj, 'ChanceOfUsingArriveTypeReceiveBehavior', d.ChanceOfUsingArriveTypeReceiveBehavior);
    d.BallSize = num(obj, 'BallSize', d.BallSize);
    d.BallMass = num(obj, 'BallMass', d.BallMass);
    d.Friction = num(obj, 'Friction', d.Friction);
    d.KeeperInBallRange = num(obj, 'KeeperInBallRange', d.KeeperInBallRange);
    d.PlayerInTargetRange = num(obj, 'PlayerInTargetRange', d.PlayerInTargetRange);
    d.PlayerKickingDistance = num(obj, 'PlayerKickingDistance', d.PlayerKickingDistance);
    d.PlayerKickFrequency = num(obj, 'PlayerKickFrequency', d.PlayerKickFrequency);
    d.PlayerMass = num(obj, 'PlayerMass', d.PlayerMass);
    d.PlayerMaxForce = num(obj, 'PlayerMaxForce', d.PlayerMaxForce);
    d.PlayerMaxSpeedWithBall = num(obj, 'PlayerMaxSpeedWithBall', d.PlayerMaxSpeedWithBall);
    d.PlayerMaxSpeedWithoutBall = num(obj, 'PlayerMaxSpeedWithoutBall', d.PlayerMaxSpeedWithoutBall);
    d.PlayerMaxTurnRate = num(obj, 'PlayerMaxTurnRate', d.PlayerMaxTurnRate);
    d.PlayerScale = num(obj, 'PlayerScale', d.PlayerScale);
    d.PlayerComfortZone = num(obj, 'PlayerComfortZone', d.PlayerComfortZone);
    d.PlayerKickingAccuracy = num(obj, 'PlayerKickingAccuracy', d.PlayerKickingAccuracy);
    d.NumAttemptsToFindValidStrike = num(obj, 'NumAttemptsToFindValidStrike', d.NumAttemptsToFindValidStrike);
    d.MaxDribbleForce = num(obj, 'MaxDribbleForce', d.MaxDribbleForce);
    d.MaxShootingForce = num(obj, 'MaxShootingForce', d.MaxShootingForce);
    d.MaxPassingForce = num(obj, 'MaxPassingForce', d.MaxPassingForce);
    d.WithinRangeOfHome = num(obj, 'WithinRangeOfHome', d.WithinRangeOfHome);
    d.WithinRangeOfSupportSpot = num(obj, 'WithinRangeOfSupportSpot', d.WithinRangeOfSupportSpot);
    d.MinPassDist = num(obj, 'MinPassDist', d.MinPassDist);
    d.GoalkeeperMinPassDist = num(obj, 'GoalkeeperMinPassDist', d.GoalkeeperMinPassDist);
    d.GoalKeeperTendingDistance = num(obj, 'GoalKeeperTendingDistance', d.GoalKeeperTendingDistance);
    d.GoalKeeperInterceptRange = num(obj, 'GoalKeeperInterceptRange', d.GoalKeeperInterceptRange);
    d.BallWithinReceivingRange = num(obj, 'BallWithinReceivingRange', d.BallWithinReceivingRange);
    d.bStates = bool(obj, 'bStates', d.bStates);
    d.bIDs = bool(obj, 'bIDs', d.bIDs);
    d.bSupportSpots = bool(obj, 'bSupportSpots', d.bSupportSpots);
    d.bRegions = bool(obj, 'bRegions', d.bRegions);
    d.bShowControllingTeam = bool(obj, 'bShowControllingTeam', d.bShowControllingTeam);
    d.bViewTargets = bool(obj, 'bViewTargets', d.bViewTargets);
    d.bHighlightIfThreatened = bool(obj, 'bHighlightIfThreatened', d.bHighlightIfThreatened);
    d.FrameRate = num(obj, 'FrameRate', d.FrameRate);
    d.SeparationCoefficient = num(obj, 'SeparationCoefficient', d.SeparationCoefficient);
    d.ViewDistance = num(obj, 'ViewDistance', d.ViewDistance);
    d.bNonPenetrationConstraint = bool(obj, 'bNonPenetrationConstraint', d.bNonPenetrationConstraint);
    computeDerived(d);
    return d;
}

/** Mutable singleton — demos may replace via Object.assign(Prm, loadFromJson(...)) */
export const Prm: SoccerParamsData = {...DEFAULT_SOCCER_PARAMS};

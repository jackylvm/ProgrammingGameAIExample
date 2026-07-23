/************************************************************************************
 * FileName: SteeringParams.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:10:31
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Pi} from '../common/misc/utils';

/** Params matching Buckland params.ini (NumAgents reduced for demo) */
export interface SteeringParamsData {
    numAgents: number;
    numObstacles: number;
    minObstacleRadius: number;
    maxObstacleRadius: number;
    numCellsX: number;
    numCellsY: number;
    numSamplesForSmoothing: number;
    steeringForceTweaker: number;
    maxSteeringForce: number;
    maxSpeed: number;
    vehicleMass: number;
    vehicleScale: number;
    maxTurnRatePerSecond: number;
    separationWeight: number;
    alignmentWeight: number;
    cohesionWeight: number;
    obstacleAvoidanceWeight: number;
    wallAvoidanceWeight: number;
    wanderWeight: number;
    seekWeight: number;
    fleeWeight: number;
    arriveWeight: number;
    pursuitWeight: number;
    evadeWeight: number;
    followPathWeight: number;
    viewDistance: number;
    minDetectionBoxLength: number;
    wallDetectionFeelerLength: number;
    prWallAvoidance: number;
    prObstacleAvoidance: number;
    prSeparation: number;
    prAlignment: number;
    prCohesion: number;
    prWander: number;
    prSeek: number;
    prFlee: number;
    prEvade: number;
    prArrive: number;
}

const TWEAKER = 200.0;

export const DEFAULT_STEERING_PARAMS: SteeringParamsData = {
    numAgents: 40,
    numObstacles: 7,
    minObstacleRadius: 10,
    maxObstacleRadius: 30,
    numCellsX: 7,
    numCellsY: 7,
    numSamplesForSmoothing: 10,
    steeringForceTweaker: TWEAKER,
    maxSteeringForce: 2.0 * TWEAKER,
    maxSpeed: 150,
    vehicleMass: 1.0,
    vehicleScale: 3.0,
    maxTurnRatePerSecond: Pi,
    separationWeight: 1.0 * TWEAKER,
    alignmentWeight: 1.0 * TWEAKER,
    cohesionWeight: 2.0 * TWEAKER,
    obstacleAvoidanceWeight: 10.0 * TWEAKER,
    wallAvoidanceWeight: 10.0 * TWEAKER,
    wanderWeight: 1.0 * TWEAKER,
    seekWeight: 1.0 * TWEAKER,
    fleeWeight: 1.0 * TWEAKER,
    arriveWeight: 1.0 * TWEAKER,
    pursuitWeight: 1.0 * TWEAKER,
    evadeWeight: 0.01 * TWEAKER,
    followPathWeight: 0.05 * TWEAKER,
    viewDistance: 50,
    minDetectionBoxLength: 40,
    wallDetectionFeelerLength: 40,
    prWallAvoidance: 0.5,
    prObstacleAvoidance: 0.5,
    prSeparation: 0.2,
    prAlignment: 0.3,
    prCohesion: 0.6,
    prWander: 0.8,
    prSeek: 0.8,
    prFlee: 0.6,
    prEvade: 1.0,
    prArrive: 0.5,
};

function num(obj: Record<string, unknown>, key: string, fallback: number): number {
    const v = obj[key];
    return typeof v === 'number' ? v : fallback;
}

/** Merge JSON config over defaults (supports camelCase keys from steering-params.json) */
export function loadFromJson(obj: Record<string, unknown>): SteeringParamsData {
    const d = {...DEFAULT_STEERING_PARAMS};
    d.numAgents = num(obj, 'numAgents', d.numAgents);
    d.numObstacles = num(obj, 'numObstacles', d.numObstacles);
    d.minObstacleRadius = num(obj, 'minObstacleRadius', d.minObstacleRadius);
    d.maxObstacleRadius = num(obj, 'maxObstacleRadius', d.maxObstacleRadius);
    d.maxSpeed = num(obj, 'maxSpeed', d.maxSpeed);
    d.maxSteeringForce = num(obj, 'maxSteeringForce', d.maxSteeringForce);
    d.vehicleMass = num(obj, 'vehicleMass', d.vehicleMass);
    d.vehicleScale = num(obj, 'vehicleScale', d.vehicleScale);
    d.maxTurnRatePerSecond = num(obj, 'maxTurnRatePerSecond', d.maxTurnRatePerSecond);
    d.separationWeight = num(obj, 'separationWeight', d.separationWeight);
    d.alignmentWeight = num(obj, 'alignmentWeight', d.alignmentWeight);
    d.cohesionWeight = num(obj, 'cohesionWeight', d.cohesionWeight);
    d.obstacleAvoidanceWeight = num(obj, 'obstacleAvoidanceWeight', d.obstacleAvoidanceWeight);
    d.wallAvoidanceWeight = num(obj, 'wallAvoidanceWeight', d.wallAvoidanceWeight);
    d.wanderWeight = num(obj, 'wanderWeight', d.wanderWeight);
    d.seekWeight = num(obj, 'seekWeight', d.seekWeight);
    d.fleeWeight = num(obj, 'fleeWeight', d.fleeWeight);
    d.arriveWeight = num(obj, 'arriveWeight', d.arriveWeight);
    d.pursuitWeight = num(obj, 'pursuitWeight', d.pursuitWeight);
    d.evadeWeight = num(obj, 'evadeWeight', d.evadeWeight);
    d.followPathWeight = num(obj, 'followPathWeight', d.followPathWeight);
    d.viewDistance = num(obj, 'viewDistance', d.viewDistance);
    d.minDetectionBoxLength = num(obj, 'minDetectionBoxLength', d.minDetectionBoxLength);
    d.wallDetectionFeelerLength = num(obj, 'wallDetectionFeelerLength', d.wallDetectionFeelerLength);
    d.prWallAvoidance = num(obj, 'prWallAvoidance', d.prWallAvoidance);
    d.prObstacleAvoidance = num(obj, 'prObstacleAvoidance', d.prObstacleAvoidance);
    d.prSeparation = num(obj, 'prSeparation', d.prSeparation);
    d.prAlignment = num(obj, 'prAlignment', d.prAlignment);
    d.prCohesion = num(obj, 'prCohesion', d.prCohesion);
    d.prWander = num(obj, 'prWander', d.prWander);
    d.prSeek = num(obj, 'prSeek', d.prSeek);
    d.prFlee = num(obj, 'prFlee', d.prFlee);
    d.prEvade = num(obj, 'prEvade', d.prEvade);
    d.prArrive = num(obj, 'prArrive', d.prArrive);
    return d;
}

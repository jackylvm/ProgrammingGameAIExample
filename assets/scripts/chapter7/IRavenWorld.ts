/************************************************************************************
 * FileName: IRavenWorld.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:20:31
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import type {RavenProjectile} from './armory/RavenProjectile';
import type {RavenMap} from './RavenMap';

export interface IRavenBot {
    ID(): number;

    Pos(): Vector2D;

    BRadius(): number;

    isAlive(): boolean;
}

export interface IRavenWorld {
    GetMap(): RavenMap;

    GetAllBots(): IRavenBot[];

    AddBolt(bolt: RavenProjectile): void;
}

/************************************************************************************
 * FileName: RavenGame.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:21:06
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {BaseGameEntity} from '../common/game/BaseGameEntity';
import {EntityManager} from '../common/game/EntityManager';
import {Vector2D} from '../common/math/Vector2D';
import {CrudeTimer} from '../common/time/CrudeTimer';
import {Dispatcher} from '../common/messaging/MessageDispatcher';
import {RavenProjectile} from './armory/RavenProjectile';
import {WORLD_H, WORLD_W} from './constants';
import type {IRavenWorld} from './IRavenWorld';
import {RavenMap} from './RavenMap';
import {RavenP} from './RavenParams';
import {RavenBot, RavenBotStatus} from './RavenBot';

const RESPAWN_DELAY = 3.0;

interface HealthPadState {
    pos: Vector2D;
    active: boolean;
    respawnAt: number;
}

/** Raven deathmatch game world */
export class RavenGame implements IRavenWorld {
    private map = new RavenMap();
    private bots: RavenBot[] = [];
    private bolts: RavenProjectile[] = [];
    private paused = false;
    private healthPads: HealthPadState[] = [];

    constructor() {
        CrudeTimer.Instance().Reset();
        Dispatcher.Reset();
        EntityManager.Instance().Reset();
        BaseGameEntity.ResetNextValidID();

        this.map.CreateDefaultArena(WORLD_W, WORLD_H);

        for (const pad of this.map.HealthPads()) {
            this.healthPads.push({pos: pad.clone(), active: true, respawnAt: 0});
        }

        const spawns = this.map.GetSpawnPoints();
        for (let i = 0; i < RavenP.NumBots; ++i) {
            const spawn = spawns[i % spawns.length].clone();
            const bot = new RavenBot(this, spawn);
            bot.Spawn(spawn);
            this.bots.push(bot);
        }
    }

    Update(dt: number): void {
        if (this.paused) return;

        Dispatcher.DispatchDelayedMessages();

        for (const bot of this.bots) {
            bot.Update(dt);
        }

        this.updateHealthPads(dt);
        this.updateBolts(dt);
        this.respawnDeadBots();
    }

    private updateHealthPads(_dt: number): void {
        const now = CrudeTimer.Instance().GetCurrentTime();

        for (const pad of this.healthPads) {
            if (!pad.active && now >= pad.respawnAt) {
                pad.active = true;
            }

            if (!pad.active) continue;

            for (const bot of this.bots) {
                if (!bot.isAlive()) continue;
                if (bot.Pos().Distance(pad.pos) <= RavenP.DefaultGiverTriggerRange) {
                    bot.IncreaseHealth(25);
                    pad.active = false;
                    pad.respawnAt = now + RavenP.Health_RespawnDelay;
                    break;
                }
            }
        }
    }

    private updateBolts(dt: number): void {
        for (const bolt of this.bolts) {
            bolt.Update(dt);
        }
        this.bolts = this.bolts.filter((b) => !b.isDead());
    }

    private respawnDeadBots(): void {
        const now = performance.now() * 0.001;
        const spawns = this.map.GetSpawnPoints();

        for (const bot of this.bots) {
            if (bot.GetStatus() !== RavenBotStatus.dead) continue;
            if (bot.GetDeathTime() < 0) continue;
            if (now - bot.GetDeathTime() < RESPAWN_DELAY) continue;

            const spawn = spawns[bot.ID() % spawns.length].clone();
            bot.Spawn(spawn);
        }
    }

    GetMap(): RavenMap {
        return this.map;
    }

    GetAllBots(): RavenBot[] {
        return this.bots;
    }

    AddBolt(bolt: RavenProjectile): void {
        this.bolts.push(bolt);
    }

    isPaused(): boolean {
        return this.paused;
    }

    TogglePause(): void {
        this.paused = !this.paused;
    }

    Bots(): RavenBot[] {
        return this.bots;
    }

    Bolts(): RavenProjectile[] {
        return this.bolts;
    }

    GetBotGoalNames(): string[] {
        return this.bots.map((b) => b.GetBrain().GetCurrentGoalName());
    }

    HealthPadStates(): HealthPadState[] {
        return this.healthPads;
    }
}

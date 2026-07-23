/************************************************************************************
 * FileName: RavenBot.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:20:41
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {EntityManager} from '../common/game/EntityManager';
import {MovingEntity} from '../common/game/MovingEntity';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {Dispatcher, SEND_MSG_IMMEDIATELY,} from '../common/messaging/MessageDispatcher';
import {Telegram} from '../common/messaging/Telegram';
import {Regulator} from '../common/time/Regulator';
import {DegsToRads} from '../common/misc/utils';
import {RavenMsg} from './constants';
import {GoalThink} from './goals/GoalThink';
import {RavenPathPlanner} from './navigation/RavenPathPlanner';
import {RavenP} from './RavenParams';
import type {RavenGame} from './RavenGame';
import {RavenSensoryMemory} from './RavenSensoryMemory';
import {RavenSteering} from './RavenSteering';
import {RavenTargetingSystem} from './RavenTargetingSystem';
import {RavenWeaponSystem} from './RavenWeaponSystem';

export enum RavenBotStatus {
    alive = 0,
    dead = 1,
    spawning = 2,
}

/** Raven deathmatch bot */
export class RavenBot extends MovingEntity {
    private world: RavenGame;
    private status = RavenBotStatus.spawning;
    private health = RavenP.Bot_MaxHealth;
    private score = 0;
    private aggro = 1.0;
    private hitFlashTime = 0;
    private deathTime = -1;

    private brain: GoalThink;
    private sensory: RavenSensoryMemory;
    private steering: RavenSteering;
    private pathPlanner: RavenPathPlanner;
    private targeting: RavenTargetingSystem;
    private weapons: RavenWeaponSystem;

    private visionRegulator: Regulator;
    private targetRegulator: Regulator;
    private goalRegulator: Regulator;

    constructor(world: RavenGame, pos: Vector2D) {
        super(
            pos,
            RavenP.Bot_Scale,
            new Vector2D(),
            RavenP.Bot_MaxSpeed,
            new Vector2D(0, 1),
            RavenP.Bot_Mass,
            new Vector2D(RavenP.Bot_Scale, RavenP.Bot_Scale),
            RavenP.Bot_MaxHeadTurnRate,
            RavenP.Bot_MaxForce,
        );
        this.world = world;

        this.steering = new RavenSteering(this);
        this.sensory = new RavenSensoryMemory(this);
        this.targeting = new RavenTargetingSystem(this, this.sensory);
        this.weapons = new RavenWeaponSystem(this, this.targeting);
        this.pathPlanner = new RavenPathPlanner(this);
        this.brain = new GoalThink(this);

        this.visionRegulator = new Regulator(RavenP.Bot_TargetUpdateFreq);
        this.targetRegulator = new Regulator(RavenP.Bot_TargetUpdateFreq);
        this.goalRegulator = new Regulator(RavenP.Bot_GoalAppraisalUpdateFreq);

        EntityManager.Instance().RegisterEntity(this);
    }

    Update(dt: number): void {
        if (this.status === RavenBotStatus.spawning) return;
        if (this.status === RavenBotStatus.dead) return;

        if (this.visionRegulator.isReady()) {
            this.sensory.UpdateVision();
        }
        if (this.targetRegulator.isReady()) {
            this.targeting.Update();
        }
        if (this.goalRegulator.isReady()) {
            this.brain.ReconsiderGoals();
        }

        this.brain.Process();
        this.weapons.TakeAimAndShoot();
        this.UpdateMovement(dt);

        if (this.hitFlashTime > 0) {
            this.hitFlashTime -= dt;
        }
    }

    private UpdateMovement(dt: number): void {
        const force = this.steering.Calculate();
        const accel = force.div(this.dMass);
        this.vVelocity = this.vVelocity.add(accel.mul(dt));

        const speed = this.vVelocity.Length();
        if (speed > this.dMaxSpeed) {
            this.vVelocity = Vec2DNormalize(this.vVelocity).mul(this.dMaxSpeed);
        }

        const nextPos = this.vPosition.add(this.vVelocity.mul(dt));
        if (!this.world.GetMap().canWalkBetween(this.vPosition, nextPos, this.BRadius())) {
            // Slide along axes if full step is blocked
            const xOnly = new Vector2D(nextPos.x, this.vPosition.y);
            const yOnly = new Vector2D(this.vPosition.x, nextPos.y);
            if (this.world.GetMap().canWalkBetween(this.vPosition, xOnly, this.BRadius())) {
                this.vPosition = xOnly;
                this.vVelocity = new Vector2D(this.vVelocity.x, 0);
            } else if (this.world.GetMap().canWalkBetween(this.vPosition, yOnly, this.BRadius())) {
                this.vPosition = yOnly;
                this.vVelocity = new Vector2D(0, this.vVelocity.y);
            } else {
                this.vVelocity.Zero();
            }
        } else {
            this.vPosition = nextPos;
        }

        if (!this.vVelocity.isZero()) {
            this.SetHeading(Vec2DNormalize(this.vVelocity));
        }
    }

    override HandleMessage(msg: Telegram): boolean {
        switch (msg.Msg) {
            case RavenMsg.TakeThatMF: {
                const damage = typeof msg.ExtraInfo === 'number' ? msg.ExtraInfo : RavenP.Bolt_Damage;
                this.ReduceHealth(damage, msg.Sender);
                return true;
            }
            case RavenMsg.YouGotMeYouSOB:
                this.IncrementScore();
                return true;
            case RavenMsg.PathReady:
            case RavenMsg.NoPathAvailable:
                return this.brain.HandleMessage(msg);
            default:
                return false;
        }
    }

    Spawn(pos: Vector2D): void {
        this.SetPos(pos);
        this.SetVelocity(new Vector2D());
        this.health = RavenP.Bot_MaxHealth;
        this.status = RavenBotStatus.alive;
        this.deathTime = -1;
        this.aggro = 1.0;
        this.hitFlashTime = 0;
        // Clear previous-life goals before re-arbitrating
        this.brain.Terminate();
        this.steering.AllOff();
        this.brain.Activate();
    }

    ReduceHealth(amount: number, shooterID = -1): void {
        if (this.status !== RavenBotStatus.alive) return;

        this.health -= amount;
        this.hitFlashTime = RavenP.HitFlashTime;
        this.aggro = Math.min(this.aggro + 0.5, RavenP.Bot_AggroGoalTweaker * 2);

        if (this.health <= 0) {
            this.health = 0;
            this.SetDead(shooterID);
        }
    }

    IncreaseHealth(amount: number): void {
        this.health = Math.min(this.health + amount, RavenP.Bot_MaxHealth);
    }

    RestoreHealth(): void {
        this.health = RavenP.Bot_MaxHealth;
    }

    private SetDead(killerID: number): void {
        this.status = RavenBotStatus.dead;
        this.deathTime = performance.now() * 0.001;
        this.vVelocity.Zero();

        if (killerID >= 0) {
            Dispatcher.DispatchMessage(
                SEND_MSG_IMMEDIATELY,
                this.ID(),
                killerID,
                RavenMsg.YouGotMeYouSOB,
            );
        }
    }

    IncrementScore(): void {
        ++this.score;
    }

    isAlive(): boolean {
        return this.status === RavenBotStatus.alive;
    }

    isDead(): boolean {
        return this.status === RavenBotStatus.dead;
    }

    GetStatus(): RavenBotStatus {
        return this.status;
    }

    GetDeathTime(): number {
        return this.deathTime;
    }

    Health(): number {
        return this.health;
    }

    Score(): number {
        return this.score;
    }

    GetAggro(): number {
        return this.aggro;
    }

    HitFlashTime(): number {
        return this.hitFlashTime;
    }

    Facing(): Vector2D {
        return this.Heading();
    }

    FieldOfView(): number {
        return DegsToRads(RavenP.Bot_FOV);
    }

    hasLOSto(target: RavenBot): boolean {
        return !this.world.GetMap().isPathObstructed(this.Pos(), target.Pos());
    }

    isAtPosition(pos: Vector2D, tolerance = RavenP.WaypointSeekDist): boolean {
        return this.Pos().DistanceSq(pos) < tolerance * tolerance;
    }

    CalculateTimeToReachPosition(target: Vector2D): number {
        const dist = this.Pos().Distance(target);
        return dist / Math.max(this.MaxSpeed(), 1);
    }

    GetWorld(): RavenGame {
        return this.world;
    }

    GetBrain(): GoalThink {
        return this.brain;
    }

    GetSteering(): RavenSteering {
        return this.steering;
    }

    GetPathPlanner(): RavenPathPlanner {
        return this.pathPlanner;
    }

    GetSensory(): RavenSensoryMemory {
        return this.sensory;
    }

    GetTargetSys(): RavenTargetingSystem {
        return this.targeting;
    }

    GetWeaponSys(): RavenWeaponSystem {
        return this.weapons;
    }
}

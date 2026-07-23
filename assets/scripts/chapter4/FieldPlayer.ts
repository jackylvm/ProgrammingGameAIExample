/************************************************************************************
 * FileName: FieldPlayer.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:11:54
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {StateMachine} from '../common/fsm/StateMachine';
import {Vector2D} from '../common/math/Vector2D';
import {Telegram} from '../common/messaging/Telegram';
import {Clamp} from '../common/misc/utils';
import {Prm} from './SoccerParams';
import {State} from '../common/fsm/State';
import {player_role, PlayerBase} from './PlayerBase';
import {Regulator} from './Regulator';
import {Vec2DRotateAroundOrigin} from './geometry';
import type {SoccerTeam} from './SoccerTeam';

function EnforceNonPenetrationContraint(entity: PlayerBase, others: PlayerBase[]): void {
    for (const other of others) {
        if (other === entity) continue;
        const ToEntity = entity.Pos().sub(other.Pos());
        const DistFromEachOther = ToEntity.Length();
        const AmountOfOverLap = other.BRadius() + entity.BRadius() - DistFromEachOther;
        if (AmountOfOverLap >= 0 && DistFromEachOther > 0) {
            entity.SetPos(entity.Pos().add(ToEntity.div(DistFromEachOther).mul(AmountOfOverLap)));
        }
    }
}

/** Port of FieldPlayer.h / FieldPlayer.cpp */
export class FieldPlayer extends PlayerBase {
    private pStateMachine: StateMachine<FieldPlayer>;
    private pKickLimiter: Regulator;

    constructor(
        home_team: SoccerTeam,
        home_region: number,
        heading: Vector2D,
        velocity: Vector2D,
        mass: number,
        max_force: number,
        max_speed: number,
        max_turn_rate: number,
        scale: number,
        role: player_role,
    ) {
        super(home_team, home_region, heading, velocity, mass, max_force, max_speed, max_turn_rate, scale, role);
        this.pStateMachine = new StateMachine<FieldPlayer>(this);
        this.pSteering.SeparationOn();
        this.pKickLimiter = new Regulator(Prm.PlayerKickFrequency);
    }

    InitFSM(startState: State<FieldPlayer>, globalState: State<FieldPlayer>): void {
        this.pStateMachine.SetCurrentState(startState);
        this.pStateMachine.SetPreviousState(startState);
        this.pStateMachine.SetGlobalState(globalState);
        this.pStateMachine.CurrentState()?.Enter(this);
    }

    override Update(_dt?: number): void {
        this.pStateMachine.Update();
        this.pSteering.Calculate();

        if (this.pSteering.Force().isZero()) {
            const BrakingRate = 0.8;
            this.vVelocity = this.vVelocity.mul(BrakingRate);
        }

        let TurningForce = this.pSteering.SideComponent();
        TurningForce = Clamp(TurningForce, -Prm.PlayerMaxTurnRate, Prm.PlayerMaxTurnRate);
        Vec2DRotateAroundOrigin(this.vHeading, TurningForce);
        this.vVelocity = this.vHeading.mul(this.vVelocity.Length());
        this.vSide = this.vHeading.Perp();

        const accel = this.vHeading.mul(this.pSteering.ForwardComponent()).div(this.dMass);
        this.vVelocity = this.vVelocity.add(accel);
        this.vVelocity.Truncate(this.dMaxSpeed);
        this.vPosition = this.vPosition.add(this.vVelocity);

        if (Prm.bNonPenetrationConstraint) {
            EnforceNonPenetrationContraint(this, PlayerBase.GetAllMembers());
        }
    }

    override HandleMessage(msg: Telegram): boolean {
        return this.pStateMachine.HandleMessage(msg);
    }

    GetFSM(): StateMachine<FieldPlayer> {
        return this.pStateMachine;
    }

    isReadyForNextKick(): boolean {
        return this.pKickLimiter.isReady();
    }
}

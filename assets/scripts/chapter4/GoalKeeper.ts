/************************************************************************************
 * FileName: GoalKeeper.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:12:37
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {StateMachine} from '../common/fsm/StateMachine';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {Telegram} from '../common/messaging/Telegram';
import {Prm} from './SoccerParams';
import {State} from '../common/fsm/State';
import {player_role, PlayerBase} from './PlayerBase';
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

/** Port of Goalkeeper.h / Goalkeeper.cpp */
export class GoalKeeper extends PlayerBase {
    private pStateMachine: StateMachine<GoalKeeper>;
    private vLookAt = new Vector2D(0, 1);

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
    ) {
        super(
            home_team, home_region, heading, velocity, mass, max_force,
            max_speed, max_turn_rate, scale, player_role.goal_keeper,
        );
        this.pStateMachine = new StateMachine<GoalKeeper>(this);
    }

    InitFSM(startState: State<GoalKeeper>, globalState: State<GoalKeeper>): void {
        this.pStateMachine.SetCurrentState(startState);
        this.pStateMachine.SetPreviousState(startState);
        this.pStateMachine.SetGlobalState(globalState);
        this.pStateMachine.CurrentState()?.Enter(this);
    }

    override Update(_dt?: number): void {
        this.pStateMachine.Update();
        const SteeringForce = this.pSteering.Calculate();
        const Acceleration = SteeringForce.div(this.dMass);
        this.vVelocity = this.vVelocity.add(Acceleration);
        this.vVelocity.Truncate(this.dMaxSpeed);
        this.vPosition = this.vPosition.add(this.vVelocity);

        if (Prm.bNonPenetrationConstraint) {
            EnforceNonPenetrationContraint(this, PlayerBase.GetAllMembers());
        }

        if (!this.vVelocity.isZero()) {
            this.vHeading = Vec2DNormalize(this.vVelocity);
            this.vSide = this.vHeading.Perp();
        }

        if (!this.Pitch()!.GoalKeeperHasBall()) {
            this.vLookAt = Vec2DNormalize(this.Ball()!.Pos().sub(this.Pos()));
        }
    }

    override HandleMessage(msg: Telegram): boolean {
        return this.pStateMachine.HandleMessage(msg);
    }

    BallWithinRangeForIntercept(): boolean {
        return this.Team().HomeGoal()!.Center().DistanceSq(this.Ball()!.Pos())
            <= Prm.GoalKeeperInterceptRangeSq;
    }

    TooFarFromGoalMouth(): boolean {
        return this.Pos().DistanceSq(this.GetRearInterposeTarget()) > Prm.GoalKeeperInterceptRangeSq;
    }

    GetRearInterposeTarget(): Vector2D {
        const xPosTarget = this.Team().HomeGoal()!.Center().x;
        const yPosTarget = this.Pitch()!.PlayingArea()!.Center().y
            - Prm.GoalWidth * 0.5
            + (this.Ball()!.Pos().y * Prm.GoalWidth) / this.Pitch()!.PlayingArea()!.Height();
        return new Vector2D(xPosTarget, yPosTarget);
    }

    GetFSM(): StateMachine<GoalKeeper> {
        return this.pStateMachine;
    }

    LookAt(): Vector2D {
        return this.vLookAt.clone();
    }

    SetLookAt(v: Vector2D): void {
        this.vLookAt = v.clone();
    }
}

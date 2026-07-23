/************************************************************************************
 * FileName: SoccerTeam.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:15:26
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {StateMachine} from '../common/fsm/StateMachine';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {EntityMgr} from '../common/game/EntityManager';
import {Dispatcher, SEND_MSG_IMMEDIATELY} from '../common/messaging/MessageDispatcher';
import {MaxDouble, RandFloat, RandInt} from '../common/misc/utils';
import {Prm} from './SoccerParams';
import type {PlayerBase} from './PlayerBase';
import {player_role} from './PlayerBase';
import {FieldPlayer} from './FieldPlayer';
import {GoalKeeper} from './GoalKeeper';
import {SupportSpotCalculator} from './SupportSpotCalculator';
import {MessageType} from './SoccerMessages';
import {GetTangentPoints, PointToLocalSpace, Vec2DDistanceSq,} from './geometry';
import {Defending, team_color,} from './TeamStates';
import {GlobalPlayerState, ReturnToHomeRegion, Wait,} from './FieldPlayerStates';
import {GlobalKeeperState, TendGoal,} from './GoalKeeperStates';
import type {Goal} from './Goal';
import type {SoccerPitch} from './SoccerPitch';

/** Port of SoccerTeam.h / SoccerTeam.cpp */
export class SoccerTeam {
    private pStateMachine: StateMachine<SoccerTeam>;
    private teamColor: team_color;
    private Players: PlayerBase[] = [];
    private pPitch: SoccerPitch;
    private pOpponentsGoal: Goal;
    private pHomeGoal: Goal;
    private pOpponents: SoccerTeam | null = null;
    private pControllingPlayer: PlayerBase | null = null;
    private pSupportingPlayer: PlayerBase | null = null;
    private pReceivingPlayer: PlayerBase | null = null;
    private pPlayerClosestToBall: PlayerBase | null = null;
    private dDistSqToBallOfClosestPlayer = 0.0;
    private pSupportSpotCalc: SupportSpotCalculator;

    constructor(home_goal: Goal, opponents_goal: Goal, pitch: SoccerPitch, color: team_color) {
        this.pHomeGoal = home_goal;
        this.pOpponentsGoal = opponents_goal;
        this.pPitch = pitch;
        this.teamColor = color;
        this.pStateMachine = new StateMachine<SoccerTeam>(this);
        this.pStateMachine.SetCurrentState(Defending);
        this.pStateMachine.SetPreviousState(Defending);
        this.pStateMachine.SetGlobalState(null);
        this.CreatePlayers();
        for (const p of this.Players) {
            p.Steering().SeparationOn();
        }
        this.pSupportSpotCalc = new SupportSpotCalculator(
            Prm.NumSupportSpotsX, Prm.NumSupportSpotsY, this,
        );
    }

    Update(): void {
        this.CalculateClosestPlayerToBall();
        this.pStateMachine.Update();
        for (const p of this.Players) p.Update();
    }

    ReturnAllFieldPlayersToHome(): void {
        for (const p of this.Players) {
            if (p.Role() !== player_role.goal_keeper) {
                Dispatcher.DispatchMessage(
                    SEND_MSG_IMMEDIATELY, 1, p.ID(), MessageType.Msg_GoHome, null,
                );
            }
        }
    }

    CanShoot(BallPos: Vector2D, power: number, ShotTarget?: Vector2D): boolean {
        let NumAttempts = Prm.NumAttemptsToFindValidStrike;
        while (NumAttempts-- > 0) {
            const target = this.pOpponentsGoal.Center().clone();
            const MinYVal = Math.floor(this.pOpponentsGoal.LeftPost().y + this.pPitch.Ball()!.BRadius());
            const MaxYVal = Math.floor(this.pOpponentsGoal.RightPost().y - this.pPitch.Ball()!.BRadius());
            target.y = RandInt(MinYVal, MaxYVal);
            const time = this.pPitch.Ball()!.TimeToCoverDistance(BallPos, target, power);
            if (time >= 0 && this.isPassSafeFromAllOpponents(BallPos, target, null, power)) {
                if (ShotTarget) {
                    ShotTarget.x = target.x;
                    ShotTarget.y = target.y;
                }
                return true;
            }
        }
        return false;
    }

    FindPass(
        passer: PlayerBase,
        power: number,
        MinPassingDistance: number,
    ): { receiver: PlayerBase; passTarget: Vector2D } | null {
        let ClosestToGoalSoFar = MaxDouble;
        let bestReceiver: PlayerBase | null = null;
        let bestTarget = new Vector2D();
        for (const curPlyr of this.Players) {
            if (curPlyr !== passer
                && Vec2DDistanceSq(passer.Pos(), curPlyr.Pos()) > MinPassingDistance * MinPassingDistance) {
                const Target = {value: new Vector2D()};
                if (this.GetBestPassToReceiver(passer, curPlyr, Target, power)) {
                    const Dist2Goal = Math.abs(Target.value.x - this.pOpponentsGoal.Center().x);
                    if (Dist2Goal < ClosestToGoalSoFar) {
                        ClosestToGoalSoFar = Dist2Goal;
                        bestReceiver = curPlyr;
                        bestTarget = Target.value.clone();
                    }
                }
            }
        }
        if (bestReceiver) {
            return {receiver: bestReceiver, passTarget: bestTarget};
        }
        return null;
    }

    GetBestPassToReceiver(
        passer: PlayerBase, receiver: PlayerBase,
        PassTarget: { value: Vector2D }, power: number,
    ): boolean {
        const time = this.pPitch.Ball()!.TimeToCoverDistance(
            this.pPitch.Ball()!.Pos(), receiver.Pos(), power,
        );
        if (time < 0) return false;
        let InterceptRange = time * receiver.MaxSpeed();
        InterceptRange *= 0.3;
        const ip1 = {value: new Vector2D()};
        const ip2 = {value: new Vector2D()};
        GetTangentPoints(receiver.Pos(), InterceptRange, this.pPitch.Ball()!.Pos(), ip1, ip2);
        const Passes = [ip1.value, receiver.Pos(), ip2.value];
        let ClosestSoFar = MaxDouble;
        let bResult = false;
        for (const pass of Passes) {
            const dist = Math.abs(pass.x - this.pOpponentsGoal.Center().x);
            if (dist < ClosestSoFar
                && this.pPitch.PlayingArea()!.Inside(pass)
                && this.isPassSafeFromAllOpponents(this.pPitch.Ball()!.Pos(), pass, receiver, power)) {
                ClosestSoFar = dist;
                PassTarget.value = pass.clone();
                bResult = true;
            }
        }
        return bResult;
    }

    isPassSafeFromOpponent(
        from: Vector2D, target: Vector2D, receiver: PlayerBase | null,
        opp: PlayerBase, PassingForce: number,
    ): boolean {
        const ToTarget = target.sub(from);
        const ToTargetNormalized = Vec2DNormalize(ToTarget);
        const side = ToTargetNormalized.Perp();
        const LocalPosOpp = PointToLocalSpace(opp.Pos(), ToTargetNormalized, side, from);
        if (LocalPosOpp.x < 0) return true;
        if (Vec2DDistanceSq(from, target) < Vec2DDistanceSq(opp.Pos(), from)) {
            if (receiver) {
                return Vec2DDistanceSq(target, opp.Pos()) > Vec2DDistanceSq(target, receiver.Pos());
            }
            return true;
        }
        const TimeForBall = this.pPitch.Ball()!.TimeToCoverDistance(
            new Vector2D(0, 0), new Vector2D(LocalPosOpp.x, 0), PassingForce,
        );
        const reach = opp.MaxSpeed() * TimeForBall + this.pPitch.Ball()!.BRadius() + opp.BRadius();
        return Math.abs(LocalPosOpp.y) >= reach;
    }

    isPassSafeFromAllOpponents(
        from: Vector2D, target: Vector2D, receiver: PlayerBase | null, PassingForce: number,
    ): boolean {
        for (const opp of this.pOpponents!.Members()) {
            if (!this.isPassSafeFromOpponent(from, target, receiver, opp, PassingForce)) {
                return false;
            }
        }
        return true;
    }

    isOpponentWithinRadius(pos: Vector2D, rad: number): boolean {
        for (const opp of this.pOpponents!.Members()) {
            if (Vec2DDistanceSq(pos, opp.Pos()) < rad * rad) return true;
        }
        return false;
    }

    RequestPass(requester: FieldPlayer): void {
        if (RandFloat() > 0.1) return;
        const cp = this.pControllingPlayer;
        if (!cp) return;
        if (this.isPassSafeFromAllOpponents(cp.Pos(), requester.Pos(), requester, Prm.MaxPassingForce)) {
            Dispatcher.DispatchMessage(
                SEND_MSG_IMMEDIATELY, requester.ID(), cp.ID(),
                MessageType.Msg_PassToMe, requester,
            );
        }
    }

    DetermineBestSupportingAttacker(): PlayerBase | null {
        let ClosestSoFar = MaxDouble;
        let BestPlayer: PlayerBase | null = null;
        for (const p of this.Players) {
            if (p.Role() === player_role.attacker && p !== this.pControllingPlayer) {
                const dist = Vec2DDistanceSq(p.Pos(), this.pSupportSpotCalc.GetBestSupportingSpot());
                if (dist < ClosestSoFar) {
                    ClosestSoFar = dist;
                    BestPlayer = p;
                }
            }
        }
        return BestPlayer;
    }

    private CreatePlayers(): void {
        if (this.teamColor === team_color.blue) {
            const gk = new GoalKeeper(
                this, 1, new Vector2D(0, 1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale,
            );
            gk.InitFSM(TendGoal, GlobalKeeperState);
            this.Players.push(gk);

            const fp1 = new FieldPlayer(
                this, 6, new Vector2D(0, 1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.attacker,
            );
            fp1.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp1);

            const fp2 = new FieldPlayer(
                this, 8, new Vector2D(0, 1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.attacker,
            );
            fp2.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp2);

            const fp3 = new FieldPlayer(
                this, 3, new Vector2D(0, 1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.defender,
            );
            fp3.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp3);

            const fp4 = new FieldPlayer(
                this, 5, new Vector2D(0, 1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.defender,
            );
            fp4.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp4);
        } else {
            const gk = new GoalKeeper(
                this, 16, new Vector2D(0, -1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale,
            );
            gk.InitFSM(TendGoal, GlobalKeeperState);
            this.Players.push(gk);

            const fp1 = new FieldPlayer(
                this, 9, new Vector2D(0, -1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.attacker,
            );
            fp1.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp1);

            const fp2 = new FieldPlayer(
                this, 11, new Vector2D(0, -1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.attacker,
            );
            fp2.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp2);

            const fp3 = new FieldPlayer(
                this, 12, new Vector2D(0, -1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.defender,
            );
            fp3.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp3);

            const fp4 = new FieldPlayer(
                this, 14, new Vector2D(0, -1), new Vector2D(0, 0),
                Prm.PlayerMass, Prm.PlayerMaxForce, Prm.PlayerMaxSpeedWithoutBall,
                Prm.PlayerMaxTurnRate, Prm.PlayerScale, player_role.defender,
            );
            fp4.InitFSM(Wait, GlobalPlayerState);
            this.Players.push(fp4);
        }
        for (const p of this.Players) EntityMgr().RegisterEntity(p);
    }

    private CalculateClosestPlayerToBall(): void {
        let ClosestSoFar = MaxDouble;
        for (const p of this.Players) {
            const dist = Vec2DDistanceSq(p.Pos(), this.pPitch.Ball()!.Pos());
            p.SetDistSqToBall(dist);
            if (dist < ClosestSoFar) {
                ClosestSoFar = dist;
                this.pPlayerClosestToBall = p;
            }
        }
        this.dDistSqToBallOfClosestPlayer = ClosestSoFar;
    }

    GetPlayerFromID(id: number): PlayerBase | null {
        for (const p of this.Players) if (p.ID() === id) return p;
        return null;
    }

    SetPlayerHomeRegion(plyr: number, region: number): void {
        this.Players[plyr].SetHomeRegion(region);
    }

    UpdateTargetsOfWaitingPlayers(): void {
        for (const p of this.Players) {
            if (p.Role() !== player_role.goal_keeper) {
                const plyr = p as FieldPlayer;
                const fsm = plyr.GetFSM();
                if (fsm.isInState(Wait) || fsm.isInState(ReturnToHomeRegion)) {
                    plyr.Steering().SetTarget(plyr.HomeRegion()!.Center());
                }
            }
        }
    }

    AllPlayersAtHome(): boolean {
        for (const p of this.Players) if (!p.InHomeRegion()) return false;
        return true;
    }

    Members(): PlayerBase[] {
        return this.Players;
    }

    GetFSM(): StateMachine<SoccerTeam> {
        return this.pStateMachine;
    }

    HomeGoal(): Goal {
        return this.pHomeGoal;
    }

    OpponentsGoal(): Goal {
        return this.pOpponentsGoal;
    }

    Pitch(): SoccerPitch {
        return this.pPitch;
    }

    Opponents(): SoccerTeam | null {
        return this.pOpponents;
    }

    SetOpponents(opps: SoccerTeam): void {
        this.pOpponents = opps;
    }

    Color(): team_color {
        return this.teamColor;
    }

    SetPlayerClosestToBall(plyr: PlayerBase | null): void {
        this.pPlayerClosestToBall = plyr;
    }

    PlayerClosestToBall(): PlayerBase | null {
        return this.pPlayerClosestToBall;
    }

    ClosestDistToBallSq(): number {
        return this.dDistSqToBallOfClosestPlayer;
    }

    GetSupportSpot(): Vector2D {
        return this.pSupportSpotCalc.GetBestSupportingSpot();
    }

    SupportingPlayer(): PlayerBase | null {
        return this.pSupportingPlayer;
    }

    SetSupportingPlayer(plyr: PlayerBase | null): void {
        this.pSupportingPlayer = plyr;
    }

    Receiver(): PlayerBase | null {
        return this.pReceivingPlayer;
    }

    SetReceiver(plyr: PlayerBase | null): void {
        this.pReceivingPlayer = plyr;
    }

    ControllingPlayer(): PlayerBase | null {
        return this.pControllingPlayer;
    }

    SetControllingPlayer(plyr: PlayerBase | null): void {
        this.pControllingPlayer = plyr;
        if (plyr) this.pOpponents!.LostControl();
    }

    InControl(): boolean {
        return this.pControllingPlayer != null;
    }

    LostControl(): void {
        this.pControllingPlayer = null;
    }

    DetermineBestSupportingPosition(): void {
        this.pSupportSpotCalc.DetermineBestSupportingPosition();
    }

    Name(): string {
        return this.teamColor === team_color.blue ? 'Blue' : 'Red';
    }

    GetSupportSpotCalc(): SupportSpotCalculator {
        return this.pSupportSpotCalc;
    }
}

export {team_color};

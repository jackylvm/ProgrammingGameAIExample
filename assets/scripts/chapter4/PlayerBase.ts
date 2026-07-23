/************************************************************************************
 * FileName: PlayerBase.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:13:54
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {MovingEntity} from '../common/game/MovingEntity';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {Telegram} from '../common/messaging/Telegram';
import {Dispatcher, SEND_MSG_IMMEDIATELY} from '../common/messaging/MessageDispatcher';
import {Prm} from './SoccerParams';
import {Region, RegionModifier} from './Region';
import {SoccerSteeringBehaviors} from './SoccerSteeringBehaviors';
import {MessageType} from './SoccerMessages';
import {Vec2DDistanceSq} from './geometry';
import type {SoccerTeam} from './SoccerTeam';
import type {SoccerBall} from './SoccerBall';
import type {SoccerPitch} from './SoccerPitch';

export enum player_role {
    goal_keeper,
    attacker,
    defender,
}

/** Port of PlayerBase.h / PlayerBase.cpp */
export class PlayerBase extends MovingEntity {
    private static allMembers: PlayerBase[] = [];

    static GetAllMembers(): PlayerBase[] {
        return PlayerBase.allMembers;
    }

    static ClearRegistry(): void {
        PlayerBase.allMembers = [];
    }

    static RegisterMember(p: PlayerBase): void {
        PlayerBase.allMembers.push(p);
    }

    protected PlayerRole: player_role;
    protected pTeam: SoccerTeam;
    protected pSteering: SoccerSteeringBehaviors;
    protected iHomeRegion: number;
    protected iDefaultRegion: number;
    protected dDistSqToBall = Number.MAX_VALUE;
    protected vecPlayerVB: Vector2D[] = [];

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
        super(
            home_team.Pitch()!.GetRegionFromIndex(home_region)!.Center(),
            scale * 10.0,
            velocity,
            max_speed,
            heading,
            mass,
            new Vector2D(scale, scale),
            max_turn_rate,
            max_force,
        );
        this.pTeam = home_team;
        this.iHomeRegion = home_region;
        this.iDefaultRegion = home_region;
        this.PlayerRole = role;

        const playerVerts = [
            new Vector2D(-3, 8), new Vector2D(3, 10),
            new Vector2D(3, -10), new Vector2D(-3, -8),
        ];
        for (const vtx of playerVerts) {
            this.vecPlayerVB.push(vtx);
            if (Math.abs(vtx.x) > this.dBoundingRadius) this.dBoundingRadius = Math.abs(vtx.x);
            if (Math.abs(vtx.y) > this.dBoundingRadius) this.dBoundingRadius = Math.abs(vtx.y);
        }

        this.pSteering = new SoccerSteeringBehaviors(this, home_team.Pitch()!, this.Ball()!);
        this.pSteering.SetTarget(home_team.Pitch()!.GetRegionFromIndex(home_region)!.Center());
        PlayerBase.RegisterMember(this);
    }

    isThreatened(): boolean {
        for (const opp of this.pTeam.Opponents()!.Members()) {
            if (this.PositionInFrontOfPlayer(opp.Pos())
                && Vec2DDistanceSq(this.Pos(), opp.Pos()) < Prm.PlayerComfortZoneSq) {
                return true;
            }
        }
        return false;
    }

    TrackBall(): void {
        this.RotateHeadingToFacePosition(this.Ball()!.Pos());
    }

    TrackTarget(): void {
        this.SetHeading(Vec2DNormalize(this.Steering().Target().sub(this.Pos())));
    }

    FindSupport(): void {
        if (this.pTeam.SupportingPlayer() == null) {
            const BestSupportPly = this.pTeam.DetermineBestSupportingAttacker();
            this.pTeam.SetSupportingPlayer(BestSupportPly);
            if (BestSupportPly) {
                Dispatcher.DispatchMessage(
                    SEND_MSG_IMMEDIATELY, this.ID(), BestSupportPly.ID(),
                    MessageType.Msg_SupportAttacker, null,
                );
            }
        }
        const BestSupportPly = this.pTeam.DetermineBestSupportingAttacker();
        if (BestSupportPly && BestSupportPly !== this.pTeam.SupportingPlayer()) {
            if (this.pTeam.SupportingPlayer()) {
                Dispatcher.DispatchMessage(
                    SEND_MSG_IMMEDIATELY, this.ID(), this.pTeam.SupportingPlayer()!.ID(),
                    MessageType.Msg_GoHome, null,
                );
            }
            this.pTeam.SetSupportingPlayer(BestSupportPly);
            Dispatcher.DispatchMessage(
                SEND_MSG_IMMEDIATELY, this.ID(), BestSupportPly.ID(),
                MessageType.Msg_SupportAttacker, null,
            );
        }
    }

    BallWithinKeeperRange(): boolean {
        return Vec2DDistanceSq(this.Pos(), this.Ball()!.Pos()) < Prm.KeeperInBallRangeSq;
    }

    BallWithinKickingRange(): boolean {
        return Vec2DDistanceSq(this.Ball()!.Pos(), this.Pos()) < Prm.PlayerKickingDistanceSq;
    }

    BallWithinReceivingRange(): boolean {
        return Vec2DDistanceSq(this.Pos(), this.Ball()!.Pos()) < Prm.BallWithinReceivingRangeSq;
    }

    InHomeRegion(): boolean {
        const region = this.Pitch()!.GetRegionFromIndex(this.iHomeRegion)!;
        if (this.PlayerRole === player_role.goal_keeper) {
            return region.Inside(this.Pos(), RegionModifier.normal);
        }
        return region.Inside(this.Pos(), RegionModifier.halfsize);
    }

    isAheadOfAttacker(): boolean {
        const cp = this.pTeam.ControllingPlayer();
        if (!cp) return false;
        return Math.abs(this.Pos().x - this.pTeam.OpponentsGoal()!.Center().x)
            < Math.abs(cp.Pos().x - this.pTeam.OpponentsGoal()!.Center().x);
    }

    AtSupportSpot(): boolean {
        return Vec2DDistanceSq(this.Pos(), this.pTeam.GetSupportSpot()) < Prm.WithinRangeOfSupportSpotSq;
    }

    AtTarget(): boolean {
        return Vec2DDistanceSq(this.Pos(), this.Steering().Target()) < Prm.PlayerInTargetRangeSq;
    }

    isClosestTeamMemberToBall(): boolean {
        return this.pTeam.PlayerClosestToBall() === this;
    }

    PositionInFrontOfPlayer(position: Vector2D): boolean {
        return position.sub(this.Pos()).Dot(this.Heading()) > 0;
    }

    isClosestPlayerOnPitchToBall(): boolean {
        return this.isClosestTeamMemberToBall()
            && this.dDistSqToBall < this.pTeam.Opponents()!.ClosestDistToBallSq();
    }

    isControllingPlayer(): boolean {
        return this.pTeam.ControllingPlayer() === this;
    }

    InHotRegion(): boolean {
        return Math.abs(this.Pos().y - this.pTeam.OpponentsGoal()!.Center().y)
            < this.Pitch()!.PlayingArea()!.Length() / 3.0;
    }

    Role(): player_role {
        return this.PlayerRole;
    }

    DistSqToBall(): number {
        return this.dDistSqToBall;
    }

    SetDistSqToBall(val: number): void {
        this.dDistSqToBall = val;
    }

    DistToOppGoal(): number {
        return Math.abs(this.Pos().x - this.pTeam.OpponentsGoal()!.Center().x);
    }

    DistToHomeGoal(): number {
        return Math.abs(this.Pos().x - this.pTeam.HomeGoal()!.Center().x);
    }

    SetDefaultHomeRegion(): void {
        this.iHomeRegion = this.iDefaultRegion;
    }

    Ball(): SoccerBall | null {
        return this.pTeam.Pitch()?.Ball() ?? null;
    }

    Pitch(): SoccerPitch | null {
        return this.pTeam.Pitch();
    }

    Steering(): SoccerSteeringBehaviors {
        return this.pSteering;
    }

    HomeRegion(): Region | null {
        return this.Pitch()?.GetRegionFromIndex(this.iHomeRegion) ?? null;
    }

    SetHomeRegion(NewRegion: number): void {
        this.iHomeRegion = NewRegion;
    }

    Team(): SoccerTeam {
        return this.pTeam;
    }

    GetWorldVerts(): Vector2D[] {
        return this.vecPlayerVB;
    }

    override HandleMessage(_msg: Telegram): boolean {
        return false;
    }
}

/************************************************************************************
 * FileName: SoccerSteeringBehaviors.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:15:18
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {Prm} from './SoccerParams';
import type {PlayerBase} from './PlayerBase';
import type {SoccerBall} from './SoccerBall';
import type {SoccerPitch} from './SoccerPitch';

/** Port of SteeringBehaviors.h / SteeringBehaviors.cpp */
export class SoccerSteeringBehaviors {
    private pPlayer: PlayerBase;
    private pBall: SoccerBall;
    private vSteeringForce = new Vector2D();
    private vTarget = new Vector2D();
    private dInterposeDist = 0.0;
    private dMultSeparation: number;
    private dViewDistance: number;
    private iFlags = 0;
    private bTagged = false;

    private static readonly none = 0x0000;
    private static readonly seek = 0x0001;
    private static readonly arrive = 0x0002;
    private static readonly separation = 0x0004;
    private static readonly pursuit = 0x0008;
    private static readonly interpose = 0x0010;

    private static readonly DecelFast = 1;

    constructor(agent: PlayerBase, _world: SoccerPitch, ball: SoccerBall) {
        this.pPlayer = agent;
        this.pBall = ball;
        this.dMultSeparation = Prm.SeparationCoefficient;
        this.dViewDistance = Prm.ViewDistance;
    }

    Calculate(): Vector2D {
        this.vSteeringForce.Zero();
        this.vSteeringForce = this.SumForces();
        this.vSteeringForce.Truncate(this.pPlayer.MaxForce());
        return this.vSteeringForce;
    }

    ForwardComponent(): number {
        return this.pPlayer.Heading().Dot(this.vSteeringForce);
    }

    SideComponent(): number {
        return this.pPlayer.Side().Dot(this.vSteeringForce) * this.pPlayer.MaxTurnRate();
    }

    Force(): Vector2D {
        return this.vSteeringForce.clone();
    }

    Target(): Vector2D {
        return this.vTarget.clone();
    }

    SetTarget(t: Vector2D): void {
        this.vTarget = t.clone();
    }

    InterposeDistance(): number {
        return this.dInterposeDist;
    }

    SetInterposeDistance(d: number): void {
        this.dInterposeDist = d;
    }

    Tagged(): boolean {
        return this.bTagged;
    }

    Tag(): void {
        this.bTagged = true;
    }

    UnTag(): void {
        this.bTagged = false;
    }

    SeekOn(): void {
        this.iFlags |= SoccerSteeringBehaviors.seek;
    }

    ArriveOn(): void {
        this.iFlags |= SoccerSteeringBehaviors.arrive;
    }

    PursuitOn(): void {
        this.iFlags |= SoccerSteeringBehaviors.pursuit;
    }

    SeparationOn(): void {
        this.iFlags |= SoccerSteeringBehaviors.separation;
    }

    InterposeOn(d: number): void {
        this.iFlags |= SoccerSteeringBehaviors.interpose;
        this.dInterposeDist = d;
    }

    SeekOff(): void {
        if (this.On(SoccerSteeringBehaviors.seek)) this.iFlags ^= SoccerSteeringBehaviors.seek;
    }

    ArriveOff(): void {
        if (this.On(SoccerSteeringBehaviors.arrive)) this.iFlags ^= SoccerSteeringBehaviors.arrive;
    }

    PursuitOff(): void {
        if (this.On(SoccerSteeringBehaviors.pursuit)) this.iFlags ^= SoccerSteeringBehaviors.pursuit;
    }

    SeparationOff(): void {
        if (this.On(SoccerSteeringBehaviors.separation)) this.iFlags ^= SoccerSteeringBehaviors.separation;
    }

    InterposeOff(): void {
        if (this.On(SoccerSteeringBehaviors.interpose)) this.iFlags ^= SoccerSteeringBehaviors.interpose;
    }

    SeekIsOn(): boolean {
        return this.On(SoccerSteeringBehaviors.seek);
    }

    ArriveIsOn(): boolean {
        return this.On(SoccerSteeringBehaviors.arrive);
    }

    PursuitIsOn(): boolean {
        return this.On(SoccerSteeringBehaviors.pursuit);
    }

    SeparationIsOn(): boolean {
        return this.On(SoccerSteeringBehaviors.separation);
    }

    InterposeIsOn(): boolean {
        return this.On(SoccerSteeringBehaviors.interpose);
    }

    private On(bt: number): boolean {
        return (this.iFlags & bt) === bt;
    }

    private AccumulateForce(sf: Vector2D, ForceToAdd: Vector2D): boolean {
        const MagnitudeSoFar = sf.Length();
        const magnitudeRemaining = this.pPlayer.MaxForce() - MagnitudeSoFar;
        if (magnitudeRemaining <= 0.0) return false;
        let MagnitudeToAdd = ForceToAdd.Length();
        if (MagnitudeToAdd > magnitudeRemaining) MagnitudeToAdd = magnitudeRemaining;
        sf.x += Vec2DNormalize(ForceToAdd).x * MagnitudeToAdd;
        sf.y += Vec2DNormalize(ForceToAdd).y * MagnitudeToAdd;
        return true;
    }

    private SumForces(): Vector2D {
        const force = new Vector2D();
        this.FindNeighbours();

        if (this.On(SoccerSteeringBehaviors.separation)) {
            force.x += this.Separation().x * this.dMultSeparation;
            force.y += this.Separation().y * this.dMultSeparation;
            if (!this.AccumulateForce(this.vSteeringForce, force)) return this.vSteeringForce;
        }
        if (this.On(SoccerSteeringBehaviors.seek)) {
            const f = this.Seek(this.vTarget);
            if (!this.AccumulateForce(this.vSteeringForce, f)) return this.vSteeringForce;
        }
        if (this.On(SoccerSteeringBehaviors.arrive)) {
            const f = this.Arrive(this.vTarget, SoccerSteeringBehaviors.DecelFast);
            if (!this.AccumulateForce(this.vSteeringForce, f)) return this.vSteeringForce;
        }
        if (this.On(SoccerSteeringBehaviors.pursuit)) {
            const f = this.Pursuit(this.pBall);
            if (!this.AccumulateForce(this.vSteeringForce, f)) return this.vSteeringForce;
        }
        if (this.On(SoccerSteeringBehaviors.interpose)) {
            const f = this.Interpose(this.pBall, this.vTarget, this.dInterposeDist);
            if (!this.AccumulateForce(this.vSteeringForce, f)) return this.vSteeringForce;
        }
        return this.vSteeringForce;
    }

    private Seek(target: Vector2D): Vector2D {
        const DesiredVelocity = Vec2DNormalize(target.sub(this.pPlayer.Pos()))
            .mul(this.pPlayer.MaxSpeed());
        return DesiredVelocity.sub(this.pPlayer.Velocity());
    }

    private Arrive(target: Vector2D, deceleration: number): Vector2D {
        const ToTarget = target.sub(this.pPlayer.Pos());
        const dist = ToTarget.Length();
        if (dist > 0) {
            const DecelerationTweaker = 0.3;
            let speed = dist / (deceleration * DecelerationTweaker);
            speed = Math.min(speed, this.pPlayer.MaxSpeed());
            const DesiredVelocity = ToTarget.mul(speed / dist);
            return DesiredVelocity.sub(this.pPlayer.Velocity());
        }
        return new Vector2D(0, 0);
    }

    private Pursuit(ball: SoccerBall): Vector2D {
        const ToBall = ball.Pos().sub(this.pPlayer.Pos());
        let LookAheadTime = 0.0;
        if (ball.Speed() !== 0.0) LookAheadTime = ToBall.Length() / ball.Speed();
        this.vTarget = ball.FuturePosition(LookAheadTime);
        return this.Arrive(this.vTarget, SoccerSteeringBehaviors.DecelFast);
    }

    private allPlayersOnPitch(): PlayerBase[] {
        const team = this.pPlayer.Team();
        const opp = team.Opponents();
        return opp ? team.Members().concat(opp.Members()) : team.Members().slice();
    }

    FindNeighbours(): void {
        for (const plyr of this.allPlayersOnPitch()) {
            plyr.Steering().UnTag();
            const to = plyr.Pos().sub(this.pPlayer.Pos());
            if (to.LengthSq() < this.dViewDistance * this.dViewDistance) {
                plyr.Steering().Tag();
            }
        }
    }

    private Separation(): Vector2D {
        const SteeringForce = new Vector2D();
        for (const plyr of this.allPlayersOnPitch()) {
            if (plyr !== this.pPlayer && plyr.Steering().Tagged()) {
                const ToAgent = this.pPlayer.Pos().sub(plyr.Pos());
                const len = ToAgent.Length();
                if (len > 0) {
                    const n = Vec2DNormalize(ToAgent);
                    SteeringForce.x += n.x / len;
                    SteeringForce.y += n.y / len;
                }
            }
        }
        return SteeringForce;
    }

    private Interpose(ball: SoccerBall, target: Vector2D, DistFromTarget: number): Vector2D {
        const offset = Vec2DNormalize(ball.Pos().sub(target)).mul(DistFromTarget);
        return this.Arrive(target.add(offset), 2);
    }
}

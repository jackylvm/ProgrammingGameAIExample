/************************************************************************************
 * FileName: FieldPlayerStates.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:12:09
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {State} from '../common/fsm/State';
import {Pi, RandFloat} from '../common/misc/utils';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {Telegram} from '../common/messaging/Telegram';
import {Dispatcher, SEND_MSG_IMMEDIATELY} from '../common/messaging/MessageDispatcher';
import {Prm} from './SoccerParams';
import {RegionModifier} from './Region';
import {AddNoiseToKick} from './SoccerBall';
import {MessageType} from './SoccerMessages';
import {Vec2DRotateAroundOrigin} from './geometry';
import type {FieldPlayer} from './FieldPlayer';

/** Port of FieldPlayerStates.h / FieldPlayerStates.cpp */

export const GlobalPlayerState: State<FieldPlayer> = {
    name: 'GlobalPlayerState',
    Enter(_player: FieldPlayer): void {
    },
    Execute(player: FieldPlayer): void {
        if (player.BallWithinReceivingRange() && player.isControllingPlayer()) {
            player.SetMaxSpeed(Prm.PlayerMaxSpeedWithBall);
        } else {
            player.SetMaxSpeed(Prm.PlayerMaxSpeedWithoutBall);
        }
    },
    Exit(_player: FieldPlayer): void {
    },
    OnMessage(player: FieldPlayer, telegram: Telegram): boolean {
        switch (telegram.Msg) {
            case MessageType.Msg_ReceiveBall: {
                const target = telegram.ExtraInfo as Vector2D;
                player.Steering().SetTarget(new Vector2D(target.x, target.y));
                player.GetFSM().ChangeState(ReceiveBall);
                return true;
            }
            case MessageType.Msg_SupportAttacker: {
                if (player.GetFSM().isInState(SupportAttacker)) return true;
                player.Steering().SetTarget(player.Team().GetSupportSpot());
                player.GetFSM().ChangeState(SupportAttacker);
                return true;
            }
            case MessageType.Msg_Wait: {
                player.GetFSM().ChangeState(Wait);
                return true;
            }
            case MessageType.Msg_GoHome: {
                player.SetDefaultHomeRegion();
                player.GetFSM().ChangeState(ReturnToHomeRegion);
                return true;
            }
            case MessageType.Msg_PassToMe: {
                const receiver = telegram.ExtraInfo as FieldPlayer;
                if (player.Team().Receiver() != null || !player.BallWithinKickingRange()) {
                    return true;
                }
                player.Ball()!.Kick(receiver.Pos().sub(player.Ball()!.Pos()), Prm.MaxPassingForce);
                Dispatcher.DispatchMessage(
                    SEND_MSG_IMMEDIATELY, player.ID(), receiver.ID(),
                    MessageType.Msg_ReceiveBall, receiver.Pos(),
                );
                player.GetFSM().ChangeState(Wait);
                player.FindSupport();
                return true;
            }
        }
        return false;
    },
};

export const ChaseBall: State<FieldPlayer> = {
    name: 'ChaseBall',
    Enter(player: FieldPlayer): void {
        player.Steering().SeekOn();
    },
    Execute(player: FieldPlayer): void {
        if (player.BallWithinKickingRange()) {
            player.GetFSM().ChangeState(KickBall);
            return;
        }
        if (player.isClosestTeamMemberToBall()) {
            player.Steering().SetTarget(player.Ball()!.Pos());
            return;
        }
        player.GetFSM().ChangeState(ReturnToHomeRegion);
    },
    Exit(player: FieldPlayer): void {
        player.Steering().SeekOff();
    },
    OnMessage(): boolean {
        return false;
    },
};

export const Dribble: State<FieldPlayer> = {
    name: 'Dribble',
    Enter(player: FieldPlayer): void {
        player.Team().SetControllingPlayer(player);
    },
    Execute(player: FieldPlayer): void {
        const dot = player.Team().HomeGoal()!.Facing().Dot(player.Heading());
        if (dot < 0) {
            const direction = player.Heading().clone();
            const angle = (Pi / 4) * -1 * player.Team().HomeGoal()!.Facing().Sign(player.Heading());
            Vec2DRotateAroundOrigin(direction, angle);
            player.Ball()!.Kick(direction, 0.8);
        } else {
            player.Ball()!.Kick(player.Team().HomeGoal()!.Facing(), Prm.MaxDribbleForce);
        }
        player.GetFSM().ChangeState(ChaseBall);
    },
    Exit(_player: FieldPlayer): void {
    },
    OnMessage(): boolean {
        return false;
    },
};

export const ReturnToHomeRegion: State<FieldPlayer> = {
    name: 'ReturnToHomeRegion',
    Enter(player: FieldPlayer): void {
        player.Steering().ArriveOn();
        if (!player.HomeRegion()!.Inside(player.Steering().Target(), RegionModifier.halfsize)) {
            player.Steering().SetTarget(player.HomeRegion()!.Center());
        }
    },
    Execute(player: FieldPlayer): void {
        if (player.Pitch()!.GameOn()) {
            if (player.isClosestTeamMemberToBall()
                && player.Team().Receiver() == null
                && !player.Pitch()!.GoalKeeperHasBall()) {
                player.GetFSM().ChangeState(ChaseBall);
                return;
            }
        }
        if (player.Pitch()!.GameOn() && player.HomeRegion()!.Inside(player.Pos(), RegionModifier.halfsize)) {
            player.Steering().SetTarget(player.Pos());
            player.GetFSM().ChangeState(Wait);
        } else if (!player.Pitch()!.GameOn() && player.AtTarget()) {
            player.GetFSM().ChangeState(Wait);
        }
    },
    Exit(player: FieldPlayer): void {
        player.Steering().ArriveOff();
    },
    OnMessage(): boolean {
        return false;
    },
};

export const Wait: State<FieldPlayer> = {
    name: 'Wait',
    Enter(player: FieldPlayer): void {
        if (!player.Pitch()!.GameOn()) {
            player.Steering().SetTarget(player.HomeRegion()!.Center());
        }
    },
    Execute(player: FieldPlayer): void {
        if (!player.AtTarget()) {
            player.Steering().ArriveOn();
            return;
        }
        player.Steering().ArriveOff();
        player.SetVelocity(new Vector2D(0, 0));
        player.TrackBall();

        if (player.Team().InControl() && !player.isControllingPlayer() && player.isAheadOfAttacker()) {
            player.Team().RequestPass(player);
            return;
        }
        if (player.Pitch()!.GameOn()) {
            if (player.isClosestTeamMemberToBall()
                && player.Team().Receiver() == null
                && !player.Pitch()!.GoalKeeperHasBall()) {
                player.GetFSM().ChangeState(ChaseBall);
            }
        }
    },
    Exit(_player: FieldPlayer): void {
    },
    OnMessage(): boolean {
        return false;
    },
};

export const KickBall: State<FieldPlayer> = {
    name: 'KickBall',
    Enter(player: FieldPlayer): void {
        player.Team().SetControllingPlayer(player);
        if (!player.isReadyForNextKick()) {
            player.GetFSM().ChangeState(ChaseBall);
        }
    },
    Execute(player: FieldPlayer): void {
        const ToBall = player.Ball()!.Pos().sub(player.Pos());
        const dotVal = player.Heading().Dot(Vec2DNormalize(ToBall));

        if (player.Team().Receiver() != null
            || player.Pitch()!.GoalKeeperHasBall()
            || dotVal < 0) {
            player.GetFSM().ChangeState(ChaseBall);
            return;
        }

        let BallTarget = new Vector2D();
        let power = Prm.MaxShootingForce * dotVal;

        if (player.Team().CanShoot(player.Ball()!.Pos(), power, BallTarget)
            || RandFloat() < Prm.ChancePlayerAttemptsPotShot) {
            BallTarget = AddNoiseToKick(player.Ball()!.Pos(), BallTarget);
            const KickDirection = BallTarget.sub(player.Ball()!.Pos());
            player.Ball()!.Kick(KickDirection, power);
            player.GetFSM().ChangeState(Wait);
            player.FindSupport();
            return;
        }

        power = Prm.MaxPassingForce * dotVal;
        const receiverResult = player.Team().FindPass(player, power, Prm.MinPassDist);
        if (player.isThreatened() && receiverResult) {
            BallTarget = AddNoiseToKick(player.Ball()!.Pos(), receiverResult.passTarget);
            const KickDirection = BallTarget.sub(player.Ball()!.Pos());
            player.Ball()!.Kick(KickDirection, power);
            Dispatcher.DispatchMessage(
                SEND_MSG_IMMEDIATELY, player.ID(), receiverResult.receiver.ID(),
                MessageType.Msg_ReceiveBall, BallTarget,
            );
            player.GetFSM().ChangeState(Wait);
            player.FindSupport();
            return;
        }
        player.FindSupport();
        player.GetFSM().ChangeState(Dribble);
    },
    Exit(_player: FieldPlayer): void {
    },
    OnMessage(): boolean {
        return false;
    },
};

export const ReceiveBall: State<FieldPlayer> = {
    name: 'ReceiveBall',
    Enter(player: FieldPlayer): void {
        player.Team().SetReceiver(player);
        player.Team().SetControllingPlayer(player);
        const PassThreatRadius = 70.0;
        if ((player.InHotRegion()
                || RandFloat() < Prm.ChanceOfUsingArriveTypeReceiveBehavior)
            && !player.Team().isOpponentWithinRadius(player.Pos(), PassThreatRadius)) {
            player.Steering().ArriveOn();
        } else {
            player.Steering().PursuitOn();
        }
    },
    Execute(player: FieldPlayer): void {
        if (player.BallWithinReceivingRange() || !player.Team().InControl()) {
            player.GetFSM().ChangeState(ChaseBall);
            return;
        }
        if (player.Steering().PursuitIsOn()) {
            player.Steering().SetTarget(player.Ball()!.Pos());
        }
        if (player.AtTarget()) {
            player.Steering().ArriveOff();
            player.Steering().PursuitOff();
            player.TrackBall();
            player.SetVelocity(new Vector2D(0, 0));
        }
    },
    Exit(player: FieldPlayer): void {
        player.Steering().ArriveOff();
        player.Steering().PursuitOff();
        player.Team().SetReceiver(null);
    },
    OnMessage(): boolean {
        return false;
    },
};

export const SupportAttacker: State<FieldPlayer> = {
    name: 'SupportAttacker',
    Enter(player: FieldPlayer): void {
        player.Steering().ArriveOn();
        player.Steering().SetTarget(player.Team().GetSupportSpot());
    },
    Execute(player: FieldPlayer): void {
        if (!player.Team().InControl()) {
            player.GetFSM().ChangeState(ReturnToHomeRegion);
            return;
        }
        const spot = player.Team().GetSupportSpot();
        const curTarget = player.Steering().Target();
        if (spot.x !== curTarget.x || spot.y !== curTarget.y) {
            player.Steering().SetTarget(spot);
            player.Steering().ArriveOn();
        }
        if (player.Team().CanShoot(player.Pos(), Prm.MaxShootingForce)) {
            player.Team().RequestPass(player);
        }
        if (player.AtTarget()) {
            player.Steering().ArriveOff();
            player.TrackBall();
            player.SetVelocity(new Vector2D(0, 0));
            if (!player.isThreatened()) {
                player.Team().RequestPass(player);
            }
        }
    },
    Exit(player: FieldPlayer): void {
        player.Team().SetSupportingPlayer(null);
        player.Steering().ArriveOff();
    },
    OnMessage(): boolean {
        return false;
    },
};

/************************************************************************************
 * FileName: GoalKeeperStates.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:13:46
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {State} from '../common/fsm/State';
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {Telegram} from '../common/messaging/Telegram';
import {Dispatcher, SEND_MSG_IMMEDIATELY} from '../common/messaging/MessageDispatcher';
import {Prm} from './SoccerParams';
import {MessageType} from './SoccerMessages';
import type {GoalKeeper} from './GoalKeeper';

/** Port of GoalKeeperStates.h / GoalKeeperStates.cpp */

export const GlobalKeeperState: State<GoalKeeper> = {
    name: 'GlobalKeeperState',
    Enter(_keeper: GoalKeeper): void {
    },
    Execute(_keeper: GoalKeeper): void {
    },
    Exit(_keeper: GoalKeeper): void {
    },
    OnMessage(keeper: GoalKeeper, telegram: Telegram): boolean {
        switch (telegram.Msg) {
            case MessageType.Msg_GoHome:
                keeper.SetDefaultHomeRegion();
                keeper.GetFSM().ChangeState(ReturnHome);
                break;
            case MessageType.Msg_ReceiveBall:
                keeper.GetFSM().ChangeState(InterceptBall);
                break;
        }
        return false;
    },
};

export const TendGoal: State<GoalKeeper> = {
    name: 'TendGoal',
    Enter(keeper: GoalKeeper): void {
        keeper.Steering().InterposeOn(Prm.GoalKeeperTendingDistance);
        keeper.Steering().SetTarget(keeper.GetRearInterposeTarget());
    },
    Execute(keeper: GoalKeeper): void {
        keeper.Steering().SetTarget(keeper.GetRearInterposeTarget());
        if (keeper.BallWithinKeeperRange()) {
            keeper.Ball()!.Trap();
            keeper.Pitch()!.SetGoalKeeperHasBall(true);
            keeper.GetFSM().ChangeState(PutBallBackInPlay);
            return;
        }
        if (keeper.BallWithinRangeForIntercept() && !keeper.Team().InControl()) {
            keeper.GetFSM().ChangeState(InterceptBall);
        }
        if (keeper.TooFarFromGoalMouth() && keeper.Team().InControl()) {
            keeper.GetFSM().ChangeState(ReturnHome);
        }
    },
    Exit(keeper: GoalKeeper): void {
        keeper.Steering().InterposeOff();
    },
    OnMessage(): boolean {
        return false;
    },
};

export const InterceptBall: State<GoalKeeper> = {
    name: 'InterceptBall',
    Enter(keeper: GoalKeeper): void {
        keeper.Steering().PursuitOn();
    },
    Execute(keeper: GoalKeeper): void {
        if (keeper.TooFarFromGoalMouth() && !keeper.isClosestPlayerOnPitchToBall()) {
            keeper.GetFSM().ChangeState(ReturnHome);
            return;
        }
        if (keeper.BallWithinKeeperRange()) {
            keeper.Ball()!.Trap();
            keeper.Pitch()!.SetGoalKeeperHasBall(true);
            keeper.GetFSM().ChangeState(PutBallBackInPlay);
        }
    },
    Exit(keeper: GoalKeeper): void {
        keeper.Steering().PursuitOff();
    },
    OnMessage(): boolean {
        return false;
    },
};

export const ReturnHome: State<GoalKeeper> = {
    name: 'ReturnHome',
    Enter(keeper: GoalKeeper): void {
        keeper.Steering().ArriveOn();
    },
    Execute(keeper: GoalKeeper): void {
        keeper.Steering().SetTarget(keeper.HomeRegion()!.Center());
        if (keeper.InHomeRegion() || !keeper.Team().InControl()) {
            keeper.GetFSM().ChangeState(TendGoal);
        }
    },
    Exit(keeper: GoalKeeper): void {
        keeper.Steering().ArriveOff();
    },
    OnMessage(): boolean {
        return false;
    },
};

export const PutBallBackInPlay: State<GoalKeeper> = {
    name: 'PutBallBackInPlay',
    Enter(keeper: GoalKeeper): void {
        keeper.Team().SetControllingPlayer(keeper);
        keeper.Team().Opponents()!.ReturnAllFieldPlayersToHome();
        keeper.Team().ReturnAllFieldPlayersToHome();
    },
    Execute(keeper: GoalKeeper): void {
        const pass = keeper.Team().FindPass(
            keeper, Prm.MaxPassingForce, Prm.GoalkeeperMinPassDist,
        );
        if (pass) {
            keeper.Ball()!.Kick(
                Vec2DNormalize(pass.passTarget.sub(keeper.Ball()!.Pos())), Prm.MaxPassingForce,
            );
            keeper.Pitch()!.SetGoalKeeperHasBall(false);
            Dispatcher.DispatchMessage(
                SEND_MSG_IMMEDIATELY, keeper.ID(), pass.receiver.ID(),
                MessageType.Msg_ReceiveBall, pass.passTarget,
            );
            keeper.GetFSM().ChangeState(TendGoal);
            return;
        }
        keeper.SetVelocity(new Vector2D(0, 0));
    },
    Exit(_keeper: GoalKeeper): void {
    },
    OnMessage(): boolean {
        return false;
    },
};

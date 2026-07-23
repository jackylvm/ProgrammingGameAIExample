/************************************************************************************
 * FileName: MinersWifeOwnedStates.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:46:09
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {State} from '../../common/fsm/State';
import {Telegram} from '../../common/messaging/Telegram';
import {MessageDispatcher, NO_ADDITIONAL_INFO} from '../../common/messaging/MessageDispatcher';
import {CrudeTimer} from '../../common/time/CrudeTimer';
import {RandFloat, RandInt} from '../../common/misc/utils';
import {GameLog} from '../../common/misc/GameLog';
import {MinersWife} from './MinersWife';
import {location_type} from './Locations';
import {EntityId, GetNameOfEntity} from './EntityNames';
import {message_type} from './MessageTypes';

function say(wife: MinersWife, text: string): void {
    GameLog.writeln(`${GetNameOfEntity(wife.ID())}: ${text}`);
}

export class WifesGlobalState implements State<MinersWife> {
    readonly name = 'WifesGlobalState';
    private static _inst: WifesGlobalState;

    static Instance(): WifesGlobalState {
        if (!this._inst) this._inst = new WifesGlobalState();
        return this._inst;
    }

    Enter(_w: MinersWife): void {
    }

    Execute(wife: MinersWife): void {
        if (RandFloat() < 0.1 && !wife.GetFSM().isInState(VisitBathroom.Instance())) {
            wife.GetFSM().ChangeState(VisitBathroom.Instance());
        }
    }

    Exit(_w: MinersWife): void {
    }

    OnMessage(wife: MinersWife, msg: Telegram): boolean {
        if (msg.Msg === message_type.Msg_HiHoneyImHome) {
            GameLog.writeln(
                `Message handled by ${GetNameOfEntity(wife.ID())} at time: ` +
                `${CrudeTimer.Instance().GetCurrentTime().toFixed(2)}`,
            );
            say(wife, 'Hi honey. Let me make you some of mah fine country stew');
            wife.GetFSM().ChangeState(CookStew.Instance());
            return true;
        }
        return false;
    }
}

export class DoHouseWork implements State<MinersWife> {
    readonly name = 'DoHouseWork';
    private static _inst: DoHouseWork;

    static Instance(): DoHouseWork {
        if (!this._inst) this._inst = new DoHouseWork();
        return this._inst;
    }

    Enter(wife: MinersWife): void {
        say(wife, 'Time to do some more housework!');
    }

    Execute(wife: MinersWife): void {
        switch (RandInt(0, 2)) {
            case 0:
                say(wife, "Moppin' the floor");
                break;
            case 1:
                say(wife, "Washin' the dishes");
                break;
            case 2:
                say(wife, "Makin' the bed");
                break;
        }
    }

    Exit(_w: MinersWife): void {
    }

    OnMessage(_w: MinersWife, _m: Telegram): boolean {
        return false;
    }
}

export class VisitBathroom implements State<MinersWife> {
    readonly name = 'VisitBathroom';
    private static _inst: VisitBathroom;

    static Instance(): VisitBathroom {
        if (!this._inst) this._inst = new VisitBathroom();
        return this._inst;
    }

    Enter(wife: MinersWife): void {
        say(wife, "Walkin' to the can. Need to powda mah pretty li'lle nose");
        wife.ChangeLocation(location_type.shack);
    }

    Execute(wife: MinersWife): void {
        say(wife, 'Ahhhhhh! Sweet relief!');
        wife.GetFSM().RevertToPreviousState();
    }

    Exit(wife: MinersWife): void {
        say(wife, "Leavin' the Jon");
    }

    OnMessage(_w: MinersWife, _m: Telegram): boolean {
        return false;
    }
}

export class CookStew implements State<MinersWife> {
    readonly name = 'CookStew';
    private static _inst: CookStew;

    static Instance(): CookStew {
        if (!this._inst) this._inst = new CookStew();
        return this._inst;
    }

    Enter(wife: MinersWife): void {
        if (!wife.Cooking()) {
            say(wife, 'Putting the stew in the oven');
            MessageDispatcher.Instance().DispatchMessage(
                1.5,
                wife.ID(),
                wife.ID(),
                message_type.Msg_StewReady,
                NO_ADDITIONAL_INFO,
            );
            wife.SetCooking(true);
        }
    }

    Execute(wife: MinersWife): void {
        say(wife, "Fussin' over food");
    }

    Exit(wife: MinersWife): void {
        say(wife, "Puttin' the stew on the table");
    }

    OnMessage(wife: MinersWife, msg: Telegram): boolean {
        if (msg.Msg === message_type.Msg_StewReady) {
            GameLog.writeln(
                `Message handled by ${GetNameOfEntity(wife.ID())} at time: ` +
                `${CrudeTimer.Instance().GetCurrentTime().toFixed(2)}`,
            );
            say(wife, 'StewReady! Lets eat');
            wife.SetCooking(false);
            MessageDispatcher.Instance().DispatchMessage(
                0,
                wife.ID(),
                EntityId.ent_Miner_Bob,
                message_type.Msg_StewReady,
                NO_ADDITIONAL_INFO,
            );
            wife.GetFSM().ChangeState(DoHouseWork.Instance());
            return true;
        }
        return false;
    }
}

/************************************************************************************
 * FileName: MinerOwnedStates.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:45:33
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {State} from '../../common/fsm/State';
import {Telegram} from '../../common/messaging/Telegram';
import {MessageDispatcher, NO_ADDITIONAL_INFO, SEND_MSG_IMMEDIATELY} from '../../common/messaging/MessageDispatcher';
import {CrudeTimer} from '../../common/time/CrudeTimer';
import {GameLog} from '../../common/misc/GameLog';
import {ComfortLevel, Miner} from './Miner';
import {location_type} from './Locations';
import {EntityId, GetNameOfEntity} from './EntityNames';
import {message_type} from './MessageTypes';

function say(miner: Miner, text: string): void {
    GameLog.writeln(`${GetNameOfEntity(miner.ID())}: ${text}`);
}

export class EnterMineAndDigForNugget implements State<Miner> {
    readonly name = 'EnterMineAndDigForNugget';
    private static _inst: EnterMineAndDigForNugget;

    static Instance(): EnterMineAndDigForNugget {
        if (!this._inst) this._inst = new EnterMineAndDigForNugget();
        return this._inst;
    }

    Enter(pMiner: Miner): void {
        if (pMiner.Location() !== location_type.goldmine) {
            say(pMiner, "Walkin' to the goldmine");
            pMiner.ChangeLocation(location_type.goldmine);
        }
    }

    Execute(pMiner: Miner): void {
        pMiner.AddToGoldCarried(1);
        pMiner.IncreaseFatigue();
        say(pMiner, "Pickin' up a nugget");
        if (pMiner.PocketsFull()) {
            pMiner.GetFSM().ChangeState(VisitBankAndDepositGold.Instance());
        }
        if (pMiner.Thirsty()) {
            pMiner.GetFSM().ChangeState(QuenchThirst.Instance());
        }
    }

    Exit(pMiner: Miner): void {
        say(pMiner, "Ah'm leavin' the goldmine with mah pockets full o' sweet gold");
    }

    OnMessage(_e: Miner, _m: Telegram): boolean {
        return false;
    }
}

export class VisitBankAndDepositGold implements State<Miner> {
    readonly name = 'VisitBankAndDepositGold';
    private static _inst: VisitBankAndDepositGold;

    static Instance(): VisitBankAndDepositGold {
        if (!this._inst) this._inst = new VisitBankAndDepositGold();
        return this._inst;
    }

    Enter(pMiner: Miner): void {
        if (pMiner.Location() !== location_type.bank) {
            say(pMiner, 'Goin\' to the bank. Yes siree');
            pMiner.ChangeLocation(location_type.bank);
        }
    }

    Execute(pMiner: Miner): void {
        pMiner.AddToWealth(pMiner.GoldCarried());
        pMiner.SetGoldCarried(0);
        say(pMiner, `Depositing gold. Total savings now: ${pMiner.Wealth()}`);
        if (pMiner.Wealth() >= ComfortLevel) {
            say(pMiner, "WooHoo! Rich enough for now. Back home to mah li'lle lady");
            pMiner.GetFSM().ChangeState(GoHomeAndSleepTilRested.Instance());
        } else {
            pMiner.GetFSM().ChangeState(EnterMineAndDigForNugget.Instance());
        }
    }

    Exit(pMiner: Miner): void {
        say(pMiner, "Leavin' the bank");
    }

    OnMessage(_e: Miner, _m: Telegram): boolean {
        return false;
    }
}

export class GoHomeAndSleepTilRested implements State<Miner> {
    readonly name = 'GoHomeAndSleepTilRested';
    private static _inst: GoHomeAndSleepTilRested;

    static Instance(): GoHomeAndSleepTilRested {
        if (!this._inst) this._inst = new GoHomeAndSleepTilRested();
        return this._inst;
    }

    Enter(pMiner: Miner): void {
        if (pMiner.Location() !== location_type.shack) {
            say(pMiner, "Walkin' home");
            pMiner.ChangeLocation(location_type.shack);
            if (pMiner.messagingEnabled) {
                MessageDispatcher.Instance().DispatchMessage(
                    SEND_MSG_IMMEDIATELY,
                    pMiner.ID(),
                    EntityId.ent_Elsa,
                    message_type.Msg_HiHoneyImHome,
                    NO_ADDITIONAL_INFO,
                );
            }
        }
    }

    Execute(pMiner: Miner): void {
        if (!pMiner.Fatigued()) {
            say(pMiner, 'All mah fatigue has drained away. Time to find more gold!');
            pMiner.GetFSM().ChangeState(EnterMineAndDigForNugget.Instance());
        } else {
            pMiner.DecreaseFatigue();
            say(pMiner, 'ZZZZ... ');
        }
    }

    Exit(_pMiner: Miner): void {
    }

    OnMessage(pMiner: Miner, msg: Telegram): boolean {
        if (msg.Msg === message_type.Msg_StewReady) {
            GameLog.writeln(
                `Message handled by ${GetNameOfEntity(pMiner.ID())} at time: ` +
                `${CrudeTimer.Instance().GetCurrentTime().toFixed(2)}`,
            );
            say(pMiner, "Okay Hun, ahm a comin'!");
            pMiner.GetFSM().ChangeState(EatStew.Instance());
            return true;
        }
        return false;
    }
}

export class QuenchThirst implements State<Miner> {
    readonly name = 'QuenchThirst';
    private static _inst: QuenchThirst;

    static Instance(): QuenchThirst {
        if (!this._inst) this._inst = new QuenchThirst();
        return this._inst;
    }

    Enter(pMiner: Miner): void {
        if (pMiner.Location() !== location_type.saloon) {
            pMiner.ChangeLocation(location_type.saloon);
            say(pMiner, 'Boy, ah sure is thusty! Walking to the saloon');
        }
    }

    Execute(pMiner: Miner): void {
        pMiner.BuyAndDrinkAWhiskey();
        say(pMiner, "That's mighty fine sippin' liquer");
        pMiner.GetFSM().ChangeState(EnterMineAndDigForNugget.Instance());
    }

    Exit(pMiner: Miner): void {
        say(pMiner, "Leaving the saloon, feelin' good");
    }

    OnMessage(_e: Miner, _m: Telegram): boolean {
        return false;
    }
}

export class EatStew implements State<Miner> {
    readonly name = 'EatStew';
    private static _inst: EatStew;

    static Instance(): EatStew {
        if (!this._inst) this._inst = new EatStew();
        return this._inst;
    }

    Enter(pMiner: Miner): void {
        say(pMiner, 'Smells Reaaal goood Elsa!');
    }

    Execute(pMiner: Miner): void {
        say(pMiner, 'Tastes real good too!');
        pMiner.GetFSM().RevertToPreviousState();
    }

    Exit(pMiner: Miner): void {
        say(pMiner, "Thankya li'lle lady. Ah better get back to whatever ah wuz doin'");
    }

    OnMessage(_e: Miner, _m: Telegram): boolean {
        return false;
    }
}

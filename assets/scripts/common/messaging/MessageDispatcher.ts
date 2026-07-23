/************************************************************************************
 * FileName: MessageDispatcher.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:27:12
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {BaseGameEntity} from '../game/BaseGameEntity';
import {EntityManager} from '../game/EntityManager';
import {Telegram} from './Telegram';
import {CrudeTimer} from '../time/CrudeTimer';

export const SEND_MSG_IMMEDIATELY = 0.0;
export const NO_ADDITIONAL_INFO = null;
export const SENDER_ID_IRRELEVANT = -1;

type LogFn = (s: string) => void;

/** Port of WestWorld MessageDispatcher (uses CrudeTimer seconds) */
export class MessageDispatcher {
    private static _inst: MessageDispatcher | null = null;
    private priorityQ: Telegram[] = [];
    private logFn: LogFn | null = null;

    static Instance(): MessageDispatcher {
        if (!MessageDispatcher._inst) MessageDispatcher._inst = new MessageDispatcher();
        return MessageDispatcher._inst;
    }

    SetLogger(fn: LogFn | null): void {
        this.logFn = fn;
    }

    private log(s: string): void {
        this.logFn?.(s);
    }

    Reset(): void {
        this.priorityQ = [];
    }

    private Discharge(receiver: BaseGameEntity, telegram: Telegram): void {
        if (!receiver.HandleMessage(telegram)) {
            this.log('Message not handled');
        }
    }

    DispatchMessage(
        delay: number,
        sender: number,
        receiver: number,
        msg: number,
        ExtraInfo: unknown = null,
    ): void {
        const pReceiver = EntityManager.Instance().GetEntityFromID(receiver);
        if (!pReceiver) {
            this.log(`\nWarning! No Receiver with ID of ${receiver} found`);
            return;
        }

        const telegram = new Telegram(0, sender, receiver, msg, ExtraInfo);
        const clock = CrudeTimer.Instance();

        if (delay <= 0) {
            this.log(
                `\nInstant telegram at t=${clock.GetCurrentTime().toFixed(2)} ` +
                `from ${sender} to ${receiver} msg=${msg}`,
            );
            this.Discharge(pReceiver, telegram);
        } else {
            telegram.DispatchTime = clock.GetCurrentTime() + delay;
            this.priorityQ.push(telegram);
            this.priorityQ.sort((a, b) => a.DispatchTime - b.DispatchTime);
            this.log(
                `\nDelayed telegram from ${sender} for ${receiver} ` +
                `at t=${clock.GetCurrentTime().toFixed(2)} msg=${msg}`,
            );
        }
    }

    DispatchDelayedMessages(): void {
        const CurrentTime = CrudeTimer.Instance().GetCurrentTime();
        while (
            this.priorityQ.length > 0
            && this.priorityQ[0].DispatchTime < CurrentTime
            && this.priorityQ[0].DispatchTime > 0
            ) {
            const telegram = this.priorityQ.shift()!;
            const pReceiver = EntityManager.Instance().GetEntityFromID(telegram.Receiver);
            if (pReceiver) {
                this.log(`\nQueued telegram to ${telegram.Receiver} msg=${telegram.Msg}`);
                this.Discharge(pReceiver, telegram);
            }
        }
    }
}

/** C++ `#define Dispatcher MessageDispatcher::Instance()` — use as `Dispatcher.DispatchMessage(...)` */
export const Dispatcher = {
    DispatchMessage(
        delay: number,
        sender: number,
        receiver: number,
        msg: number,
        ExtraInfo: unknown = null,
    ): void {
        MessageDispatcher.Instance().DispatchMessage(delay, sender, receiver, msg, ExtraInfo);
    },
    DispatchDelayedMessages(): void {
        MessageDispatcher.Instance().DispatchDelayedMessages();
    },
    Reset(): void {
        MessageDispatcher.Instance().Reset();
    },
    SetLogger(fn: LogFn | null): void {
        MessageDispatcher.Instance().SetLogger(fn);
    },
};

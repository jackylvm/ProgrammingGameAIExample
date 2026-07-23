/************************************************************************************
 * FileName: Telegram.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:27:21
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of Common/Messaging/Telegram.h */

export class Telegram {
    Sender = -1;
    Receiver = -1;
    Msg = -1;
    DispatchTime = -1;
    ExtraInfo: unknown = null;

    constructor(time = -1, sender = -1, receiver = -1, msg = -1, info: unknown = null) {
        this.DispatchTime = time;
        this.Sender = sender;
        this.Receiver = receiver;
        this.Msg = msg;
        this.ExtraInfo = info;
    }
}

export const SmallestDelay = 0.25;

export function telegramLess(a: Telegram, b: Telegram): boolean {
    if (Math.abs(a.DispatchTime - b.DispatchTime) < SmallestDelay
        && a.Sender === b.Sender
        && a.Receiver === b.Receiver
        && a.Msg === b.Msg) {
        return false;
    }
    return a.DispatchTime < b.DispatchTime;
}

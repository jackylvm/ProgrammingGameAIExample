/************************************************************************************
 * FileName: State.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:24:16
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Telegram} from '../messaging/Telegram';

/** Port of Common/FSM/State.h */
export interface State<T> {
    Enter(entity: T): void;

    Execute(entity: T): void;

    Exit(entity: T): void;

    OnMessage(entity: T, msg: Telegram): boolean;

    readonly name: string;
}

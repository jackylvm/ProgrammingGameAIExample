/************************************************************************************
 * FileName: StateMachine.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:24:25
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {State} from './State';
import {Telegram} from '../messaging/Telegram';

/** Port of Common/FSM/StateMachine.h */
export class StateMachine<T> {
    private owner: T;
    private currentState: State<T> | null = null;
    private previousState: State<T> | null = null;
    private globalState: State<T> | null = null;

    constructor(owner: T) {
        this.owner = owner;
    }

    SetCurrentState(s: State<T> | null): void {
        this.currentState = s;
    }

    SetGlobalState(s: State<T> | null): void {
        this.globalState = s;
    }

    SetPreviousState(s: State<T> | null): void {
        this.previousState = s;
    }

    Update(): void {
        this.globalState?.Execute(this.owner);
        this.currentState?.Execute(this.owner);
    }

    HandleMessage(msg: Telegram): boolean {
        if (this.currentState && this.currentState.OnMessage(this.owner, msg)) {
            return true;
        }
        if (this.globalState && this.globalState.OnMessage(this.owner, msg)) {
            return true;
        }
        return false;
    }

    ChangeState(pNewState: State<T>): void {
        this.previousState = this.currentState;
        this.currentState?.Exit(this.owner);
        this.currentState = pNewState;
        this.currentState.Enter(this.owner);
    }

    RevertToPreviousState(): void {
        if (this.previousState) {
            this.ChangeState(this.previousState);
        }
    }

    isInState(st: State<T>): boolean {
        return this.currentState === st;
    }

    CurrentState(): State<T> | null {
        return this.currentState;
    }

    GlobalState(): State<T> | null {
        return this.globalState;
    }

    PreviousState(): State<T> | null {
        return this.previousState;
    }

    GetNameOfCurrentState(): string {
        return this.currentState?.name ?? 'None';
    }
}

/************************************************************************************
 * FileName: Miner.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:45:08
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/

import {BaseGameEntity} from '../../common/game/BaseGameEntity';
import {StateMachine} from '../../common/fsm/StateMachine';
import {Telegram} from '../../common/messaging/Telegram';
import {location_type} from './Locations';

export const ComfortLevel = 5;
export const MaxNuggets = 3;
export const ThirstLevel = 5;
export const TirednessThreshold = 5;

export class Miner extends BaseGameEntity {
    private stateMachine: StateMachine<Miner>;
    private location: location_type = location_type.shack;
    private iGoldCarried = 0;
    private iMoneyInBank = 0;
    private iThirst = 0;
    private iFatigue = 0;
    /** When false, skip messaging (Basic / WithWife modes) */
    messagingEnabled = false;

    constructor(id: number) {
        super(id);
        this.stateMachine = new StateMachine<Miner>(this);
    }

    override Update(): void {
        this.iThirst += 1;
        this.stateMachine.Update();
    }

    override HandleMessage(msg: Telegram): boolean {
        return this.stateMachine.HandleMessage(msg);
    }

    GetFSM(): StateMachine<Miner> {
        return this.stateMachine;
    }

    Location(): location_type {
        return this.location;
    }

    ChangeLocation(loc: location_type): void {
        this.location = loc;
    }

    GoldCarried(): number {
        return this.iGoldCarried;
    }

    SetGoldCarried(val: number): void {
        this.iGoldCarried = val;
    }

    AddToGoldCarried(val: number): void {
        this.iGoldCarried += val;
        if (this.iGoldCarried < 0) this.iGoldCarried = 0;
    }

    PocketsFull(): boolean {
        return this.iGoldCarried >= MaxNuggets;
    }

    Fatigued(): boolean {
        return this.iFatigue > TirednessThreshold;
    }

    DecreaseFatigue(): void {
        this.iFatigue -= 1;
    }

    IncreaseFatigue(): void {
        this.iFatigue += 1;
    }

    Wealth(): number {
        return this.iMoneyInBank;
    }

    SetWealth(val: number): void {
        this.iMoneyInBank = val;
    }

    AddToWealth(val: number): void {
        this.iMoneyInBank += val;
        if (this.iMoneyInBank < 0) this.iMoneyInBank = 0;
    }

    Thirsty(): boolean {
        return this.iThirst >= ThirstLevel;
    }

    BuyAndDrinkAWhiskey(): void {
        this.iThirst = 0;
        this.iMoneyInBank -= 2;
    }
}

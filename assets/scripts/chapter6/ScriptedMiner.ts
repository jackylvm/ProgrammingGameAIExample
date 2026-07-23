/************************************************************************************
 * FileName: ScriptedMiner.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:17:00
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {ScriptedStateMachine} from '../common/fsm/ScriptedStateMachine';
import {FsmDefinition, ScriptBindingMap} from '../common/fsm/ScriptTypes';
import {ScriptLoc, TirednessThreshold} from './constants';

/** Port of Ch6 ScriptedStateMachine Miner — gold/fatigue only, logic in JSON */
export class ScriptedMiner {
    private name: string;
    private goldCarried = 0;
    private fatigue = 0;
    private location: string = ScriptLoc.shack;
    private fsm: ScriptedStateMachine<ScriptedMiner>;

    constructor(name: string, definition: FsmDefinition) {
        this.name = name;
        this.fsm = new ScriptedStateMachine(
            this,
            definition,
            this.createBindings(),
            (loc) => {
                this.location = loc;
            },
        );
        this.fsm.SetCurrentState(definition.initialState);
    }

    private createBindings(): ScriptBindingMap {
        return {
            Name: () => this.name,
            GoldCarried: () => this.goldCarried,
            Fatigued: () => this.Fatigued(),
            IncreaseFatigue: () => this.IncreaseFatigue(),
            DecreaseFatigue: () => this.DecreaseFatigue(),
            AddToGoldCarried: (n: unknown) => this.AddToGoldCarried(Number(n)),
            SetGoldCarried: (n: unknown) => {
                this.goldCarried = Number(n);
            },
        };
    }

    Update(): void {
        this.fsm.Update();
    }

    GetFSM(): ScriptedStateMachine<ScriptedMiner> {
        return this.fsm;
    }

    Name(): string {
        return this.name;
    }

    GoldCarried(): number {
        return this.goldCarried;
    }

    Fatigue(): number {
        return this.fatigue;
    }

    Location(): string {
        return this.location;
    }

    AddToGoldCarried(val: number): void {
        this.goldCarried += val;
        if (this.goldCarried < 0) this.goldCarried = 0;
    }

    Fatigued(): boolean {
        return this.fatigue > TirednessThreshold;
    }

    IncreaseFatigue(): void {
        this.fatigue += 1;
    }

    DecreaseFatigue(): void {
        this.fatigue -= 1;
    }

    ReloadScript(definition: FsmDefinition): void {
        this.goldCarried = 0;
        this.fatigue = 0;
        this.location = ScriptLoc.shack;
        this.fsm.SetDefinition(definition);
        this.fsm.SetCurrentState(definition.initialState);
    }
}

/************************************************************************************
 * FileName: ScriptedStateMachine.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:23:56
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {ScriptActionExecutor} from './ScriptActionExecutor';
import {FsmDefinition, ScriptBindingMap} from './ScriptTypes';

/**
 * Port of ScriptedStateMachine.h — states come from JSON instead of Lua tables.
 * Engine only dispatches Enter/Execute/Exit; logic lives in the script definition.
 */
export class ScriptedStateMachine<T> {
    private definition: FsmDefinition;
    private currentStateId = '';
    private executor: ScriptActionExecutor;

    constructor(
        _owner: T,
        definition: FsmDefinition,
        bindings: ScriptBindingMap,
        onLocation?: (loc: string) => void,
    ) {
        this.definition = definition;
        this.executor = new ScriptActionExecutor(
            {
                ...bindings,
                ChangeState: (id: unknown) => this.ChangeState(String(id)),
            },
            (id) => this.ChangeState(id),
            onLocation,
        );
    }

    SetDefinition(definition: FsmDefinition): void {
        this.definition = definition;
    }

    SetCurrentState(stateId: string): void {
        this.currentStateId = stateId;
        const def = this.definition.states[stateId];
        if (def?.location) {
            this.executor.runPhase({enter: [{setLocation: def.location}]}, 'enter');
        }
        this.executor.runPhase(def, 'enter');
    }

    Update(): void {
        if (!this.currentStateId) return;
        this.executor.runPhase(this.definition.states[this.currentStateId], 'execute');
    }

    ChangeState(newStateId: string): void {
        const prev = this.definition.states[this.currentStateId];
        this.executor.runPhase(prev, 'exit');
        this.currentStateId = newStateId;
        const next = this.definition.states[newStateId];
        if (next?.location) {
            this.executor.runPhase({enter: [{setLocation: next.location}]}, 'enter');
        }
        this.executor.runPhase(next, 'enter');
    }

    CurrentStateId(): string {
        return this.currentStateId;
    }

    GetNameOfCurrentState(): string {
        return this.currentStateId || 'None';
    }
}

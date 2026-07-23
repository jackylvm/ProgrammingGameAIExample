/************************************************************************************
 * FileName: ScriptActionExecutor.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:22:55
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {GameLog} from '../misc/GameLog';
import {ScriptAction, ScriptBindingMap, ScriptCondition, ScriptStateDef} from './ScriptTypes';

/** Executes declarative script actions (replaces calling Lua Enter/Execute/Exit functions) */
export class ScriptActionExecutor {
    constructor(
        private bindings: ScriptBindingMap,
        private changeState: (stateId: string) => void,
        private onLocation?: (loc: string) => void,
    ) {
    }

    runPhase(def: ScriptStateDef | undefined, phase: 'enter' | 'execute' | 'exit'): void {
        const actions = def?.[phase];
        if (!actions) return;
        this.runActions(actions);
    }

    private runActions(actions: ScriptAction[]): void {
        for (const action of actions) {
            this.runOne(action);
        }
    }

    private runOne(action: ScriptAction): void {
        if ('log' in action) {
            GameLog.writeln(this.interpolate(action.log, !!action.interpolate));
            return;
        }
        if ('method' in action && !('if' in action)) {
            this.callMethod(action.method, action.args ?? []);
            return;
        }
        if ('changeState' in action) {
            this.changeState(action.changeState);
            return;
        }
        if ('setLocation' in action && action.setLocation) {
            this.onLocation?.(action.setLocation);
            return;
        }
        if ('if' in action) {
            if (this.evalCondition(action.if)) {
                this.runActions(action.then);
            } else if (action.else) {
                this.runActions(action.else);
            }
        }
    }

    private callMethod(name: string, args: unknown[]): unknown {
        const fn = this.bindings[name];
        if (!fn) {
            GameLog.writeln(`[Script]: Unknown method '${name}'`);
            return undefined;
        }
        return fn(...args);
    }

    private evalCondition(cond: ScriptCondition): boolean {
        if ('method' in cond) {
            return !!this.callMethod(cond.method, cond.args ?? []);
        }
        const left = this.callMethod(cond.compare.left.method, cond.compare.left.args ?? []);
        const right = cond.compare.right;
        switch (cond.compare.op) {
            case '>':
                return Number(left) > Number(right);
            case '>=':
                return Number(left) >= Number(right);
            case '<':
                return Number(left) < Number(right);
            case '<=':
                return Number(left) <= Number(right);
            case '==':
                return left === right;
            case '!=':
                return left !== right;
            default:
                return false;
        }
    }

    private interpolate(template: string, enabled: boolean): string {
        if (!enabled) return template;
        return template.replace(/\{(\w+)\}/g, (_, key: string) => {
            const fn = this.bindings[key];
            if (!fn) return `{${key}}`;
            return String(fn());
        });
    }
}

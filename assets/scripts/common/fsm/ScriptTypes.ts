/************************************************************************************
 * FileName: ScriptTypes.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:24:08
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** JSON-scripted FSM types (Lua StateMachineScript.lua substitute) */

export type ScriptCondition =
    | { method: string; args?: unknown[] }
    | { compare: { left: { method: string; args?: unknown[] }; op: '>' | '>=' | '<' | '<=' | '==' | '!='; right: number | string | boolean } };

export type ScriptAction =
    | { log: string; interpolate?: boolean }
    | { method: string; args?: unknown[] }
    | { changeState: string }
    | { setLocation?: string }
    | { if: ScriptCondition; then: ScriptAction[]; else?: ScriptAction[] };

export interface ScriptStateDef {
    enter?: ScriptAction[];
    execute?: ScriptAction[];
    exit?: ScriptAction[];
    location?: string;
}

export interface FsmDefinition {
    version: number;
    initialState: string;
    states: Record<string, ScriptStateDef>;
}

export type ScriptBindingMap = Record<string, (...args: unknown[]) => unknown>;

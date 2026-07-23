/************************************************************************************
 * FileName: EntityManager.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:24:44
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {BaseGameEntity} from './BaseGameEntity';

/** Port of Common/Game/EntityManager.h — singleton */
export class EntityManager {
    private static _inst: EntityManager | null = null;
    private entityMap = new Map<number, BaseGameEntity>();

    static Instance(): EntityManager {
        if (!EntityManager._inst) EntityManager._inst = new EntityManager();
        return EntityManager._inst;
    }

    RegisterEntity(e: BaseGameEntity): void {
        this.entityMap.set(e.ID(), e);
    }

    GetEntityFromID(id: number): BaseGameEntity | null {
        return this.entityMap.get(id) ?? null;
    }

    RemoveEntity(e: BaseGameEntity): void {
        this.entityMap.delete(e.ID());
    }

    Reset(): void {
        this.entityMap.clear();
    }
}

export const EntityMgr = EntityManager.Instance;

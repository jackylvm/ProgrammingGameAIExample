/************************************************************************************
 * FileName: BaseGameEntity.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:24:34
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../math/Vector2D';
import {Telegram} from '../messaging/Telegram';

/** Port of Common/Game/BaseGameEntity.h */
export class BaseGameEntity {
    static default_entity_type = -1;
    private static nextValidID = 0;

    private id: number;
    private iType = BaseGameEntity.default_entity_type;
    private bTag = false;

    protected vPosition = new Vector2D();
    protected vScale = new Vector2D(1, 1);
    protected dBoundingRadius = 0;

    constructor(id?: number) {
        if (id === undefined || id < 0) {
            this.id = BaseGameEntity.nextValidID++;
        } else {
            this.id = id;
            if (id >= BaseGameEntity.nextValidID) {
                BaseGameEntity.nextValidID = id + 1;
            }
        }
    }

    static GetNextValidID(): number {
        return BaseGameEntity.nextValidID;
    }

    static ResetNextValidID(): void {
        BaseGameEntity.nextValidID = 0;
    }

    Update(_dt?: number): void {
    }

    Render(): void {
    }

    HandleMessage(_msg: Telegram): boolean {
        return false;
    }

    Pos(): Vector2D {
        return this.vPosition;
    }

    SetPos(p: Vector2D): void {
        this.vPosition = p;
    }

    BRadius(): number {
        return this.dBoundingRadius;
    }

    SetBRadius(r: number): void {
        this.dBoundingRadius = r;
    }

    ID(): number {
        return this.id;
    }

    IsTagged(): boolean {
        return this.bTag;
    }

    Tag(): void {
        this.bTag = true;
    }

    UnTag(): void {
        this.bTag = false;
    }

    Scale(): Vector2D {
        return this.vScale;
    }

    SetScale(val: Vector2D | number): void {
        if (typeof val === 'number') {
            this.vScale = new Vector2D(val, val);
        } else {
            this.vScale = val;
        }
    }

    EntityType(): number {
        return this.iType;
    }

    SetEntityType(t: number): void {
        this.iType = t;
    }
}

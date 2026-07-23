/************************************************************************************
 * FileName: MinersWife.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:45:55
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {BaseGameEntity} from '../../common/game/BaseGameEntity';
import {StateMachine} from '../../common/fsm/StateMachine';
import {Telegram} from '../../common/messaging/Telegram';
import {location_type} from './Locations';

export class MinersWife extends BaseGameEntity {
    private stateMachine: StateMachine<MinersWife>;
    private location: location_type = location_type.shack;
    private cooking = false;

    constructor(id: number) {
        super(id);
        this.stateMachine = new StateMachine<MinersWife>(this);
    }

    override Update(): void {
        this.stateMachine.Update();
    }

    override HandleMessage(msg: Telegram): boolean {
        return this.stateMachine.HandleMessage(msg);
    }

    GetFSM(): StateMachine<MinersWife> {
        return this.stateMachine;
    }

    Location(): location_type {
        return this.location;
    }

    ChangeLocation(loc: location_type): void {
        this.location = loc;
    }

    Cooking(): boolean {
        return this.cooking;
    }

    SetCooking(v: boolean): void {
        this.cooking = v;
    }
}

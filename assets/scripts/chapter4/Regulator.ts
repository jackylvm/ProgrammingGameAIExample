/************************************************************************************
 * FileName: Regulator.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:14:10
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {isEqual, RandFloat, RandInRange} from '../common/misc/utils';

/** Port of Common/Time/Regulator.h — uses performance.now() instead of timeGetTime */
export class Regulator {
    private dUpdatePeriod: number;
    private dwNextUpdateTime: number;

    constructor(NumUpdatesPerSecondRqd: number) {
        this.dwNextUpdateTime = performance.now() + RandFloat() * 1000;
        if (NumUpdatesPerSecondRqd > 0) {
            this.dUpdatePeriod = 1000.0 / NumUpdatesPerSecondRqd;
        } else if (isEqual(0.0, NumUpdatesPerSecondRqd)) {
            this.dUpdatePeriod = 0.0;
        } else {
            this.dUpdatePeriod = -1;
        }
    }

    isReady(): boolean {
        if (isEqual(0.0, this.dUpdatePeriod)) return true;
        if (this.dUpdatePeriod < 0) return false;

        const CurrentTime = performance.now();
        const UpdatePeriodVariator = 10.0;

        if (CurrentTime >= this.dwNextUpdateTime) {
            this.dwNextUpdateTime = CurrentTime + this.dUpdatePeriod
                + RandInRange(-UpdatePeriodVariator, UpdatePeriodVariator);
            return true;
        }
        return false;
    }
}

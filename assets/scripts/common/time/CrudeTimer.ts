/************************************************************************************
 * FileName: CrudeTimer.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:28:05
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of Common/Time/CrudeTimer.h — uses performance.now */
export class CrudeTimer {
    private static _inst: CrudeTimer | null = null;
    private startTime: number;

    private constructor() {
        this.startTime = performance.now() * 0.001;
    }

    static Instance(): CrudeTimer {
        if (!CrudeTimer._inst) CrudeTimer._inst = new CrudeTimer();
        return CrudeTimer._inst;
    }

    /** Reset start time (call when starting a demo) */
    Reset(): void {
        this.startTime = performance.now() * 0.001;
    }

    GetCurrentTime(): number {
        return performance.now() * 0.001 - this.startTime;
    }
}

export const Clock = CrudeTimer.Instance;

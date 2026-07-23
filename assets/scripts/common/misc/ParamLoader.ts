/************************************************************************************
 * FileName: ParamLoader.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:27:38
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Load JSON params (replacement for ini ParamLoader) */
export class ParamLoader {
    private data: Record<string, number | string | boolean> = {};

    constructor(obj?: Record<string, unknown>) {
        if (obj) this.loadObject(obj);
    }

    loadObject(obj: Record<string, unknown>): void {
        for (const [k, v] of Object.entries(obj)) {
            if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
                this.data[k] = v;
            }
        }
    }

    getNumber(key: string, fallback = 0): number {
        const v = this.data[key];
        return typeof v === 'number' ? v : fallback;
    }

    getString(key: string, fallback = ''): string {
        const v = this.data[key];
        return typeof v === 'string' ? v : fallback;
    }
}

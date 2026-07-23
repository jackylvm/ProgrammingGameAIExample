/************************************************************************************
 * FileName: GameLog.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:27:31
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Simple shared log buffer for demos (replaces cout) */
export type LogListener = (line: string) => void;

export class GameLog {
    private static listeners: LogListener[] = [];
    private static lines: string[] = [];
    private static maxLines = 200;

    static clear(): void {
        GameLog.lines = [];
        GameLog.emit('');
    }

    static write(text: string): void {
        const parts = text.split('\n');
        for (const p of parts) {
            if (p.length === 0 && parts.length > 1) continue;
            GameLog.lines.push(p);
        }
        while (GameLog.lines.length > GameLog.maxLines) {
            GameLog.lines.shift();
        }
        GameLog.emit(GameLog.lines.join('\n'));
    }

    static writeln(text: string): void {
        GameLog.write(text + '\n');
    }

    static getText(): string {
        return GameLog.lines.join('\n');
    }

    static onUpdate(fn: LogListener): void {
        GameLog.listeners.push(fn);
    }

    static offUpdate(fn: LogListener): void {
        GameLog.listeners = GameLog.listeners.filter((l) => l !== fn);
    }

    private static emit(full: string): void {
        for (const l of GameLog.listeners) l(full);
    }
}

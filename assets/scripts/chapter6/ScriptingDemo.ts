/************************************************************************************
 * FileName: ScriptingDemo.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:17:09
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {_decorator, Color, Component, director, Graphics, JsonAsset, Label, Node, resources, UITransform, Vec3,} from 'cc';
import {GameLog} from '../common/misc/GameLog';
import {FsmDefinition} from '../common/fsm/ScriptTypes';
import {ScriptedMiner} from './ScriptedMiner';
import {ScriptLoc, ScriptLocNames, TirednessThreshold} from './constants';

const {ccclass} = _decorator;

enum DemoMode {
    Scripted = 0,
    Hardcoded = 1,
}

/** Minimal hardcoded FSM for side-by-side teaching (Ch6 simplified miner) */
class HardcodedMiner {
    name = 'Bob';
    gold = 0;
    fatigue = 0;
    location = ScriptLoc.shack;
    private state: 'GoHome' | 'Sleep' | 'GoToMine' = 'GoHome';

    constructor() {
        this.enter();
    }

    private enter(): void {
        if (this.state === 'GoHome') {
            this.location = ScriptLoc.shack;
            GameLog.writeln("[Hardcoded]: Walkin home in the hot n' thusty heat of the desert");
        } else if (this.state === 'Sleep') {
            this.location = ScriptLoc.shack;
            GameLog.writeln(`[Hardcoded]: Miner ${this.name} is dozin off`);
        } else {
            this.location = ScriptLoc.goldmine;
            GameLog.writeln(`[Hardcoded]: Miner ${this.name} enters goldmine`);
        }
    }

    private exit(): void {
        if (this.state === 'GoHome') {
            GameLog.writeln("[Hardcoded]: Puttin' mah boots on n' gettin' ready for a day at the mine");
        } else if (this.state === 'Sleep') {
            GameLog.writeln(`[Hardcoded]: Miner ${this.name} is feelin' mighty refreshed!`);
        } else {
            GameLog.writeln(`[Hardcoded]: Miner ${this.name} exits goldmine`);
        }
    }

    private change(next: 'GoHome' | 'Sleep' | 'GoToMine'): void {
        this.exit();
        this.state = next;
        this.enter();
    }

    Update(): void {
        if (this.state === 'GoHome') {
            GameLog.writeln("[Hardcoded]: Back at the shack. yer siree!");
            if (this.fatigue > TirednessThreshold) this.change('Sleep');
            else this.change('GoToMine');
        } else if (this.state === 'Sleep') {
            if (this.fatigue > TirednessThreshold) {
                GameLog.writeln('[Hardcoded]: ZZZZZZ... ');
                this.fatigue -= 1;
            } else {
                this.change('GoToMine');
            }
        } else {
            this.fatigue += 1;
            this.gold += 2;
            GameLog.writeln(`[Hardcoded]: Miner ${this.name} has got ${this.gold} nuggets`);
            if (this.gold > 4) {
                GameLog.writeln(`[Hardcoded]: Miner ${this.name} decides to go home, with his pockets full of nuggets`);
                this.change('GoHome');
            }
        }
    }

    StateName(): string {
        return `State_${this.state}`;
    }

    Gold(): number {
        return this.gold;
    }

    Fatigue(): number {
        return this.fatigue;
    }

    Location(): string {
        return this.location;
    }
}

@ccclass('ScriptingDemo')
export class ScriptingDemo extends Component {
    private logLabel: Label | null = null;
    private statusLabel: Label | null = null;
    private infoLabel: Label | null = null;
    private paused = false;
    private tickInterval = 0.8;
    private accumulator = 0;
    private mode = DemoMode.Scripted;
    private scripted: ScriptedMiner | null = null;
    private hardcoded: HardcodedMiner | null = null;
    private fsmDef: FsmDefinition | null = null;
    private bobNode: Node | null = null;
    private worldRoot: Node | null = null;
    private built = false;

    private readonly locPos: Record<string, Vec3> = {
        [ScriptLoc.shack]: new Vec3(-280, 40, 0),
        [ScriptLoc.goldmine]: new Vec3(280, 40, 0),
    };

    onLoad(): void {
        resources.load('configs/miner_fsm', JsonAsset, (err, asset) => {
            if (!err && asset?.json) {
                this.fsmDef = asset.json as FsmDefinition;
            }
            this.buildOnce();
        });
    }

    onDestroy(): void {
        GameLog.offUpdate(this.onLog);
    }

    private onLog = (text: string): void => {
        if (this.logLabel) this.logLabel.string = text || ' ';
    };

    private buildOnce(): void {
        if (this.built) return;
        this.built = true;
        this.buildUI();
        GameLog.onUpdate(this.onLog);
        this.resetSim(DemoMode.Scripted);
    }

    update(dt: number): void {
        if (this.paused) return;
        this.accumulator += dt;
        while (this.accumulator >= this.tickInterval) {
            this.accumulator -= this.tickInterval;
            this.stepOnce();
        }
        this.syncVisuals();
    }

    private stepOnce(): void {
        if (this.mode === DemoMode.Scripted) this.scripted?.Update();
        else this.hardcoded?.Update();
        this.refreshStatus();
    }

    private resetSim(mode: DemoMode): void {
        this.mode = mode;
        GameLog.clear();
        this.accumulator = 0;
        this.paused = false;

        this.scripted = null;
        this.hardcoded = null;

        if (mode === DemoMode.Scripted) {
            if (!this.fsmDef) {
                GameLog.writeln('[Script]: Failed to load miner_fsm.json');
                return;
            }
            this.scripted = new ScriptedMiner('Bob', this.fsmDef);
            GameLog.writeln('=== Mode: Scripted (JSON FSM, Lua substitute) ===');
            GameLog.writeln('Script: configs/miner_fsm.json');
        } else {
            this.hardcoded = new HardcodedMiner();
            GameLog.writeln('=== Mode: Hardcoded (TS if/else FSM) ===');
            GameLog.writeln('Same 3 states as Ch6, but logic compiled in TypeScript');
        }

        this.ensureBob();
        this.refreshStatus();
        this.syncVisuals();
        this.refreshInfo();
    }

    private reloadJson(): void {
        resources.load('configs/miner_fsm', JsonAsset, (err, asset) => {
            if (err || !asset?.json) {
                GameLog.writeln('[Script]: Reload failed');
                return;
            }
            this.fsmDef = asset.json as FsmDefinition;
            if (this.mode === DemoMode.Scripted && this.scripted) {
                this.scripted.ReloadScript(this.fsmDef);
                GameLog.writeln('[Script]: Reloaded miner_fsm.json and reset miner');
                this.refreshStatus();
                this.syncVisuals();
            } else {
                this.resetSim(DemoMode.Scripted);
            }
        });
    }

    private refreshStatus(): void {
        if (!this.statusLabel) return;
        if (this.mode === DemoMode.Scripted && this.scripted) {
            this.statusLabel.string =
                `Bob @ ${ScriptLocNames[this.scripted.Location()] ?? this.scripted.Location()} ` +
                `[${this.scripted.GetFSM().GetNameOfCurrentState()}] ` +
                `gold=${this.scripted.GoldCarried()} fatigue=${this.scripted.Fatigue()}`;
        } else if (this.hardcoded) {
            this.statusLabel.string =
                `Bob @ ${ScriptLocNames[this.hardcoded.Location()] ?? this.hardcoded.Location()} ` +
                `[${this.hardcoded.StateName()}] ` +
                `gold=${this.hardcoded.Gold()} fatigue=${this.hardcoded.Fatigue()}`;
        }
    }

    private refreshInfo(): void {
        if (!this.infoLabel) return;
        if (this.mode === DemoMode.Scripted) {
            this.infoLabel.string =
                'Scripted: states live in JSON (Enter/Execute/Exit actions). ' +
                'Engine only interprets — same idea as Lua tables in the book.';
        } else {
            this.infoLabel.string =
                'Hardcoded: same GoHome / Sleep / GoToMine flow, but branches are TypeScript. ' +
                'Compare logs with Scripted mode.';
        }
    }

    private syncVisuals(): void {
        if (!this.bobNode) return;
        const loc = this.mode === DemoMode.Scripted
            ? this.scripted?.Location()
            : this.hardcoded?.Location();
        if (!loc) return;
        const p = this.locPos[loc] ?? this.locPos[ScriptLoc.shack];
        this.bobNode.setPosition(p);
    }

    private ensureBob(): void {
        if (!this.worldRoot) return;
        if (!this.bobNode) {
            this.bobNode = new Node('Bob');
            this.worldRoot.addChild(this.bobNode);
            const g = this.bobNode.addComponent(Graphics);
            g.fillColor = new Color(80, 160, 255);
            g.circle(0, 0, 18);
            g.fill();
            const ln = new Node('L');
            this.bobNode.addChild(ln);
            ln.setPosition(0, 28, 0);
            const lb = ln.addComponent(Label);
            lb.string = 'Bob';
            lb.fontSize = 16;
            lb.color = Color.WHITE;
            ln.getComponent(UITransform)!.setContentSize(80, 24);
        }
    }

    private buildUI(): void {
        const canvas = this.node.parent ?? this.node;

        this.worldRoot = new Node('World');
        canvas.addChild(this.worldRoot);
        this.worldRoot.setPosition(0, 20, 0);

        for (const loc of [ScriptLoc.shack, ScriptLoc.goldmine]) {
            const spot = new Node(ScriptLocNames[loc]);
            this.worldRoot.addChild(spot);
            spot.setPosition(this.locPos[loc]);
            const g = spot.addComponent(Graphics);
            g.strokeColor = new Color(200, 200, 120);
            g.lineWidth = 2;
            g.rect(-60, -36, 120, 72);
            g.stroke();
            const ln = new Node('L');
            spot.addChild(ln);
            ln.setPosition(0, 48, 0);
            const lb = ln.addComponent(Label);
            lb.string = ScriptLocNames[loc];
            lb.fontSize = 18;
            lb.color = new Color(230, 220, 160);
            ln.getComponent(UITransform)!.setContentSize(140, 24);
        }

        const titleNode = new Node('Title');
        canvas.addChild(titleNode);
        titleNode.setPosition(0, 330, 0);
        const title = titleNode.addComponent(Label);
        title.string = 'Scripted State Machine (Ch6)';
        title.fontSize = 22;
        title.color = Color.WHITE;
        titleNode.getComponent(UITransform)!.setContentSize(700, 30);

        const statusNode = new Node('Status');
        canvas.addChild(statusNode);
        statusNode.setPosition(0, 300, 0);
        this.statusLabel = statusNode.addComponent(Label);
        this.statusLabel.fontSize = 16;
        this.statusLabel.color = Color.WHITE;
        statusNode.getComponent(UITransform)!.setContentSize(1100, 24);

        const infoNode = new Node('Info');
        canvas.addChild(infoNode);
        infoNode.setPosition(0, 270, 0);
        this.infoLabel = infoNode.addComponent(Label);
        this.infoLabel.fontSize = 13;
        this.infoLabel.color = new Color(170, 190, 210);
        infoNode.getComponent(UITransform)!.setContentSize(1100, 24);

        const bar = new Node('Toolbar');
        canvas.addChild(bar);
        bar.setPosition(0, 230, 0);

        const mkBtn = (titleText: string, x: number, cb: () => void) => {
            const n = new Node(titleText);
            bar.addChild(n);
            n.setPosition(x, 0, 0);
            const ut = n.addComponent(UITransform);
            ut.setContentSize(120, 34);
            const g = n.addComponent(Graphics);
            g.fillColor = new Color(60, 90, 140);
            g.roundRect(-60, -17, 120, 34, 6);
            g.fill();
            const t = new Node('T');
            n.addChild(t);
            const lb = t.addComponent(Label);
            lb.string = titleText;
            lb.fontSize = 13;
            lb.color = Color.WHITE;
            t.getComponent(UITransform)!.setContentSize(120, 34);
            n.on(Node.EventType.TOUCH_END, cb, this);
        };

        mkBtn('Scripted', -480, () => this.resetSim(DemoMode.Scripted));
        mkBtn('Hardcoded', -350, () => this.resetSim(DemoMode.Hardcoded));
        mkBtn('ReloadJSON', -210, () => this.reloadJson());
        mkBtn('Pause', -80, () => {
            this.paused = !this.paused;
        });
        mkBtn('Step', 40, () => {
            this.stepOnce();
            this.syncVisuals();
        });
        mkBtn('Faster', 160, () => {
            this.tickInterval = Math.max(0.15, this.tickInterval * 0.7);
        });
        mkBtn('Slower', 280, () => {
            this.tickInterval = Math.min(2.0, this.tickInterval * 1.3);
        });
        mkBtn('Lobby', 420, () => director.loadScene('Lobby'));

        const logPanel = new Node('LogPanel');
        canvas.addChild(logPanel);
        logPanel.setPosition(0, -220, 0);
        const logBg = logPanel.addComponent(Graphics);
        logBg.fillColor = new Color(20, 20, 30, 200);
        logBg.rect(-600, -100, 1200, 200);
        logBg.fill();
        const logNode = new Node('Log');
        logPanel.addChild(logNode);
        this.logLabel = logNode.addComponent(Label);
        this.logLabel.string = ' ';
        this.logLabel.fontSize = 14;
        this.logLabel.lineHeight = 16;
        this.logLabel.overflow = Label.Overflow.CLAMP;
        this.logLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
        this.logLabel.verticalAlign = Label.VerticalAlign.TOP;
        this.logLabel.color = new Color(200, 255, 200);
        logNode.getComponent(UITransform)!.setContentSize(1180, 180);
    }
}

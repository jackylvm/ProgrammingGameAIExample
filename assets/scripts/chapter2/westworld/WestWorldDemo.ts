/************************************************************************************
 * FileName: WestWorldDemo.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:46:28
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {_decorator, Color, Component, director, Graphics, Label, Node, UITransform, Vec3,} from 'cc';
import {BaseGameEntity} from '../../common/game/BaseGameEntity';
import {EntityManager} from '../../common/game/EntityManager';
import {MessageDispatcher} from '../../common/messaging/MessageDispatcher';
import {CrudeTimer} from '../../common/time/CrudeTimer';
import {GameLog} from '../../common/misc/GameLog';
import {Miner} from './Miner';
import {MinersWife} from './MinersWife';
import {EntityId} from './EntityNames';
import {location_type, LocationNames} from './Locations';
import {GoHomeAndSleepTilRested} from './MinerOwnedStates';
import {DoHouseWork, WifesGlobalState} from './MinersWifeOwnedStates';

const {ccclass} = _decorator;

export enum WestWorldMode {
    Basic = 0,
    WithWife = 1,
    Messaging = 2,
}

@ccclass('WestWorldDemo')
export class WestWorldDemo extends Component {
    private logLabel: Label | null = null;
    private statusLabel: Label | null = null;
    private paused = false;
    private tickInterval = 0.8;
    private accumulator = 0;
    private mode = WestWorldMode.Messaging;
    private miner: Miner | null = null;
    private wife: MinersWife | null = null;
    private bobNode: Node | null = null;
    private elsaNode: Node | null = null;
    private worldRoot: Node | null = null;

    private readonly locPos: Record<location_type, Vec3> = {
        [location_type.shack]: new Vec3(-400, 80, 0),
        [location_type.goldmine]: new Vec3(400, 120, 0),
        [location_type.bank]: new Vec3(200, -140, 0),
        [location_type.saloon]: new Vec3(-200, -140, 0),
    };

    onLoad(): void {
        this.buildUI();
        this.resetSim(WestWorldMode.Messaging);
        GameLog.onUpdate(this.onLog);
    }

    onDestroy(): void {
        GameLog.offUpdate(this.onLog);
    }

    private onLog = (text: string): void => {
        if (this.logLabel) this.logLabel.string = text || ' ';
    };

    update(dt: number): void {
        if (this.paused || !this.miner) return;
        this.accumulator += dt;
        while (this.accumulator >= this.tickInterval) {
            this.accumulator -= this.tickInterval;
            this.stepOnce();
        }
        this.syncVisuals();
    }

    private stepOnce(): void {
        this.miner?.Update();
        this.wife?.Update();
        if (this.mode === WestWorldMode.Messaging) {
            MessageDispatcher.Instance().DispatchDelayedMessages();
        }
        this.refreshStatus();
    }

    private resetSim(mode: WestWorldMode): void {
        this.mode = mode;
        BaseGameEntity.ResetNextValidID();
        EntityManager.Instance().Reset();
        MessageDispatcher.Instance().Reset();
        MessageDispatcher.Instance().SetLogger((s) => GameLog.write(s));
        CrudeTimer.Instance().Reset();
        GameLog.clear();
        this.accumulator = 0;
        this.paused = false;

        this.miner = new Miner(EntityId.ent_Miner_Bob);
        this.miner.GetFSM().SetCurrentState(GoHomeAndSleepTilRested.Instance());
        this.miner.GetFSM().CurrentState()?.Enter(this.miner);
        EntityManager.Instance().RegisterEntity(this.miner);

        this.wife = null;
        if (mode !== WestWorldMode.Basic) {
            this.wife = new MinersWife(EntityId.ent_Elsa);
            this.wife.GetFSM().SetCurrentState(DoHouseWork.Instance());
            this.wife.GetFSM().SetGlobalState(WifesGlobalState.Instance());
            this.wife.GetFSM().CurrentState()?.Enter(this.wife);
            EntityManager.Instance().RegisterEntity(this.wife);
        }

        this.miner.messagingEnabled = mode === WestWorldMode.Messaging;

        GameLog.writeln(`=== WestWorld mode: ${WestWorldMode[mode]} ===`);
        this.ensureActorNodes();
        this.refreshStatus();
        this.syncVisuals();
    }

    private refreshStatus(): void {
        if (!this.statusLabel || !this.miner) return;
        const bobLoc = LocationNames[this.miner.Location()];
        const state = this.miner.GetFSM().GetNameOfCurrentState();
        let extra = '';
        if (this.wife) {
            extra = ` | Elsa: ${LocationNames[this.wife.Location()]} / ${this.wife.GetFSM().GetNameOfCurrentState()}`;
        }
        this.statusLabel.string =
            `Bob @ ${bobLoc} [${state}] gold=${this.miner.GoldCarried()} bank=${this.miner.Wealth()}${extra}`;
    }

    private syncVisuals(): void {
        if (this.miner && this.bobNode) {
            this.bobNode.setPosition(this.locPos[this.miner.Location()]);
        }
        if (this.wife && this.elsaNode) {
            this.elsaNode.active = true;
            this.elsaNode.setPosition(this.locPos[this.wife.Location()].clone().add(new Vec3(30, -30, 0)));
        } else if (this.elsaNode) {
            this.elsaNode.active = false;
        }
    }

    private ensureActorNodes(): void {
        if (!this.worldRoot) return;
        if (!this.bobNode) {
            this.bobNode = this.makeActor('Bob', new Color(80, 160, 255));
            this.worldRoot.addChild(this.bobNode);
        }
        if (!this.elsaNode) {
            this.elsaNode = this.makeActor('Elsa', new Color(255, 120, 180));
            this.worldRoot.addChild(this.elsaNode);
        }
    }

    private makeActor(name: string, color: Color): Node {
        const n = new Node(name);
        const g = n.addComponent(Graphics);
        g.fillColor = color;
        g.circle(0, 0, 18);
        g.fill();
        const labelNode = new Node('Label');
        n.addChild(labelNode);
        labelNode.setPosition(0, 28, 0);
        const lb = labelNode.addComponent(Label);
        lb.string = name;
        lb.fontSize = 16;
        lb.color = Color.WHITE;
        labelNode.getComponent(UITransform)!.setContentSize(80, 24);
        return n;
    }

    private buildUI(): void {
        const canvas = this.node.parent ?? this.node;

        // map area
        this.worldRoot = new Node('World');
        canvas.addChild(this.worldRoot);
        this.worldRoot.setPosition(0, 40, 0);

        for (const loc of [location_type.shack, location_type.goldmine, location_type.bank, location_type.saloon]) {
            const spot = new Node(LocationNames[loc]);
            this.worldRoot.addChild(spot);
            spot.setPosition(this.locPos[loc]);
            const g = spot.addComponent(Graphics);
            g.strokeColor = new Color(200, 200, 120);
            g.lineWidth = 2;
            g.rect(-50, -30, 100, 60);
            g.stroke();
            const ln = new Node('L');
            spot.addChild(ln);
            ln.setPosition(0, 40, 0);
            const lb = ln.addComponent(Label);
            lb.string = LocationNames[loc];
            lb.fontSize = 18;
            lb.color = new Color(230, 220, 160);
            ln.getComponent(UITransform)!.setContentSize(120, 24);
        }

        // log panel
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

        const statusNode = new Node('Status');
        canvas.addChild(statusNode);
        statusNode.setPosition(0, 330, 0);
        this.statusLabel = statusNode.addComponent(Label);
        this.statusLabel.fontSize = 18;
        this.statusLabel.color = Color.WHITE;
        statusNode.getComponent(UITransform)!.setContentSize(1200, 30);

        const bar = new Node('Toolbar');
        canvas.addChild(bar);
        bar.setPosition(0, 290, 0);

        const mkBtn = (title: string, x: number, cb: () => void) => {
            const n = new Node(title);
            bar.addChild(n);
            n.setPosition(x, 0, 0);
            const ut = n.addComponent(UITransform);
            ut.setContentSize(110, 36);
            const g = n.addComponent(Graphics);
            g.fillColor = new Color(60, 90, 140);
            g.roundRect(-55, -18, 110, 36, 6);
            g.fill();
            const t = new Node('T');
            n.addChild(t);
            const lb = t.addComponent(Label);
            lb.string = title;
            lb.fontSize = 14;
            lb.color = Color.WHITE;
            t.getComponent(UITransform)!.setContentSize(110, 36);
            n.on(Node.EventType.TOUCH_END, cb, this);
        };

        mkBtn('Basic', -520, () => this.resetSim(WestWorldMode.Basic));
        mkBtn('WithWife', -400, () => this.resetSim(WestWorldMode.WithWife));
        mkBtn('Messaging', -280, () => this.resetSim(WestWorldMode.Messaging));
        mkBtn('Pause', -160, () => {
            this.paused = !this.paused;
        });
        mkBtn('Step', -40, () => {
            this.stepOnce();
            this.syncVisuals();
        });
        mkBtn('Faster', 80, () => {
            this.tickInterval = Math.max(0.15, this.tickInterval * 0.7);
        });
        mkBtn('Slower', 200, () => {
            this.tickInterval = Math.min(2.0, this.tickInterval * 1.3);
        });
        mkBtn('Lobby', 360, () => director.loadScene('Lobby'));
    }
}

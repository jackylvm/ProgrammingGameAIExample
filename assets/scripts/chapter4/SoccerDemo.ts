/************************************************************************************
 * FileName: SoccerDemo.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:14:27
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {_decorator, Color, Component, director, Graphics, JsonAsset, Label, Node, resources, UITransform,} from 'cc';
import {DebugDraw} from '../common/debug/DebugDraw';
import {BaseGameEntity} from '../common/game/BaseGameEntity';
import {EntityManager} from '../common/game/EntityManager';
import {MessageDispatcher} from '../common/messaging/MessageDispatcher';
import {CrudeTimer} from '../common/time/CrudeTimer';
import {Vector2D} from '../common/math/Vector2D';
import {WindowHeight, WindowWidth} from './constants';
import {SoccerPitch} from './SoccerPitch';
import {loadFromJson, Prm} from './SoccerParams';
import {PlayerBase} from './PlayerBase';
import {GoalKeeper} from './GoalKeeper';
import {WorldTransform} from './geometry';

const {ccclass} = _decorator;

@ccclass('SoccerDemo')
export class SoccerDemo extends Component {
    private pitch: SoccerPitch | null = null;
    private debugDraw: DebugDraw | null = null;
    private graphics: Graphics | null = null;
    private worldRoot: Node | null = null;
    private scoreLabel: Label | null = null;
    private statusLabel: Label | null = null;
    private fixedDt = 1 / 60;
    private accumulator = 0;
    private built = false;
    private paused = false;

    onLoad(): void {
        resources.load('configs/soccer-params', JsonAsset, (err, asset) => {
            if (!err && asset?.json) {
                Object.assign(Prm, loadFromJson(asset.json as Record<string, unknown>));
                this.fixedDt = 1 / Prm.FrameRate;
            }
            this.buildSceneOnce();
        });
    }

    private buildSceneOnce(): void {
        if (this.built) return;
        this.built = true;
        BaseGameEntity.ResetNextValidID();
        EntityManager.Instance().Reset();
        MessageDispatcher.Instance().Reset();
        CrudeTimer.Instance().Reset();
        PlayerBase.ClearRegistry();

        this.buildScene();
        this.fixedDt = 1 / Prm.FrameRate;
    }

    update(dt: number): void {
        if (!this.pitch) return;
        if (!this.paused) {
            this.accumulator += dt;
            while (this.accumulator >= this.fixedDt) {
                this.accumulator -= this.fixedDt;
                this.pitch.Update();
                MessageDispatcher.Instance().DispatchDelayedMessages();
            }
        }
        this.renderWorld();
        this.refreshScore();
    }

    private buildScene(): void {
        const canvas = this.node.parent ?? this.node;

        this.worldRoot = new Node('WorldRoot');
        canvas.addChild(this.worldRoot);
        this.worldRoot.setPosition(-WindowWidth / 2, -WindowHeight / 2, 0);
        const worldUt = this.worldRoot.addComponent(UITransform);
        worldUt.setAnchorPoint(0, 0);
        worldUt.setContentSize(WindowWidth, WindowHeight);

        const gNode = new Node('DebugGraphics');
        this.worldRoot.addChild(gNode);
        this.graphics = gNode.addComponent(Graphics);
        this.debugDraw = new DebugDraw(this.graphics, WindowHeight);

        this.pitch = new SoccerPitch(WindowWidth, WindowHeight);
        this.buildUI(canvas);
    }

    private renderWorld(): void {
        if (!this.debugDraw || !this.pitch || !this.graphics) return;
        this.graphics.clear();
        this.debugDraw.clear();

        const pa = this.pitch.PlayingArea();

        this.debugDraw.setColor(20, 80, 30);
        this.debugDraw.closedShape([
            new Vector2D(0, 0),
            new Vector2D(WindowWidth, 0),
            new Vector2D(WindowWidth, WindowHeight),
            new Vector2D(0, WindowHeight),
        ], true);

        if (Prm.bRegions) {
            this.debugDraw.setColor(40, 120, 50);
            for (const r of this.pitch.RegionsList()) {
                const tl = new Vector2D(r.Left(), r.Top());
                const tr = new Vector2D(r.Right(), r.Top());
                const br = new Vector2D(r.Right(), r.Bottom());
                const bl = new Vector2D(r.Left(), r.Bottom());
                this.debugDraw.line(tl, tr, 1);
                this.debugDraw.line(tr, br, 1);
                this.debugDraw.line(br, bl, 1);
                this.debugDraw.line(bl, tl, 1);
            }
        }

        this.debugDraw.setColor(200, 60, 60);
        const redGoalW = 40;
        this.debugDraw.line(
            new Vector2D(pa.Left(), (WindowHeight - Prm.GoalWidth) / 2),
            new Vector2D(pa.Left() + redGoalW, (WindowHeight - Prm.GoalWidth) / 2), 2,
        );
        this.debugDraw.line(
            new Vector2D(pa.Left(), WindowHeight - (WindowHeight - Prm.GoalWidth) / 2),
            new Vector2D(pa.Left() + redGoalW, WindowHeight - (WindowHeight - Prm.GoalWidth) / 2), 2,
        );

        this.debugDraw.setColor(60, 100, 220);
        this.debugDraw.line(
            new Vector2D(pa.Right(), (WindowHeight - Prm.GoalWidth) / 2),
            new Vector2D(pa.Right() - redGoalW, (WindowHeight - Prm.GoalWidth) / 2), 2,
        );
        this.debugDraw.line(
            new Vector2D(pa.Right(), WindowHeight - (WindowHeight - Prm.GoalWidth) / 2),
            new Vector2D(pa.Right() - redGoalW, WindowHeight - (WindowHeight - Prm.GoalWidth) / 2), 2,
        );

        this.debugDraw.setColor(220, 220, 220);
        const center = pa.Center();
        this.debugDraw.circle(center, pa.Width() * 0.125, false);
        this.debugDraw.line(
            new Vector2D(center.x, pa.Top()),
            new Vector2D(center.x, pa.Bottom()), 1,
        );
        this.debugDraw.circle(center, 2, true);

        this.debugDraw.setColor(240, 240, 240);
        for (const w of this.pitch.Walls()) {
            this.debugDraw.line(w.From(), w.To(), 2);
        }

        this.debugDraw.setColor(255, 255, 255);
        this.debugDraw.circle(this.pitch.Ball().Pos(), this.pitch.Ball().BRadius(), true);

        this.renderTeam(this.pitch.RedTeam(), 220, 70, 70);
        this.renderTeam(this.pitch.BlueTeam(), 70, 120, 220);

        if (Prm.bSupportSpots) {
            for (const team of [this.pitch.RedTeam(), this.pitch.BlueTeam()]) {
                if (team.InControl()) {
                    for (const s of team.GetSupportSpotCalc().GetSpotsForRender()) {
                        this.debugDraw.setColor(s.best ? 80 : 120, s.best ? 220 : 120, 80);
                        this.debugDraw.circle(s.pos, s.score, false);
                    }
                }
            }
        }
    }

    private renderTeam(
        team: import('./SoccerTeam').SoccerTeam,
        r: number, g: number, b: number,
    ): void {
        for (const p of team.Members()) {
            this.debugDraw!.setColor(r, g, b);
            let heading = p.Heading();
            let side = p.Side();
            if (p instanceof GoalKeeper) {
                heading = p.LookAt();
                side = heading.Perp();
            }
            const verts = WorldTransform(p.GetWorldVerts(), p.Pos(), heading, side, p.Scale());
            this.debugDraw!.closedShape(verts, true);
            this.debugDraw!.setColor(160, 100, 60);
            this.debugDraw!.circle(p.Pos(), 6, true);
        }
    }

    private buildUI(canvas: Node): void {
        const titleNode = new Node('Title');
        canvas.addChild(titleNode);
        titleNode.setPosition(0, 320, 0);
        const title = titleNode.addComponent(Label);
        title.string = 'Simple Soccer (Ch4)';
        title.fontSize = 22;
        title.color = Color.WHITE;
        titleNode.getComponent(UITransform)!.setContentSize(600, 30);

        this.scoreLabel = this.mkLabel(canvas, 'Score', 0, 290, 500);
        this.statusLabel = this.mkLabel(canvas, 'Status', 0, 265, 700);

        const navBar = new Node('Nav');
        canvas.addChild(navBar);
        navBar.setPosition(0, -320, 0);
        this.mkBtn(navBar, 'Pause', -120, () => {
            this.paused = !this.paused;
            this.pitch?.TogglePause();
        });
        this.mkBtn(navBar, 'Lobby', 20, () => director.loadScene('Lobby'));
    }

    private mkLabel(parent: Node, name: string, x: number, y: number, w: number): Label {
        const n = new Node(name);
        parent.addChild(n);
        n.setPosition(x, y, 0);
        const lb = n.addComponent(Label);
        lb.fontSize = 14;
        lb.color = new Color(180, 200, 220);
        n.getComponent(UITransform)!.setContentSize(w, 24);
        return lb;
    }

    private mkBtn(parent: Node, title: string, x: number, cb: () => void): void {
        const n = new Node(title);
        parent.addChild(n);
        n.setPosition(x, 0, 0);
        const ut = n.addComponent(UITransform);
        ut.setContentSize(100, 32);
        const g = n.addComponent(Graphics);
        g.fillColor = new Color(50, 70, 110);
        g.roundRect(-50, -16, 100, 32, 5);
        g.fill();
        const t = new Node('T');
        n.addChild(t);
        const lb = t.addComponent(Label);
        lb.string = title;
        lb.fontSize = 12;
        lb.color = Color.WHITE;
        t.getComponent(UITransform)!.setContentSize(100, 32);
        n.on(Node.EventType.TOUCH_END, cb, this);
    }

    private refreshScore(): void {
        if (!this.pitch || !this.scoreLabel) return;
        const red = this.pitch.BlueGoal().NumGoalsScored();
        const blue = this.pitch.RedGoal().NumGoalsScored();
        this.scoreLabel.string = `Red: ${red}    Blue: ${blue}`;

        if (this.statusLabel && Prm.bShowControllingTeam) {
            let ctrl = '';
            if (this.pitch.RedTeam().InControl()) ctrl = 'Red in control';
            else if (this.pitch.BlueTeam().InControl()) ctrl = 'Blue in control';
            const cp = this.pitch.RedTeam().ControllingPlayer() ?? this.pitch.BlueTeam().ControllingPlayer();
            if (cp) ctrl += ` | Player ${cp.ID()}`;
            this.statusLabel.string = ctrl || 'Kick off / neutral';
        }
    }
}

/************************************************************************************
 * FileName: RavenDemo.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:20:53
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {_decorator, Color, Component, director, Graphics, JsonAsset, Label, Node, resources, UITransform,} from 'cc';
import {DebugDraw} from '../common/debug/DebugDraw';
import {ConstEdgeIterator} from '../common/graph/SparseGraph';
import {WORLD_H, WORLD_W} from './constants';
import {RavenGame} from './RavenGame';
import {applyRavenParamsJson, RavenP} from './RavenParams';

const {ccclass} = _decorator;

const BOT_COLORS: Array<[number, number, number]> = [
    [100, 200, 255],
    [255, 160, 90],
    [130, 240, 140],
    [240, 140, 240],
];

@ccclass('RavenDemo')
export class RavenDemo extends Component {
    private game: RavenGame | null = null;
    private debugDraw: DebugDraw | null = null;
    private graphics: Graphics | null = null;
    private worldRoot: Node | null = null;
    private statusLabel: Label | null = null;
    private infoLabel: Label | null = null;
    private built = false;
    private showGraph = true;
    private showGoals = true;

    onLoad(): void {
        resources.load('configs/raven-params', JsonAsset, (err, asset) => {
            if (!err && asset?.json) {
                applyRavenParamsJson(asset.json);
            }
            this.game = new RavenGame();
            this.buildSceneOnce();
        });
    }

    update(dt: number): void {
        if (!this.game) return;
        this.game.Update(Math.min(dt, 0.05));
        this.renderWorld();
        this.refreshStatus();
    }

    private buildSceneOnce(): void {
        if (this.built) return;
        this.built = true;

        const canvas = this.node.parent ?? this.node;

        this.worldRoot = new Node('WorldRoot');
        canvas.addChild(this.worldRoot);
        this.worldRoot.setPosition(-WORLD_W / 2, -WORLD_H / 2, 0);
        const worldUt = this.worldRoot.addComponent(UITransform);
        worldUt.setAnchorPoint(0, 0);
        worldUt.setContentSize(WORLD_W, WORLD_H);

        const gNode = new Node('DebugGraphics');
        this.worldRoot.addChild(gNode);
        this.graphics = gNode.addComponent(Graphics);
        this.debugDraw = new DebugDraw(this.graphics, WORLD_H);

        this.buildUI(canvas);
    }

    private refreshStatus(): void {
        if (!this.statusLabel || !this.game) return;
        const parts = this.game.Bots().map((b, i) => {
            const goal = this.showGoals ? b.GetBrain().GetCurrentGoalName() : '';
            const state = b.isAlive() ? 'HP' : (b.isDead() ? 'DEAD' : 'SPAWN');
            return `B${i} ${state}:${b.Health()} sc:${b.Score()}`
                + (goal ? ` [${goal}]` : '');
        });
        this.statusLabel.string = parts.join('   ');
    }

    private renderWorld(): void {
        if (!this.debugDraw || !this.game) return;
        const draw = this.debugDraw;
        draw.clear();

        const map = this.game.GetMap();

        // arena floor — lighter than pure black for contrast
        draw.setColor(36, 44, 58);
        draw.rect(0, 0, WORLD_W, WORLD_H, true);

        // walls
        draw.setColor(240, 230, 170);
        for (const wall of map.Walls()) {
            draw.line(wall.From(), wall.To(), 3);
        }

        // nav graph
        if (this.showGraph) {
            const graph = map.GetNavGraph();
            draw.setColor(140, 170, 210, 200);
            for (let n = 0; n < graph.NumNodes(); ++n) {
                if (!graph.isNodePresent(n)) continue;
                const it = new ConstEdgeIterator(graph, n);
                for (let e = it.begin(); !it.end(); e = it.next()) {
                    if (!e || e.From() > e.To()) continue;
                    draw.line(graph.GetNode(e.From()).Pos(), graph.GetNode(e.To()).Pos(), 1);
                }
            }
            draw.setColor(180, 210, 255);
            for (let n = 0; n < graph.NumNodes(); ++n) {
                if (!graph.isNodePresent(n)) continue;
                draw.circle(graph.GetNode(n).Pos(), 3, true);
            }
        }

        // health pads
        for (const pad of this.game.HealthPadStates()) {
            if (!pad.active) {
                draw.setColor(90, 140, 90, 160);
            } else {
                draw.setColor(90, 255, 130);
            }
            draw.circle(pad.pos, 10, true);
            draw.setColor(200, 255, 210);
            draw.circle(pad.pos, 10, false);
        }

        // bolts
        draw.setColor(255, 245, 120);
        for (const bolt of this.game.Bolts()) {
            draw.circle(bolt.Pos(), RavenP.Bolt_Scale + 1, true);
        }

        // bots
        const bots = this.game.Bots();
        for (let i = 0; i < bots.length; ++i) {
            const bot = bots[i];
            const rgb = BOT_COLORS[i % BOT_COLORS.length];
            if (!bot.isAlive()) {
                draw.setColor(180, 180, 190);
                draw.circle(bot.Pos(), bot.BRadius(), true);
                draw.setColor(230, 230, 240);
                draw.circle(bot.Pos(), bot.BRadius(), false);
                continue;
            }

            draw.setColor(rgb[0], rgb[1], rgb[2]);
            draw.circle(bot.Pos(), bot.BRadius(), true);
            draw.setColor(255, 255, 255, 200);
            draw.circle(bot.Pos(), bot.BRadius(), false);

            if (bot.HitFlashTime() > 0) {
                draw.setColor(255, 70, 70);
                draw.circle(bot.Pos(), bot.BRadius() + 4, false);
            }

            // facing / heading
            const tip = bot.Pos().add(bot.Facing().mul(bot.BRadius() + 10));
            draw.setColor(255, 255, 255);
            draw.line(bot.Pos(), tip, 2);

            // target line
            const target = bot.GetTargetSys().GetTarget();
            if (target && bot.GetTargetSys().isTargetPresent()) {
                draw.setColor(255, 120, 120, 200);
                draw.line(bot.Pos(), target.Pos(), 2);
            }
        }
    }

    private buildUI(canvas: Node): void {
        const titleNode = new Node('Title');
        canvas.addChild(titleNode);
        titleNode.setPosition(0, 340, 0);
        const title = titleNode.addComponent(Label);
        title.string = 'Raven Deathmatch (Ch7–10 slice)';
        title.fontSize = 22;
        title.color = Color.WHITE;
        titleNode.getComponent(UITransform)!.setContentSize(700, 30);

        const statusNode = new Node('Status');
        canvas.addChild(statusNode);
        statusNode.setPosition(0, 310, 0);
        this.statusLabel = statusNode.addComponent(Label);
        this.statusLabel.fontSize = 13;
        this.statusLabel.color = Color.WHITE;
        statusNode.getComponent(UITransform)!.setContentSize(1200, 24);

        const infoNode = new Node('Info');
        canvas.addChild(infoNode);
        infoNode.setPosition(0, 285, 0);
        this.infoLabel = infoNode.addComponent(Label);
        this.infoLabel.string =
            'Goal arbitration: Explore / Attack / GetHealth · Blaster only · sync A* paths · green = health';
        this.infoLabel.fontSize = 12;
        this.infoLabel.color = new Color(170, 190, 210);
        infoNode.getComponent(UITransform)!.setContentSize(1200, 20);

        const bar = new Node('Toolbar');
        canvas.addChild(bar);
        bar.setPosition(0, 250, 0);

        const mkBtn = (text: string, x: number, cb: () => void) => {
            const n = new Node(text);
            bar.addChild(n);
            n.setPosition(x, 0, 0);
            const ut = n.addComponent(UITransform);
            ut.setContentSize(110, 34);
            const g = n.addComponent(Graphics);
            g.fillColor = new Color(60, 90, 140);
            g.roundRect(-55, -17, 110, 34, 6);
            g.fill();
            const t = new Node('T');
            n.addChild(t);
            const lb = t.addComponent(Label);
            lb.string = text;
            lb.fontSize = 13;
            lb.color = Color.WHITE;
            t.getComponent(UITransform)!.setContentSize(110, 34);
            n.on(Node.EventType.TOUCH_END, cb, this);
        };

        mkBtn('Pause', -300, () => this.game?.TogglePause());
        mkBtn('Graph', -170, () => {
            this.showGraph = !this.showGraph;
        });
        mkBtn('Goals', -40, () => {
            this.showGoals = !this.showGoals;
        });
        mkBtn('Restart', 90, () => {
            this.game = new RavenGame();
        });
        mkBtn('Lobby', 220, () => director.loadScene('Lobby'));
    }
}

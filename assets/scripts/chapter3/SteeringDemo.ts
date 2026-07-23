/************************************************************************************
 * FileName: SteeringDemo.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:47:44
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {_decorator, Color, Component, director, EventTouch, Graphics, JsonAsset, Label, Node, resources, UITransform, Vec3,} from 'cc';
import {DebugDraw} from '../common/debug/DebugDraw';
import {nodeToWorld} from '../common/math/Coord';
import {GameWorld} from './GameWorld';
import {SummingMethod} from './SteeringBehaviors';
import {DEFAULT_STEERING_PARAMS, loadFromJson, SteeringParamsData} from './SteeringParams';
import {Vehicle} from './Vehicle';

const {ccclass} = _decorator;

const WORLD_W = 1000;
const WORLD_H = 600;

type ToggleFn = () => boolean;

@ccclass('SteeringDemo')
export class SteeringDemo extends Component {
    private gameWorld: GameWorld | null = null;
    private debugDraw: DebugDraw | null = null;
    private graphics: Graphics | null = null;
    private worldRoot: Node | null = null;
    private statusLabel: Label | null = null;
    private params: SteeringParamsData = {...DEFAULT_STEERING_PARAMS};
    private behaviorButtons = new Map<string, { node: Node; isOn: ToggleFn }>();

    private built = false;

    onLoad(): void {
        resources.load('configs/steering-params', JsonAsset, (err, asset) => {
            if (!err && asset?.json) {
                this.params = loadFromJson(asset.json as Record<string, unknown>);
            }
            this.buildSceneOnce();
        });
    }

    private buildSceneOnce(): void {
        if (this.built) return;
        this.built = true;
        this.buildScene();
    }

    update(dt: number): void {
        this.gameWorld?.Update(dt);
        this.renderWorld();
    }

    private buildScene(): void {
        const canvas = this.node.parent ?? this.node;

        this.worldRoot = new Node('WorldRoot');
        canvas.addChild(this.worldRoot);
        // Anchor (0,0) + pos (-W/2, -H/2): world rect centered on Canvas,
        // local (0,0) = bottom-left so AI Y-down maps cleanly via Coord helpers.
        this.worldRoot.setPosition(-WORLD_W / 2, -WORLD_H / 2, 0);
        const worldUt = this.worldRoot.addComponent(UITransform);
        worldUt.setAnchorPoint(0, 0);
        worldUt.setContentSize(WORLD_W, WORLD_H);

        const gNode = new Node('DebugGraphics');
        this.worldRoot.addChild(gNode);
        this.graphics = gNode.addComponent(Graphics);
        this.debugDraw = new DebugDraw(this.graphics, WORLD_H);

        this.gameWorld = new GameWorld(WORLD_W, WORLD_H, this.params);
        this.applyPresetFlocking();

        this.worldRoot.on(Node.EventType.TOUCH_END, this.onWorldTouch, this);

        this.buildUI(canvas);
        this.refreshBehaviorButtons();
    }

    private onWorldTouch(ev: EventTouch): void {
        if (!this.worldRoot || !this.gameWorld) return;
        const ui = ev.getUILocation();
        const ut = this.worldRoot.getComponent(UITransform)!;
        const local = ut.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
        const world = nodeToWorld(local.x, local.y, WORLD_H);
        this.gameWorld.SetCrosshair(world);
    }

    private renderWorld(): void {
        if (!this.debugDraw || !this.gameWorld || !this.graphics) return;
        this.graphics.clear();
        this.debugDraw.clear();

        this.debugDraw.setColor(80, 80, 90);
        for (const w of this.gameWorld.Walls()) {
            this.debugDraw.line(w.From(), w.To(), 2);
        }

        this.debugDraw.setColor(60, 60, 70);
        for (const ob of this.gameWorld.Obstacles()) {
            this.debugDraw.circle(ob.Pos(), ob.BRadius(), true);
        }

        this.debugDraw.setColor(100, 180, 255);
        for (const v of this.gameWorld.Agents()) {
            this.debugDraw.closedShape(v.GetWorldVerts(), true);
        }

        const ch = this.gameWorld.Crosshair();
        this.debugDraw.setColor(255, 80, 80);
        this.debugDraw.circle(ch, 4, false);
        this.debugDraw.cross(ch, 8);
    }

    private buildUI(canvas: Node): void {
        const titleNode = new Node('Title');
        canvas.addChild(titleNode);
        titleNode.setPosition(0, 320, 0);
        const title = titleNode.addComponent(Label);
        title.string = 'Steering Behaviors (Ch3)';
        title.fontSize = 22;
        title.color = Color.WHITE;
        titleNode.getComponent(UITransform)!.setContentSize(600, 30);

        const statusNode = new Node('Status');
        canvas.addChild(statusNode);
        statusNode.setPosition(0, 290, 0);
        this.statusLabel = statusNode.addComponent(Label);
        this.statusLabel.fontSize = 14;
        this.statusLabel.color = new Color(180, 200, 220);
        statusNode.getComponent(UITransform)!.setContentSize(1200, 24);

        const presetBar = new Node('Presets');
        canvas.addChild(presetBar);
        presetBar.setPosition(0, 255, 0);
        this.mkBtn(presetBar, 'Seek', -300, () => this.applyPresetSeek());
        this.mkBtn(presetBar, 'Wander', -180, () => this.applyPresetWander());
        this.mkBtn(presetBar, 'ObstacleAvoid', -40, () => this.applyPresetObstacleAvoid());
        this.mkBtn(presetBar, 'Flocking', 120, () => this.applyPresetFlocking());

        const sumBar = new Node('Summing');
        canvas.addChild(sumBar);
        sumBar.setPosition(0, 215, 0);
        this.mkBtn(sumBar, 'Prioritized', -200, () => this.setSumming(SummingMethod.prioritized));
        this.mkBtn(sumBar, 'Weighted', -60, () => this.setSumming(SummingMethod.weighted_average));
        this.mkBtn(sumBar, 'Dithered', 80, () => this.setSumming(SummingMethod.dithered));

        const behBar = new Node('Behaviors');
        canvas.addChild(behBar);
        behBar.setPosition(0, 175, 0);

        const toggles: [string, () => void, ToggleFn][] = [
            ['Seek', () => this.toggleAll((v) => v.Steering().isSeekOn() ? v.Steering().SeekOff() : v.Steering().SeekOn()), () => this.gameWorld!.Agents()[0]?.Steering().isSeekOn() ?? false],
            ['Flee', () => this.toggleAll((v) => v.Steering().isFleeOn() ? v.Steering().FleeOff() : v.Steering().FleeOn()), () => this.gameWorld!.Agents()[0]?.Steering().isFleeOn() ?? false],
            ['Arrive', () => this.toggleAll((v) => v.Steering().isArriveOn() ? v.Steering().ArriveOff() : v.Steering().ArriveOn()), () => this.gameWorld!.Agents()[0]?.Steering().isArriveOn() ?? false],
            ['Wander', () => this.toggleAll((v) => v.Steering().isWanderOn() ? v.Steering().WanderOff() : v.Steering().WanderOn()), () => this.gameWorld!.Agents()[0]?.Steering().isWanderOn() ?? false],
            ['ObsAvoid', () => this.toggleAll((v) => v.Steering().isObstacleAvoidanceOn() ? v.Steering().ObstacleAvoidanceOff() : v.Steering().ObstacleAvoidanceOn()), () => this.gameWorld!.Agents()[0]?.Steering().isObstacleAvoidanceOn() ?? false],
            ['WallAvoid', () => this.toggleAll((v) => v.Steering().isWallAvoidanceOn() ? v.Steering().WallAvoidanceOff() : v.Steering().WallAvoidanceOn()), () => this.gameWorld!.Agents()[0]?.Steering().isWallAvoidanceOn() ?? false],
            ['Separation', () => this.toggleAll((v) => v.Steering().isSeparationOn() ? v.Steering().SeparationOff() : v.Steering().SeparationOn()), () => this.gameWorld!.Agents()[0]?.Steering().isSeparationOn() ?? false],
            ['Alignment', () => this.toggleAll((v) => v.Steering().isAlignmentOn() ? v.Steering().AlignmentOff() : v.Steering().AlignmentOn()), () => this.gameWorld!.Agents()[0]?.Steering().isAlignmentOn() ?? false],
            ['Cohesion', () => this.toggleAll((v) => v.Steering().isCohesionOn() ? v.Steering().CohesionOff() : v.Steering().CohesionOn()), () => this.gameWorld!.Agents()[0]?.Steering().isCohesionOn() ?? false],
        ];

        let x = -480;
        for (const [name, cb, isOn] of toggles) {
            const n = this.mkBtn(behBar, name, x, () => {
                cb();
                this.refreshBehaviorButtons();
            });
            this.behaviorButtons.set(name, {node: n, isOn});
            x += 108;
        }

        const navBar = new Node('Nav');
        canvas.addChild(navBar);
        navBar.setPosition(0, -320, 0);
        this.mkBtn(navBar, 'Pause', -120, () => this.gameWorld?.TogglePause());
        this.mkBtn(navBar, 'Lobby', 20, () => director.loadScene('Lobby'));

        const hint = new Node('Hint');
        canvas.addChild(hint);
        hint.setPosition(0, -290, 0);
        const hintLb = hint.addComponent(Label);
        hintLb.string = 'Click world area to set seek target (crosshair)';
        hintLb.fontSize = 13;
        hintLb.color = new Color(140, 150, 160);
        hint.getComponent(UITransform)!.setContentSize(600, 20);
    }

    private mkBtn(parent: Node, title: string, x: number, cb: () => void): Node {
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
        return n;
    }

    private toggleAll(fn: (v: Vehicle) => void): void {
        this.gameWorld?.ConfigureAllBehaviors(fn);
    }

    private refreshBehaviorButtons(): void {
        for (const [, {node, isOn}] of this.behaviorButtons) {
            const g = node.getComponent(Graphics);
            if (g) {
                g.clear();
                g.fillColor = isOn() ? new Color(40, 120, 70) : new Color(50, 70, 110);
                g.roundRect(-50, -16, 100, 32, 5);
                g.fill();
            }
        }
        if (this.statusLabel && this.gameWorld) {
            const n = this.gameWorld.Agents().length;
            this.statusLabel.string = `Agents: ${n} | Click to set crosshair | Pause toggles simulation`;
        }
    }

    private setSumming(method: SummingMethod): void {
        this.gameWorld?.ConfigureAllBehaviors((v) => v.Steering().SetSummingMethod(method));
    }

    private applyPresetSeek(): void {
        this.gameWorld?.ConfigureAllBehaviors((v) => {
            v.Steering().AllOff();
            v.Steering().SeekOn();
        });
        this.refreshBehaviorButtons();
    }

    private applyPresetWander(): void {
        this.gameWorld?.ConfigureAllBehaviors((v) => {
            v.Steering().AllOff();
            v.Steering().WanderOn();
        });
        this.refreshBehaviorButtons();
    }

    private applyPresetObstacleAvoid(): void {
        this.gameWorld?.CreateObstacles();
        this.gameWorld?.ConfigureAllBehaviors((v) => {
            v.Steering().AllOff();
            v.Steering().WanderOn();
            v.Steering().ObstacleAvoidanceOn();
        });
        this.refreshBehaviorButtons();
    }

    private applyPresetFlocking(): void {
        this.gameWorld?.ConfigureAllBehaviors((v) => {
            v.Steering().AllOff();
            v.Steering().FlockingOn();
            v.Steering().WallAvoidanceOn();
        });
        this.refreshBehaviorButtons();
    }
}

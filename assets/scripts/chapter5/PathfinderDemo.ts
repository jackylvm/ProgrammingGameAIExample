/************************************************************************************
 * FileName: PathfinderDemo.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:16:30
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {_decorator, Color, Component, director, EventTouch, Graphics, Label, Node, resources, TextAsset, UITransform, Vec3,} from 'cc';
import {DebugDraw} from '../common/debug/DebugDraw';
import {nodeToWorld} from '../common/math/Coord';
import {Vector2D} from '../common/math/Vector2D';
import {ConstEdgeIterator} from '../common/graph/SparseGraph';
import {Pathfinder} from './Pathfinder';
import {AlgorithmType, BrushType, ClientHeight, ClientWidth, NumCellsX, NumCellsY,} from './constants';

const {ccclass} = _decorator;

const WORLD_W = ClientWidth;
const WORLD_H = ClientHeight;

@ccclass('PathfinderDemo')
export class PathfinderDemo extends Component {
    private pathfinder = new Pathfinder();
    private debugDraw: DebugDraw | null = null;
    private graphics: Graphics | null = null;
    private worldRoot: Node | null = null;
    private statusLabel: Label | null = null;
    private built = false;
    private painting = false;

    onLoad(): void {
        this.pathfinder.CreateGraph(NumCellsY, NumCellsX);
        resources.load('maps/test_with_walls', TextAsset, (err, asset) => {
            if (!err && asset?.text) {
                this.pathfinder.LoadMapText(asset.text);
            }
            this.buildSceneOnce();
        });
    }

    update(): void {
        this.renderWorld();
    }

    private buildSceneOnce(): void {
        if (this.built) return;
        this.built = true;
        this.buildScene();
    }

    private buildScene(): void {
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

        this.worldRoot.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.worldRoot.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.worldRoot.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.worldRoot.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        this.buildUI(canvas);
        this.refreshStatus();
    }

    private touchToWorld(ev: EventTouch): Vector2D | null {
        if (!this.worldRoot) return null;
        const ui = ev.getUILocation();
        const ut = this.worldRoot.getComponent(UITransform)!;
        const local = ut.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
        return nodeToWorld(local.x, local.y, WORLD_H);
    }

    private onTouchStart(ev: EventTouch): void {
        this.painting = true;
        this.paintAt(ev);
    }

    private onTouchMove(ev: EventTouch): void {
        if (this.painting) this.paintAt(ev);
    }

    private onTouchEnd(): void {
        this.painting = false;
    }

    private paintAt(ev: EventTouch): void {
        const world = this.touchToWorld(ev);
        if (!world) return;
        this.pathfinder.PaintTerrain(world.x, world.y);
        this.refreshStatus();
    }

    private renderWorld(): void {
        if (!this.debugDraw || !this.graphics) return;
        const graph = this.pathfinder.Graph();
        if (!graph) return;

        this.graphics.clear();
        this.debugDraw.clear();

        const cw = this.pathfinder.CellWidth();
        const ch = this.pathfinder.CellHeight();
        const showTiles = this.pathfinder.isShowTilesOn();

        for (let nd = 0; nd < graph.NumNodes(); ++nd) {
            const pos = graph.GetNode(nd).Pos();
            const left = pos.x - cw / 2;
            const top = pos.y - ch / 2;
            const right = pos.x + cw / 2;
            const bottom = pos.y + ch / 2;

            let terrain = this.pathfinder.TerrainAt(nd);
            if (nd === this.pathfinder.TargetCell()) terrain = BrushType.target;
            if (nd === this.pathfinder.SourceCell()) terrain = BrushType.source;

            switch (terrain) {
                case BrushType.obstacle:
                    this.debugDraw.setColor(0, 0, 0);
                    break;
                case BrushType.water:
                    this.debugDraw.setColor(60, 120, 220);
                    break;
                case BrushType.mud:
                    this.debugDraw.setColor(120, 80, 40);
                    break;
                case BrushType.target:
                    this.debugDraw.setColor(180, 40, 40);
                    break;
                case BrushType.source:
                    this.debugDraw.setColor(40, 160, 60);
                    break;
                default:
                    this.debugDraw.setColor(30, 90, 40);
                    break;
            }

            this.drawRect(left, top, right, bottom, true);

            if (showTiles) {
                this.debugDraw.setColor(50, 50, 50);
                this.drawRect(left, top, right, bottom, false);
            }

            if (nd === this.pathfinder.TargetCell()) {
                const crossSize = (cw * 0.6) / 2;
                this.debugDraw.setColor(0, 0, 0);
                this.debugDraw.cross(new Vector2D(pos.x - 1, pos.y - 1), crossSize);
            }

            if (nd === this.pathfinder.SourceCell()) {
                this.debugDraw.setColor(0, 0, 0);
                this.drawRect(left + 7, top + 7, right - 6, bottom - 6, false);
            }
        }

        if (this.pathfinder.isShowGraphOn()) {
            this.debugDraw.setColor(140, 140, 140);
            for (let nd = 0; nd < graph.NumNodes(); ++nd) {
                if (!graph.isNodePresent(nd)) continue;
                const pos = graph.GetNode(nd).Pos();
                this.debugDraw.circle(pos, 2, true);

                const it = new ConstEdgeIterator(graph, nd);
                for (let pE = it.begin(); !it.end(); pE = it.next()) {
                    if (!pE) continue;
                    this.debugDraw.line(pos, graph.GetNode(pE.To()).Pos(), 1);
                }
            }
        }

        this.debugDraw.setColor(220, 40, 40);
        for (const edge of this.pathfinder.SubTree()) {
            const from = graph.GetNode(edge.From()).Pos();
            const to = graph.GetNode(edge.To()).Pos();
            this.debugDraw.line(from, to, 1);
        }

        const path = this.pathfinder.Path();
        if (path.length > 0) {
            this.debugDraw.setColor(40, 80, 220);
            for (let i = 0; i < path.length - 1; ++i) {
                const a = graph.GetNode(path[i]).Pos();
                const b = graph.GetNode(path[i + 1]).Pos();
                this.debugDraw.line(a, b, 4);
            }
        }
    }

    private drawRect(left: number, top: number, right: number, bottom: number, filled: boolean): void {
        this.debugDraw!.closedShape(
            [
                new Vector2D(left, top),
                new Vector2D(right, top),
                new Vector2D(right, bottom),
                new Vector2D(left, bottom),
            ],
            filled,
        );
    }

    private buildUI(canvas: Node): void {
        const titleNode = new Node('Title');
        canvas.addChild(titleNode);
        titleNode.setPosition(0, 320, 0);
        const title = titleNode.addComponent(Label);
        title.string = 'Pathfinder (Ch5)';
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

        const brushBar = new Node('Brushes');
        canvas.addChild(brushBar);
        brushBar.setPosition(0, 250, 0);
        this.mkBtn(brushBar, 'Source', -420, () => this.setBrush(BrushType.source));
        this.mkBtn(brushBar, 'Target', -300, () => this.setBrush(BrushType.target));
        this.mkBtn(brushBar, 'Obstacle', -170, () => this.setBrush(BrushType.obstacle));
        this.mkBtn(brushBar, 'Mud', -50, () => this.setBrush(BrushType.mud));
        this.mkBtn(brushBar, 'Water', 70, () => this.setBrush(BrushType.water));
        this.mkBtn(brushBar, 'Normal', 190, () => this.setBrush(BrushType.normal));
        this.mkBtn(brushBar, 'Tiles', 310, () => {
            this.pathfinder.ToggleShowTiles();
        });

        const algoBar = new Node('Algorithms');
        canvas.addChild(algoBar);
        algoBar.setPosition(0, 210, 0);
        this.mkBtn(algoBar, 'DFS', -300, () => this.setAlgo(AlgorithmType.search_dfs));
        this.mkBtn(algoBar, 'BFS', -180, () => this.setAlgo(AlgorithmType.search_bfs));
        this.mkBtn(algoBar, 'Dijkstra', -40, () => this.setAlgo(AlgorithmType.search_dijkstra));
        this.mkBtn(algoBar, 'A*', 100, () => this.setAlgo(AlgorithmType.search_astar));
        this.mkBtn(algoBar, 'Graph', 220, () => {
            this.pathfinder.ToggleShowGraph();
        });

        const actionBar = new Node('Actions');
        canvas.addChild(actionBar);
        actionBar.setPosition(0, 170, 0);
        this.mkBtn(actionBar, 'Load Walls', -200, () => this.loadWallsMap());
        this.mkBtn(actionBar, 'Reset', -60, () => this.resetGrid());
        this.mkBtn(actionBar, 'Lobby', 80, () => director.loadScene('Lobby'));

        const hint = new Node('Hint');
        canvas.addChild(hint);
        hint.setPosition(0, -290, 0);
        const hintLb = hint.addComponent(Label);
        hintLb.string = 'Drag to paint terrain; select algorithm then paint to re-run search';
        hintLb.fontSize = 13;
        hintLb.color = new Color(140, 150, 160);
        hint.getComponent(UITransform)!.setContentSize(700, 20);
    }

    private setBrush(brush: BrushType): void {
        this.pathfinder.ChangeBrush(brush);
    }

    private setAlgo(algo: AlgorithmType): void {
        this.pathfinder.SetAlgorithm(algo);
        this.refreshStatus();
    }

    private resetGrid(): void {
        this.pathfinder.CreateGraph(NumCellsY, NumCellsX);
        this.refreshStatus();
    }

    private loadWallsMap(): void {
        resources.load('maps/test_with_walls', TextAsset, (err, asset) => {
            if (!err && asset?.text) {
                this.pathfinder.LoadMapText(asset.text);
                this.refreshStatus();
            }
        });
    }

    private refreshStatus(): void {
        if (!this.statusLabel) return;
        const name = this.pathfinder.GetNameOfCurrentSearchAlgorithm();
        const time = this.pathfinder.TimeTaken();
        let s = name ? `${name} — ${time.toFixed(3)} ms` : 'Select an algorithm';
        const algo = this.pathfinder.CurrentAlgorithm();
        if (algo === AlgorithmType.search_astar || algo === AlgorithmType.search_dijkstra) {
            s += ` | Cost: ${this.pathfinder.CostToTarget().toFixed(2)}`;
        }
        this.statusLabel.string = s;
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
}

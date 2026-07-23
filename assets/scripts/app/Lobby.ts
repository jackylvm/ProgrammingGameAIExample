/************************************************************************************
 * FileName: Lobby.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:43:07
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {_decorator, Color, Component, director, Graphics, Label, Node, UITransform,} from 'cc';

const {ccclass} = _decorator;

@ccclass('Lobby')
export class Lobby extends Component {
    onLoad(): void {
        this.buildUI();
    }

    private buildUI(): void {
        const canvas = this.node.parent ?? this.node;

        const titleNode = new Node('Title');
        canvas.addChild(titleNode);
        titleNode.setPosition(0, 180, 0);
        const title = titleNode.addComponent(Label);
        title.string = 'Programming Game AI by Example';
        title.fontSize = 36;
        title.color = Color.WHITE;
        titleNode.getComponent(UITransform)!.setContentSize(900, 50);

        const subNode = new Node('Subtitle');
        canvas.addChild(subNode);
        subNode.setPosition(0, 130, 0);
        const sub = subNode.addComponent(Label);
        sub.string = 'Cocos Creator 3.8.8';
        sub.fontSize = 22;
        sub.color = new Color(160, 180, 200);
        subNode.getComponent(UITransform)!.setContentSize(500, 30);

        const menu = new Node('Menu');
        canvas.addChild(menu);
        menu.setPosition(0, 0, 0);

        this.mkBtn(menu, 'Ch2 WestWorld', 0, 80, () => director.loadScene('Ch2_WestWorld'), false);
        this.mkBtn(menu, 'Ch3 Steering', 0, 20, () => director.loadScene('Ch3_Steering'), false);
        this.mkBtn(menu, 'Ch4 Soccer', 0, -40, () => director.loadScene('Ch4_Soccer'), false);
        this.mkBtn(menu, 'Ch5 Pathfinder', 0, -100, () => director.loadScene('Ch5_Pathfinder'), false);
        this.mkBtn(menu, 'Ch6 Scripting', 0, -160, () => director.loadScene('Ch6_Scripting'), false);
        this.mkBtn(menu, 'Raven', 0, -220, () => director.loadScene('Ch7_Raven'), false);
    }

    private mkBtn(
        parent: Node, title: string, x: number, y: number,
        cb: () => void, disabled: boolean,
    ): void {
        const n = new Node(title);
        parent.addChild(n);
        n.setPosition(x, y, 0);
        const ut = n.addComponent(UITransform);
        ut.setContentSize(320, 48);
        const g = n.addComponent(Graphics);
        const bg = disabled ? new Color(60, 60, 65) : new Color(50, 90, 150);
        g.fillColor = bg;
        g.roundRect(-160, -24, 320, 48, 8);
        g.fill();
        const t = new Node('T');
        n.addChild(t);
        const lb = t.addComponent(Label);
        lb.string = disabled ? `${title} (coming soon)` : title;
        lb.fontSize = 20;
        lb.color = disabled ? new Color(120, 120, 125) : Color.WHITE;
        t.getComponent(UITransform)!.setContentSize(320, 48);
        if (!disabled) {
            n.on(Node.EventType.TOUCH_END, cb, this);
        }
    }
}

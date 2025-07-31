import { _decorator, Component, Node, Sprite, UITransform } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('BackgroundController')
export class BackgroundController extends Component {
    @property(Sprite)
    background: Sprite;
    @property(Sprite)
    background2: Sprite;
    @property(Number)
    speed: number = 200;

    private bgHeight: number = 0;

    start() {
        this.bgHeight = this.background.node.getComponent(UITransform)?.height || 0;
    }

    update(deltaTime: number) {
        this.scrollBackground(deltaTime);
    }

    scrollBackground(deltaTime: number) {
        if (!this.background || !this.background2) return;
        // 向下移动两个背景
        const moveDistance = this.speed * deltaTime;

        this.background.node.position = this.background.node.position.add3f(0, -moveDistance, 0);
        this.background2.node.position = this.background2.node.position.add3f(0, -moveDistance, 0);

        // 循环处理：当背景移出屏幕下方时，重新定位到上方
        if (this.background.node.position.y <= -this.bgHeight) {
            this.background.node.setPosition(0, this.background2.node.position.y + this.bgHeight, 0);
        }

        if (this.background2.node.position.y <= -this.bgHeight) {
            this.background2.node.setPosition(0, this.background.node.position.y + this.bgHeight, 0);
        }
    }
}


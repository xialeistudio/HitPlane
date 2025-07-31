import { _decorator, Component, Node, UITransform, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('BulletController')
export class BulletController extends Component {
    @property(Number)
    moveSpeed: number = 1000;

    @property(Vec3)
    direction: Vec3 = new Vec3(0, 1, 0);

    @property(Number)
    damage: number = 10;

    @property(Number)
    collisionTag: number = 0;

    private stageHeight: number = 0;

    start() {
        this.stageHeight = this.node.parent.getComponent(UITransform).height;
    }

    update(deltaTime: number) {
        this.node.setPosition(this.node.position.x, this.node.position.y + this.moveSpeed * deltaTime, 0);
        if (this.node.position.y > this.stageHeight || this.node.position.y < -this.stageHeight) {
            console.log('bullet destroy', this.node.position);
            this.node.destroy();
        }
    }
}


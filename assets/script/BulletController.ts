import { _decorator, Component, Node, find, UITransform, Vec3, Size } from 'cc';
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

    private _stageSize: Size;

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
    }

    update(deltaTime: number) {
        this.node.setPosition(this.node.position.x, this.node.position.y + this.moveSpeed * deltaTime, 0);
        if (this.node.position.y > this._stageSize.height || this.node.position.y < -this._stageSize.height) {
            this.node.destroy();
        }
    }
}


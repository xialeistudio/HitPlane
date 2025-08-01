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
        // 使用direction向量来移动子弹
        const movement = Vec3.multiplyScalar(new Vec3(), this.direction, this.moveSpeed * deltaTime);
        const newPos = Vec3.add(new Vec3(), this.node.position, movement);
        this.node.setPosition(newPos);

        // 检查边界销毁
        if (this.node.position.y > this._stageSize.height || this.node.position.y < -this._stageSize.height) {
            this.node.destroy();
        }
    }
}


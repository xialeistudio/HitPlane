import { _decorator, Component, Node, Size, UITransform, find } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('EnemyController')
export class EnemyController extends Component {
    @property(Number)
    moveSpeed: number = 100;

    @property(Number)
    health: number = 100;

    private _stageSize: Size;
    private _spriteSize: Size;

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
        this._spriteSize = this.node.getComponent(UITransform).contentSize;
    }

    update(deltaTime: number) {
        this.node.setPosition(this.node.position.x, this.node.position.y - this.moveSpeed * deltaTime, 0);
        if (this.node.position.y < -this._stageSize.height - this._spriteSize.height) {
            this.node.destroy();
        }
    }
}


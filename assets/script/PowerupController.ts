import { _decorator, Component, Node, Size, UITransform, find } from 'cc';
const { ccclass, property } = _decorator;

export enum PowerupType {
    INCREASE_HP = 1,
    INCREASE_BULLET_COUNT = 2,
    INCREASE_DAMAGE = 3,
    INCREASE_FIRE_RATE = 4,
}

@ccclass('PowerupController')
export class PowerupController extends Component {
    @property(Number)
    moveSpeed: number = 100;

    @property(Number)
    type: PowerupType = PowerupType.INCREASE_HP;

    @property(Number)
    rotationAmplitude: number = 10;  // 旋转幅度(角度)

    @property(Number)
    rotationFrequency: number = 1; // 旋转频率(Hz)

    private _stageSize: Size;
    private _spriteSize: Size;
    private _rotationTime: number = 0; // 旋转时间累计器

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
        this._spriteSize = this.node.getComponent(UITransform).contentSize;

        // 为每个道具添加随机的初始旋转相位，避免同步摇摆
        this._rotationTime = Math.random() * Math.PI * 2;
    }

    update(deltaTime: number) {
        // 保持原有的下落移动
        this.node.setPosition(this.node.position.x, this.node.position.y - this.moveSpeed * deltaTime, 0);

        // 添加轻微的旋转摇摆效果
        this._rotationTime += deltaTime;
        const rotationAngle = Math.sin(this._rotationTime * this.rotationFrequency * Math.PI * 2) * this.rotationAmplitude;
        this.node.setRotationFromEuler(0, 0, rotationAngle);

        // 检查是否超出屏幕下方
        if (this.node.position.y < -this._stageSize.height - this._spriteSize.height) {
            this.node.destroy();
        }
    }
}


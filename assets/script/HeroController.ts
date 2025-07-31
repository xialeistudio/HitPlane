import { _decorator, Component, input, Input, EventTouch, Vec3, UITransform, Node } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('HeroController')
export class HeroController extends Component {
    @property(Number)
    moveSpeed: number = 1000;

    private _targetPos: Vec3 = new Vec3(); // 目标位置
    private _isTouching: boolean = false;

    start() {
        // 监听触摸事件
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        // 初始位置设为当前节点位置
        this._targetPos.set(this.node.position);
    }

    onTouchStart(event: EventTouch) {
        this._isTouching = true;
        this.updateTargetPosition(event);
    }

    onTouchMove(event: EventTouch) {
        this.updateTargetPosition(event);
    }

    onTouchEnd(event: EventTouch) {
        this._isTouching = false;
    }

    updateTargetPosition(event: EventTouch) {
        // 将触摸位置转换为世界坐标
        const uiPos = event.getUILocation(); // Vec2
        const worldPos = new Vec3(uiPos.x, uiPos.y, 0);
        this.node.parent?.getComponent(UITransform)?.convertToNodeSpaceAR(worldPos, this._targetPos);
    }

    update(deltaTime: number) {
        if (!this._isTouching) return;

        // 平滑移动到目标位置
        const currentPos = this.node.position;
        const dir = new Vec3();
        Vec3.subtract(dir, this._targetPos, currentPos);

        const distance = dir.length();
        if (distance < 1) return;

        dir.normalize();
        const moveDelta = this.moveSpeed * deltaTime;
        if (moveDelta >= distance) {
            this.node.setPosition(this._targetPos);
        } else {
            Vec3.scaleAndAdd(currentPos, currentPos, dir, moveDelta);
            this.node.setPosition(currentPos);
        }
    }

    onDestroy() {
        // 取消事件监听
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }
}

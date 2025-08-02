import { _decorator, Component, input, Input, EventTouch, Vec3, UITransform, Node, Prefab, instantiate, AudioSource, ITriggerEvent, Color, Sprite, Animation, Collider2D, Contact2DType, AudioClip, director, find } from 'cc';
import { BulletController } from './BulletController';
import { GameUIController } from './GameUIController';
import { EnemyController } from './EnemyController';
const { ccclass, property } = _decorator;

@ccclass('HeroController')
export class HeroController extends Component {
    @property(Number)
    moveSpeed: number = 1000;
    @property(Prefab)
    bulletPrefab: Prefab = null;
    @property(Number)
    fireRate: number = 0.5;

    @property(Number)
    health: number = 100;

    @property(Number)
    damage: number = 10;

    @property(AudioSource)
    audioSource: AudioSource;

    @property(AudioClip)
    fireAudioClip: AudioClip = null;
    @property(AudioClip)
    gameOverAudioClip: AudioClip = null;

    private _targetPos: Vec3 = new Vec3(); // 目标位置
    private _isTouching: boolean = false;
    private _lastFireTime: number = 0;
    private _heroHeight: number = 0;
    private _collider: Collider2D = null;
    private _score: number = 0;
    private _level: number = 1;

    start() {
        // 监听触摸事件
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        // 初始位置设为当前节点位置
        this._targetPos.set(this.node.position);
        this._heroHeight = this.node.getComponent(UITransform).height;
        // 添加碰撞回调
        this._collider = this.node.getComponent(Collider2D);
        if (this._collider) {
            this._collider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
        // 初始化分数和等级
        const uiController = find("Canvas/UI").getComponent(GameUIController);
        uiController.setScore(this._score);
        uiController.setLevel(this._level);
        uiController.setHp(this.health);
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
        this.move(deltaTime);
        this.fire(deltaTime);
    }

    onDestroy() {
        // 取消事件监听
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
        if (this._collider) {
            this._collider.off(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
    }

    private move(deltaTime: number) {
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
    private fire(deltaTime: number) {
        this._lastFireTime += deltaTime;
        if (this._lastFireTime < this.fireRate) return;
        this.audioSource.playOneShot(this.fireAudioClip);
        this._lastFireTime = 0;
        const bullet = instantiate(this.bulletPrefab);
        bullet.setPosition(this.node.position.x, this.node.position.y + this._heroHeight / 2 + 20, 0);
        const controller = bullet.getComponent(BulletController);
        controller.direction = new Vec3(0, 1, 0);
        controller.collisionTag = 1;
        controller.damage = 10;
        controller.moveSpeed = 1000;
        this.node.parent.insertChild(bullet, 2);
    }

    public takeDamage(damage: number) {
        this.health -= damage;
        this.node.emit("hp_changed", this.health);

        // 被击闪红效果
        const sprite = this.node.getComponent(Sprite);
        if (sprite) {
            const originalColor = sprite.color.clone(); // 保存原始颜色
            sprite.color = new Color(200, 100, 100, 255); // 变红

            // 50ms后恢复原色
            this.scheduleOnce(() => {
                sprite.color = originalColor;
            }, 0.05);
        }

        if (this.health <= 0) {
            this._collider.enabled = false;
            this.node.getComponent(Animation).play("hero_blowup");
            this.node.getComponent(Animation).once(Animation.EventType.FINISHED, this.gameOver, this);
        }
    }

    public onEnemyKilled(enemy: EnemyController) {
        this._score += enemy.type * 10;
        this.node.emit("score_changed", this._score);
    }
    // 8 enemy
    // 16 enemy bullet
    private onBeginContact(self: Collider2D, other: Collider2D) {
        if (other.group === 8) {
            this.takeDamage(this.health);
        } else if (other.group === 16) {
            this.takeDamage(this.damage);
        }
    }

    private gameOver() {
        this.audioSource.playOneShot(this.gameOverAudioClip);
        // director.pause();
        director.loadScene("Main");
    }
}

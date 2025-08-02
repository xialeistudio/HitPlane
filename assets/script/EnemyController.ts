import { _decorator, Component, Node, Size, UITransform, find, ITriggerEvent, Animation, Sprite, Color, Collider2D, Contact2DType, Prefab, instantiate, Vec3 } from 'cc';
import { HeroController } from './HeroController';
import { BulletController } from './BulletController';
const { ccclass, property } = _decorator;

@ccclass('EnemyController')
export class EnemyController extends Component {
    @property(Number)
    type: number = 1;

    @property(Number)
    moveSpeed: number = 100;

    @property(Number)
    health: number = 100;

    @property(String)
    blowupAnimName: string = null;

    @property(String)
    flyAnimName: string = null;

    @property(String)
    hitAnimName: string = null;

    @property(Prefab)
    bulletPrefab: Prefab = null;

    @property(Number)
    fireRate: number = 1;

    @property(Number)
    damage: number = 10;

    @property(Number)
    powerupRate: number = 0.1;

    // 死亡状态标记，防止重复处理
    public isDead: boolean = false;

    private _stageSize: Size;
    private _spriteSize: Size;
    private _collider: Collider2D = null;
    private _lastFireTime: number = 0;
    private _heroController: HeroController = null;
    private _animation: Animation = null;

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
        this._spriteSize = this.node.getComponent(UITransform).contentSize;
        this._collider = this.node.getComponent(Collider2D);
        if (this._collider) {
            this._collider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
        this._heroController = find('Canvas/Hero').getComponent(HeroController);
        this._animation = this.node.getComponent(Animation);
    }

    update(deltaTime: number) {
        this.node.setPosition(this.node.position.x, this.node.position.y - this.moveSpeed * deltaTime, 0);
        if (this.node.position.y < -this._stageSize.height - this._spriteSize.height) {
            this.node.destroy();
        }
        this.fire(deltaTime);
    }
    onDestroy() {
        if (this._collider) {
            this._collider.off(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
    }

    public takeDamage(damage: number) {
        // 防止死亡敌机继续受伤
        if (this.isDead) {
            return;
        }

        this.health -= damage;
        this.playHitAnim();

        if (this.health <= 0) {
            this.isDead = true; // 立即标记为已死亡
            this._collider.enabled = false;
            console.log(`💥 敌机死亡 Type${this.type} (isDead: ${this.isDead})`);
            this.node.getComponent(Animation).play(this.blowupAnimName);
            this.node.getComponent(Animation).once(Animation.EventType.FINISHED, () => {
                console.log(`🎬 死亡动画结束，通知Hero击杀 Type${this.type}`);
                this._heroController.onEnemyKilled(this.node);
                this.node.destroy();
            });
        }
    }
    // 4 Hero子弹
    // 2 Hero
    private onBeginContact(self: Collider2D, other: Collider2D) {
        if (other.group === 4) {
            other.node.destroy();
            this.takeDamage(this._heroController.damage);
        }
        if (other.group === 2) {
            this.takeDamage(this.health);
        }
    }

    private fire(deltaTime: number) {
        this._lastFireTime += deltaTime;
        if (this._lastFireTime < this.fireRate) return;
        this._lastFireTime = 0;
        const bullet = instantiate(this.bulletPrefab);
        bullet.setPosition(this.node.position.x, this.node.position.y - this._spriteSize.height / 2 - 20, 0);
        const controller = bullet.getComponent(BulletController);
        controller.direction = new Vec3(0, -1, 0);
        controller.damage = this.damage;
        controller.moveSpeed = 400;
        this.node.parent.insertChild(bullet, 0);
    }

    private playHitAnim() {
        const sprite = this.node.getComponent(Sprite);
        if (!sprite) return;
        if (this.hitAnimName) {
            this._animation.play(this.hitAnimName);
            this._animation.once(Animation.EventType.FINISHED, () => {
                this.flyAnimName && this._animation.play(this.flyAnimName);
            });
            return;
        }

        const originalColor = sprite.color.clone(); // 保存原始颜色
        sprite.color = new Color(150, 100, 100, 255); // 变红
        // 50ms后恢复原色
        this.scheduleOnce(() => {
            sprite.color = originalColor;
        }, 0.05);
    }
}


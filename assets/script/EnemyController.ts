import { _decorator, Component, Node, Size, UITransform, find, ITriggerEvent, Animation, Sprite, Color, Collider2D, Contact2DType } from 'cc';
import { HeroController } from './HeroController';
const { ccclass, property } = _decorator;

@ccclass('EnemyController')
export class EnemyController extends Component {
    @property(Number)
    moveSpeed: number = 100;

    @property(Number)
    health: number = 100;

    @property(String)
    blowupAnimName: string = "enemy1_blowup";

    private _stageSize: Size;
    private _spriteSize: Size;
    private _collider: Collider2D = null;

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
        this._spriteSize = this.node.getComponent(UITransform).contentSize;
        this._collider = this.node.getComponent(Collider2D);
        if (this._collider) {
            this._collider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
    }

    update(deltaTime: number) {
        this.node.setPosition(this.node.position.x, this.node.position.y - this.moveSpeed * deltaTime, 0);
        if (this.node.position.y < -this._stageSize.height - this._spriteSize.height) {
            this.node.destroy();
        }
    }
    onDestroy() {
        if (this._collider) {
            this._collider.off(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
    }

    public takeDamage(damage: number) {
        this.health -= damage;

        // 被击闪红效果
        const sprite = this.node.getComponent(Sprite);
        if (sprite) {
            const originalColor = sprite.color.clone(); // 保存原始颜色
            sprite.color = new Color(150, 100, 100, 255); // 变红

            // 50ms后恢复原色
            this.scheduleOnce(() => {
                sprite.color = originalColor;
            }, 0.05);
        }

        if (this.health <= 0) {
            this._collider.enabled = false;
            this.node.getComponent(Animation).play(this.blowupAnimName);
            this.node.getComponent(Animation).once(Animation.EventType.FINISHED, () => {
                this.node.destroy();
            });
        }
    }
    // 4 Hero子弹
    // 2 Hero
    private onBeginContact(self: Collider2D, other: Collider2D) {
        if (other.group === 4) {
            this.takeDamage(10);
        }
        if (other.group === 2) {
            this.takeDamage(this.health);
        }
    }
}


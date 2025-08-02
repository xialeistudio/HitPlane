import { _decorator, Component, Node, Size, UITransform, find, ITriggerEvent, Animation, Sprite, Color, Collider2D, Contact2DType, Prefab, instantiate, Vec3, Graphics } from 'cc';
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

    @property(Boolean)
    showHealthBar: boolean = true;  // 是否显示血条

    // 死亡状态标记，防止重复处理
    public isDead: boolean = false;

    private _stageSize: Size;
    private _spriteSize: Size;
    private _collider: Collider2D = null;
    private _lastFireTime: number = 0;
    private _heroController: HeroController = null;
    private _animation: Animation = null;
    private _maxHealth: number = 0;       // 最大血量
    private _healthBarNode: Node = null;  // 血条节点
    private _healthBarGraphics: Graphics = null; // 血条绘制组件

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
        this._spriteSize = this.node.getComponent(UITransform).contentSize;
        this._collider = this.node.getComponent(Collider2D);
        if (this._collider) {
            this._collider.on(Contact2DType.BEGIN_CONTACT, this.onBeginContact, this);
        }
        this._heroController = find('Canvas/Hero').getComponent(HeroController);
        this._animation = this.node.getComponent(Animation);

        // 记录最大血量
        this._maxHealth = this.health;

        // 创建血条（如果启用）
        if (this.showHealthBar) {
            this.createHealthBar();
        }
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

        // 清理血条
        if (this._healthBarNode) {
            this._healthBarNode.destroy();
        }
    }

    public takeDamage(damage: number) {
        // 防止死亡敌机继续受伤
        if (this.isDead) {
            return;
        }

        this.health -= damage;
        this.playHitAnim();

        // 更新血条
        this.updateHealthBar();

        if (this.health <= 0) {
            this.isDead = true; // 立即标记为已死亡
            this._collider.enabled = false;

            // 隐藏血条
            if (this._healthBarNode) {
                this._healthBarNode.active = false;
            }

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

    /**
     * 创建敌机血条
     */
    private createHealthBar() {
        // 创建血条节点
        this._healthBarNode = new Node('HealthBar');
        this._healthBarNode.setParent(this.node);

        // 设置血条位置（敌机下方）
        const yOffset = -this._spriteSize.height / 2 - 10; // 距离敌机底部8像素
        this._healthBarNode.setPosition(0, yOffset, 0);

        // 添加Graphics组件用于绘制弧形血条
        this._healthBarGraphics = this._healthBarNode.addComponent(Graphics);

        // 添加UITransform组件
        const transform = this._healthBarNode.addComponent(UITransform);
        transform.setContentSize(this._spriteSize.width, 10); // 根据sprite宽度调整

        // 初始绘制血条
        this.updateHealthBar();
    }

    /**
 * 更新血条显示 - 绘制弧形血条
 */
    private updateHealthBar() {
        if (!this._healthBarGraphics || this.isDead) return;

        // 计算血量百分比
        const healthPercent = Math.max(0, this.health / this._maxHealth);

        // 清除之前的绘制
        this._healthBarGraphics.clear();

        // 只有有血量时才绘制
        if (healthPercent <= 0) return;

        // 弧形参数 - 根据敌机宽度调整
        const spriteWidth = this._spriteSize.width;
        const arcWidth = spriteWidth;      // 弧形宽度为sprite的80%
        const arcHeight = 8;                     // 弧形高度
        const barThickness = 2;                  // 血条厚度

        // 计算弧形路径点
        const segments = 20; // 弧形分段数，越多越平滑
        const points: Vec3[] = [];

        for (let i = 0; i <= segments; i++) {
            const t = i / segments * healthPercent; // 根据血量百分比截断
            const x = (t - 0.5) * arcWidth;         // X坐标从-arcWidth/2到+arcWidth/2
            const y = Math.pow(2 * t - 1, 2) * arcHeight; // 抛物线形状向下弯曲
            points.push(new Vec3(x, y, 0));
        }

        // 绘制弧形血条
        this._healthBarGraphics.lineWidth = barThickness;
        this._healthBarGraphics.strokeColor = new Color(231, 76, 60, 255); // 红色血条
        this._healthBarGraphics.lineCap = Graphics.LineCap.ROUND; // 圆形端点

        // 开始绘制路径
        if (points.length > 1) {
            this._healthBarGraphics.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                this._healthBarGraphics.lineTo(points[i].x, points[i].y);
            }
            this._healthBarGraphics.stroke();
        }
    }
}


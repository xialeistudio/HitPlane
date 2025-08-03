import { _decorator, Component, input, Input, EventTouch, Vec3, UITransform, Node, Prefab, instantiate, AudioSource, ITriggerEvent, Color, Sprite, Animation, Collider2D, Contact2DType, AudioClip, director, find, Label, tween, UIOpacity } from 'cc';
import { BulletController } from './BulletController';
import { GameUIController } from './GameUIController';
import { EnemyController } from './EnemyController';
import { PowerupController, PowerupType } from './PowerupController';
const { ccclass, property } = _decorator;

@ccclass('HeroController')
export class HeroController extends Component {
    @property(Prefab)
    bulletPrefab: Prefab = null;
    @property(Number)
    maxFireRate: number = 0.15;

    moveSpeed: number = 1000;

    fireRate: number = 0.5;


    bulletCount: number = 1;      // 当前子弹数量

    maxBulletCount: number = 5;   // 最多5发并排

    health: number = 100;

    damage: number = 10;

    @property(AudioSource)
    audioSource: AudioSource;

    @property(AudioClip)
    fireAudioClip: AudioClip = null;
    @property(AudioClip)
    gameOverAudioClip: AudioClip = null;

    @property(Prefab)
    powerupPrefab: Prefab = null;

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

        // 多重子弹射击
        this.createBullets();
    }

    /**
     * 创建多重子弹
     */
    private createBullets() {
        const startX = this.node.position.x;
        const startY = this.node.position.y + this._heroHeight / 2 + 20;

        if (this.bulletCount === 1) {
            // 单发子弹
            this.createSingleBullet(startX, startY, 0);
        } else {
            // 多发子弹：平均分布
            const spacing = 30; // 子弹间距
            const totalWidth = (this.bulletCount - 1) * spacing;
            const leftMost = startX - totalWidth / 2;

            for (let i = 0; i < this.bulletCount; i++) {
                const bulletX = leftMost + i * spacing;
                this.createSingleBullet(bulletX, startY, 0);
            }
        }
    }

    /**
     * 创建单个子弹
     */
    private createSingleBullet(x: number, y: number, z: number) {
        const bullet = instantiate(this.bulletPrefab);
        bullet.setPosition(x, y, z);

        const controller = bullet.getComponent(BulletController);
        controller.direction = new Vec3(0, 1, 0);
        controller.collisionTag = 1;
        controller.damage = this.damage;  // 使用当前伤害值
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

    public onEnemyKilled(enemy: Node) {
        const controller = enemy.getComponent(EnemyController);
        // 计算积分（基础分数 × 关卡系数）
        const baseScore = controller.type * 10;
        const levelBonus = Math.floor(baseScore * (this._level - 1) * 0.5); // 每关增加50%积分
        this._score += baseScore + levelBonus;
        this.node.emit("score_changed", this._score);

        // 检查是否击杀BOSS（Enemy2）来升级
        if (controller.type === 2) {
            console.log(`💀 BOSS击杀！准备升级到关卡 ${this._level + 1}`);
            this.levelUp();
        }

        // PowerUp掉落检查
        if (Math.random() < controller.powerupRate) {
            this.spawnPowerup(enemy);
        }
    }

    /**
 * 关卡升级系统
 */
    private levelUp() {
        this._level++;

        console.log(`🎉 关卡升级至 ${this._level}！`);

        // 显示关卡升级效果
        this.showLevelUpEffect();

        // 发送关卡变化事件
        this.node.emit("level_changed", this._level);
    }

    /**
     * 显示关卡升级效果
     */
    private showLevelUpEffect() {
        // 创建大号的关卡升级飘字
        const floatingNode = new Node('LevelUpText');
        const label = floatingNode.addComponent(Label);
        const uiOpacity = floatingNode.addComponent(UIOpacity);
        const transform = floatingNode.addComponent(UITransform);

        // 设置升级文字样式
        label.string = `🎉 关卡 ${this._level} 🎉`;
        label.fontSize = 48;
        label.color = new Color(255, 215, 0); // 金黄色

        // 设置节点属性
        transform.setContentSize(300, 80);
        floatingNode.setPosition(0, 100, 0); // 屏幕中央上方
        uiOpacity.opacity = 255;

        // 添加到场景
        this.node.parent.addChild(floatingNode);

        // 升级特效动画
        tween(floatingNode)
            .parallel(
                // 放大出现效果
                tween(floatingNode)
                    .set({ scale: new Vec3(0.5, 0.5, 1) })
                    .to(0.3, { scale: new Vec3(1.2, 1.2, 1) }, { easing: 'backOut' })
                    .to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'quartOut' })
                    .delay(1.0)
                    .to(0.3, { scale: new Vec3(0.8, 0.8, 1) }, { easing: 'quartIn' }),

                // 透明度效果
                tween(uiOpacity)
                    .delay(1.5)
                    .to(0.5, { opacity: 0 }, { easing: 'quartOut' })
            )
            .call(() => {
                floatingNode.destroy();
            })
            .start();
    }
    // 8 enemy
    // 16 enemy bullet
    private onBeginContact(self: Collider2D, other: Collider2D) {
        if (other.group === 8) {
            const enemyController = other.node.getComponent(EnemyController);
            this.takeDamage(enemyController.damage * 5); // 碰撞伤害5倍
        } else if (other.group === 16) {
            const bulletController = other.node.getComponent(BulletController);
            this.takeDamage(bulletController.damage);
        } else if (other.group === 32) {
            this.onPowerup(other.node);
        }
    }

    private gameOver() {
        this.audioSource.playOneShot(this.gameOverAudioClip);
        director.loadScene("Main");
    }

    private spawnPowerup(enemy: Node) {
        const position = enemy.getPosition();
        const powerup = instantiate(this.powerupPrefab);
        console.log("spawnPowerup", powerup);
        powerup.setPosition(position.x, position.y, 0);
        const controller = powerup.getComponent(PowerupController);
        controller.type = Math.floor(Math.random() * 4) + 1;
        this.node.parent.insertChild(powerup, 2);
    }

    /**
     * PowerUp数值策划:
     * 
     * 🩸 HP回复: +20 (无上限)
     * 💥 伤害提升: +5 (无上限，渐进式成长)
     * 🔫 射速提升: 每次-0.05秒，最快0.1秒 (10倍射速)
     * 🎯 多重子弹: 最多5发并排射击
     */
    private onPowerup(powerup: Node) {
        const controller = powerup.getComponent(PowerupController);
        if (!controller) {
            console.error('PowerupController not found!');
            powerup.destroy();
            return;
        }

        let powerupName = '';
        let powerupValue = 0;

        // 关卡系数：每关增加20%效果，但有上限避免过度强化
        const levelMultiplier = 1 + Math.min((this._level - 1) * 0.2, 2.0); // 最高300%

        switch (controller.type) {
            case PowerupType.INCREASE_HP:
                // 🩸 HP回复: 基础15-30，关卡加成
                const baseHp = Math.floor(Math.random() * 16) + 15; // 15-30
                const hpBonus = Math.floor(baseHp * levelMultiplier);
                this.health = Math.min(this.health + hpBonus, 999);
                powerupName = 'HP回复';
                powerupValue = hpBonus;
                if (this._level > 1) {
                    powerupName = `💫${powerupName}`;  // 高关卡添加特效标识
                }
                break;

            case PowerupType.INCREASE_BULLET_COUNT:
                if (this.bulletCount < this.maxBulletCount) {
                    this.bulletCount++;
                    powerupName = '多重子弹';
                    powerupValue = 1;
                } else {
                    // 已达上限，转换为关卡加成伤害
                    const baseDamage = Math.floor(Math.random() * 1) + 4; // 1-5
                    const damageBonus = Math.floor(baseDamage * levelMultiplier);
                    this.damage += damageBonus;
                    powerupName = '伤害强化';
                    powerupValue = damageBonus;
                    if (this._level > 1) {
                        powerupName = `💫${powerupName}`;
                    }
                }
                break;

            case PowerupType.INCREASE_DAMAGE:
                // 💥 伤害提升: 基础3-8，关卡加成
                const baseDamage = Math.floor(Math.random() * 6) + 3; // 3-8
                const damageBonus = Math.floor(baseDamage * levelMultiplier);
                this.damage += damageBonus;
                powerupName = '攻击力';
                powerupValue = damageBonus;
                if (this._level > 1) {
                    powerupName = `💫${powerupName}`;
                }
                break;

            case PowerupType.INCREASE_FIRE_RATE:
                if (this.fireRate > this.maxFireRate) {
                    // 🔫 射速提升: 基础0.03-0.08，关卡加成
                    const baseSpeed = Math.random() * 0.05 + 0.03; // 0.03-0.08
                    const speedIncrease = baseSpeed * levelMultiplier;
                    this.fireRate = Math.max(this.fireRate - speedIncrease, this.maxFireRate);
                    powerupName = '射速提升';
                    powerupValue = Math.round((1 / this.fireRate) * 10) / 10;
                    if (this._level > 1) {
                        powerupName = `💫${powerupName}`;
                    }
                } else {
                    // 已达上限，转换为关卡加成伤害
                    const baseDamage = Math.floor(Math.random()) + 4; // 1-5
                    const damageBonus = Math.floor(baseDamage * levelMultiplier);
                    this.damage += damageBonus;
                    powerupName = '极限强化';
                    powerupValue = damageBonus;
                    if (this._level > 1) {
                        powerupName = `💫${powerupName}`;
                    }
                }
                break;
        }

        // 显示PowerUp效果
        this.showPowerupEffect(powerupName, powerupValue);

        // 更新UI显示
        this.updatePowerupUI();

        powerup.destroy();
    }

    /**
     * 显示PowerUp效果文字
     */
    private showPowerupEffect(name: string, value: number) {
        // 创建飘字效果
        this.createFloatingText(`${name} +${value}`, this.node.position);
    }

    /**
     * 创建飘字效果
     * @param text 显示文字
     * @param startPos 起始位置 
     */
    private createFloatingText(text: string, startPos: Vec3) {
        // 创建文字节点
        const floatingNode = new Node('FloatingText');
        const label = floatingNode.addComponent(Label);
        const uiOpacity = floatingNode.addComponent(UIOpacity);
        const transform = floatingNode.addComponent(UITransform);

        // 设置文字样式
        label.string = text;
        label.fontSize = 32;
        label.color = this.getFloatingTextColor(text);

        // 设置节点属性
        transform.setContentSize(200, 50);
        floatingNode.setPosition(startPos.x, startPos.y + 30, 0); // 稍微向上偏移
        uiOpacity.opacity = 255;

        // 添加到场景
        this.node.parent.addChild(floatingNode);

        // 飘字动画
        this.playFloatingAnimation(floatingNode);
    }

    /**
     * 根据文字内容获取颜色
     */
    private getFloatingTextColor(text: string): Color {
        if (text.includes('HP') || text.includes('血')) {
            return new Color(46, 204, 113); // 绿色 - 生命
        } else if (text.includes('攻击') || text.includes('伤害')) {
            return new Color(231, 76, 60);  // 红色 - 攻击
        } else if (text.includes('射速') || text.includes('极限')) {
            return new Color(241, 196, 15); // 黄色 - 速度
        } else if (text.includes('子弹') || text.includes('多重')) {
            return new Color(52, 152, 219); // 蓝色 - 子弹
        } else {
            return new Color(155, 89, 182); // 紫色 - 默认
        }
    }

    /**
     * 播放飘字动画
     */
    private playFloatingAnimation(node: Node) {
        const uiOpacity = node.getComponent(UIOpacity);
        const startPos = node.position.clone();

        // 组合动画：向上移动 + 淡出 + 缩放效果
        tween(node)
            .parallel(
                // 向上飘移
                tween(node).to(1.5, {
                    position: new Vec3(startPos.x, startPos.y + 120, 0)
                }, { easing: 'quartOut' }),

                // 透明度变化：先保持1秒，然后0.5秒淡出
                tween(uiOpacity)
                    .delay(1.0)
                    .to(0.5, { opacity: 0 }, { easing: 'quartOut' }),

                // 缩放效果：先放大再缩小
                tween(node)
                    .to(0.2, { scale: new Vec3(1.2, 1.2, 1) }, { easing: 'backOut' })
                    .to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'quartOut' })
                    .delay(0.5)
                    .to(0.5, { scale: new Vec3(0.8, 0.8, 1) }, { easing: 'quartIn' })
            )
            .call(() => {
                // 动画结束后销毁节点
                node.destroy();
            })
            .start();
    }

    /**
     * 更新PowerUp相关UI显示
     */
    private updatePowerupUI() {
        // 发送血量变化事件
        this.node.emit("hp_changed", this.health);

        // 发送PowerUp状态变化事件
        this.node.emit("powerup_changed", {
            damage: this.damage,
            fireRate: this.fireRate,
            bulletCount: this.bulletCount,
            maxFireRate: this.maxFireRate,
            maxBulletCount: this.maxBulletCount
        });
    }
}

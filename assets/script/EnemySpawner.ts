import { _decorator, Component, find, instantiate, Node, Prefab, Size, UITransform, Vec2, Color, Sprite } from 'cc';
import { EnemyController } from './EnemyController';
const { ccclass, property } = _decorator;

/**
 * 敌机数值策划设计理念:
 * 
 * 🎯 **关卡难度策略**：
 *   - 保持生成频率稳定，维持游戏节奏
 *   - 主要通过属性强化 (血量、伤害、速度) 增加挑战
 *   - BOSS频率适度提升，增加关卡压力感
 * 
 * 🛸 Enemy1 (小型战机) - 炮灰单位
 *   - 固定刷新 (0.8s) 维持基础节奏
 *   - 关卡强化：速度+10%/关，血量+25%/关，伤害+20%/关
 *   - 策略：数量恒定，单体威胁递增
 * 
 * ⚡ Enemy3 (精英战机) - 中坚力量  
 *   - 固定刷新 (6s) 保持战术节奏
 *   - 平衡型强化，考验玩家技术进步
 * 
 * 🚀 Enemy2 (重型BOSS) - 关卡节点
 *   - 动态刷新 (30s→20s) 唯一频率变化
 *   - 击杀BOSS = 关卡升级
 *   - 关卡压力的主要来源
 */
interface EnemyConfig {
    prefab: () => Prefab;
    interval: () => number;
    lastSpawnTime: () => number;
    setLastSpawnTime: (time: number) => void;
    blowupAnimName: string;
    flyAnimName: string;
    hitAnimName: string;
    type: number;
    health: number;
    moveSpeed: number;
    fireRate: number;
    damage: number;
    powerupRate: number;
}

@ccclass('EnemySpawner')
export class EnemySpawner extends Component {
    @property(Prefab)
    enemyPrefab1: Prefab = null;

    @property(Prefab)
    enemyPrefab2: Prefab = null;

    @property(Prefab)
    enemyPrefab3: Prefab = null;

    enemy1SpawnInterval: number = 0.5;    // 🛸 小兵: 0.5秒 - 持续压力
    enemy2SpawnInterval: number = 60;     // 🚀 BOSS: 60秒 - 定期高威胁
    enemy3SpawnInterval: number = 6;      // ⚡ 精英: 6秒 - 中等威胁

    private _lastEnemy1SpawnTime: number = 0;
    private _lastEnemy2SpawnTime: number = 0;
    private _lastEnemy3SpawnTime: number = 0;
    private _stageSize: Size;
    private _heroNode: Node;
    private _currentLevel: number = 1;    // 当前关卡

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
        this._heroNode = find('Canvas/Hero');

        // 监听Hero的关卡变化事件
        if (this._heroNode) {
            this._heroNode.on("level_changed", this.onLevelChanged, this);
        }
    }

    onDestroy() {
        // 取消事件监听
        if (this._heroNode) {
            this._heroNode.off("level_changed", this.onLevelChanged, this);
        }
    }

    /**
     * 响应关卡变化事件
     */
    private onLevelChanged(level: number) {
        this._currentLevel = level;
        console.log(`🎯 敌机强化！当前关卡: ${level}`);

        // 调整生成间隔（关卡越高，敌人出现越频繁）
        this.adjustSpawnIntervals();
    }

    /**
 * 根据关卡调整敌机生成间隔
 * 策划理念：保持节奏稳定，主要通过属性强化增加难度
 */
    private adjustSpawnIntervals() {
        // 🛸 小兵：保持固定频率，维持游戏基础节奏
        this.enemy1SpawnInterval = 0.5;  // 保持不变

        // 🚀 BOSS：稍微增加频率作为关卡压力点（最快20秒）
        this.enemy2SpawnInterval = Math.max(30 - (this._currentLevel - 1) * 0.5, 20);

        // ⚡ 精英：保持固定频率，避免屏幕过于拥挤
        this.enemy3SpawnInterval = 6;   // 保持不变

        console.log(`📊 关卡${this._currentLevel}生成间隔: 小兵${this.enemy1SpawnInterval}s(固定), BOSS${this.enemy2SpawnInterval}s, 精英${this.enemy3SpawnInterval}s(固定)`);
    }

    /**
     * 计算关卡强化系数
     * @param baseValue 基础数值
     * @param growthRate 成长率（每关增长百分比）
     * @param maxMultiplier 最大倍数上限
     */
    private getLevelScaledValue(baseValue: number, growthRate: number = 0.15, maxMultiplier: number = 3.0): number {
        const multiplier = 1 + Math.min((this._currentLevel - 1) * growthRate, maxMultiplier - 1);
        return Math.floor(baseValue * multiplier);
    }

    update(deltaTime: number) {
        this.spawnEnemy1(deltaTime);
        this.spawnEnemy2(deltaTime);
        this.spawnEnemy3(deltaTime);
    }

    // 敌机配置接口
    private readonly enemyConfigs: { [key: number]: EnemyConfig } = {
        1: { // 🛸 小型战机 - 快速轻装单位 
            prefab: () => this.enemyPrefab1,
            interval: () => this.enemy1SpawnInterval,
            lastSpawnTime: () => this._lastEnemy1SpawnTime,
            setLastSpawnTime: (time: number) => this._lastEnemy1SpawnTime = time,
            blowupAnimName: "enemy1_blowup",
            flyAnimName: null,
            hitAnimName: null,
            type: 1,
            health: 10,          // 一击必杀
            moveSpeed: 350,      // 移动很快
            fireRate: 3.0,       // 攻击频率低
            damage: 5,           // 伤害较低
            powerupRate: 0.05    // 5% - 小兵量大，低掉落率避免泛滥
        },
        2: { // 🚀 重型BOSS - 慢速重装单位
            prefab: () => this.enemyPrefab2,
            interval: () => this.enemy2SpawnInterval,
            lastSpawnTime: () => this._lastEnemy2SpawnTime,
            setLastSpawnTime: (time: number) => this._lastEnemy2SpawnTime = time,
            blowupAnimName: "enemy2_blowup",
            flyAnimName: "enemy2_fly",
            hitAnimName: "enemy2_hit",
            type: 2,
            health: 200,         // 血量很厚
            moveSpeed: 80,       // 移动缓慢
            fireRate: 0.8,       // 攻击频率很高（危险！）
            damage: 25,          // 伤害很高
            powerupRate: 1
        },
        3: { // ⚡ 精英战机 - 平衡型单位
            prefab: () => this.enemyPrefab3,
            interval: () => this.enemy3SpawnInterval,
            lastSpawnTime: () => this._lastEnemy3SpawnTime,
            setLastSpawnTime: (time: number) => this._lastEnemy3SpawnTime = time,
            blowupAnimName: "enemy3_blowup",
            flyAnimName: null,
            hitAnimName: "enemy3_hit",
            type: 3,
            health: 100,         // 中等血量
            moveSpeed: 180,      // 中等速度
            fireRate: 1.5,       // 中等攻击频率
            damage: 15,          // 中等伤害
            powerupRate: 0.3    // 30% - 精英单位，中等奖励概率
        }
    };

    private spawnEnemy1(deltaTime: number) {
        this.spawnEnemyByType(1, deltaTime);
    }

    private spawnEnemy2(deltaTime: number) {
        this.spawnEnemyByType(2, deltaTime);
    }

    private spawnEnemy3(deltaTime: number) {
        this.spawnEnemyByType(3, deltaTime);
    }

    /**
     * 通用敌机生成方法
     */
    private spawnEnemyByType(enemyType: number, deltaTime: number) {
        const config = this.enemyConfigs[enemyType];
        if (!config) return;

        // 检查生成间隔
        const currentTime = config.lastSpawnTime() + deltaTime;
        if (currentTime < config.interval()) {
            config.setLastSpawnTime(currentTime);
            return;
        }

        config.setLastSpawnTime(0);

        // 创建敌机
        const enemy = instantiate(config.prefab());
        const enemyController = enemy.getComponent(EnemyController);

        // 根据关卡强化敌机属性
        enemyController.type = config.type;
        enemyController.health = this.getLevelScaledValue(config.health, 0.25, 4.0);    // 血量每关+25%，最高4倍
        enemyController.moveSpeed = this.getLevelScaledValue(config.moveSpeed, 0.10, 2.0); // 速度每关+10%，最高2倍
        enemyController.fireRate = Math.max(config.fireRate - (this._currentLevel - 1) * 0.1, 0.3); // 射速加快，最快0.3秒
        enemyController.damage = this.getLevelScaledValue(config.damage, 0.20, 3.0);     // 伤害每关+20%，最高3倍
        enemyController.powerupRate = config.powerupRate;
        enemyController.flyAnimName = config.flyAnimName;
        enemyController.hitAnimName = config.hitAnimName;
        enemyController.blowupAnimName = config.blowupAnimName;

        // 血条显示策略：小兵不显示，BOSS和精英显示
        enemyController.showHealthBar = config.type !== 1; // Enemy1(小兵)不显示血条
        // 设置生成位置
        this.setEnemySpawnPosition(enemy);

        // 添加到场景
        this.node.addChild(enemy);
    }

    /**
     * 计算并设置敌机生成位置
     */
    private setEnemySpawnPosition(enemy: Node) {
        const enemyTransform = enemy.getComponent(UITransform);
        const spriteWidth = enemyTransform.width;
        const spriteHeight = enemyTransform.height;

        // 计算有效范围（精灵完全在舞台内）
        const minX = -this._stageSize.width / 2 + spriteWidth / 2;
        const maxX = this._stageSize.width / 2 - spriteWidth / 2;
        const randomX = Math.random() * (maxX - minX) + minX;

        // Y位置设置在屏幕上方，确保敌人从上方完全进入
        const spawnY = this._stageSize.height / 2 + spriteHeight / 2;

        enemy.setPosition(randomX, spawnY, 0);
    }
}


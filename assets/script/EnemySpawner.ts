import { _decorator, Component, find, instantiate, Node, Prefab, Size, UITransform, Vec2 } from 'cc';
import { EnemyController } from './EnemyController';
const { ccclass, property } = _decorator;

/**
 * 敌机数值策划设计理念:
 * 
 * 🛸 Enemy1 (小型战机) - 炮灰单位
 *   - 高频刷新 (0.8s) 提供持续压力
 *   - 移动快速 (350) 难以瞄准
 *   - 一击必杀 (10血) 给玩家成就感
 *   - 低伤害 (5) 单体威胁小
 * 
 * ⚡ Enemy3 (精英战机) - 中坚力量  
 *   - 中频刷新 (6s) 阶段性挑战
 *   - 平衡属性 考验玩家技术
 *   - 中等伤害 (15) 需要重视
 * 
 * 🚀 Enemy2 (重型BOSS) - 终极威胁
 *   - 低频刷新 (25s) 营造紧张感
 *   - 超高血量 (800) 需持续输出
 *   - 高伤害+高射速 极度危险
 *   - 移动缓慢 (80) 给予反击机会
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

    @property(Number)
    enemy1SpawnInterval: number = 0.8;    // 🛸 小兵: 0.8秒 - 持续压力
    @property(Number)
    enemy2SpawnInterval: number = 30;     // 🚀 BOSS: 25秒 - 定期高威胁
    @property(Number)
    enemy3SpawnInterval: number = 6;      // ⚡ 精英: 6秒 - 中等威胁

    private _lastEnemy1SpawnTime: number = 0;
    private _lastEnemy2SpawnTime: number = 0;
    private _lastEnemy3SpawnTime: number = 0;
    private _stageSize: Size;

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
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
            powerupRate: 0.05    // 8% - 小兵量大，低掉落率避免泛滥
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
            health: 800,         // 血量很厚
            moveSpeed: 80,       // 移动缓慢
            fireRate: 0.8,       // 攻击频率很高（危险！）
            damage: 25,          // 伤害很高
            powerupRate: 0.5    // 85% - BOSS击杀奖励，几乎必掉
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
            health: 150,         // 中等血量
            moveSpeed: 180,      // 中等速度
            fireRate: 1.5,       // 中等攻击频率
            damage: 15,          // 中等伤害
            powerupRate: 0.2    // 30% - 精英单位，中等奖励概率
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

        // 配置敌机属性
        enemyController.type = config.type;
        enemyController.health = config.health;
        enemyController.moveSpeed = config.moveSpeed;
        enemyController.fireRate = config.fireRate;
        enemyController.damage = config.damage;
        enemyController.flyAnimName = config.flyAnimName;
        enemyController.hitAnimName = config.hitAnimName;
        enemyController.blowupAnimName = config.blowupAnimName;
        enemyController.powerupRate = config.powerupRate;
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


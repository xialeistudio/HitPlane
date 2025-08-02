import { _decorator, Component, find, instantiate, Node, Prefab, Size, UITransform, Vec2 } from 'cc';
import { EnemyController } from './EnemyController';
const { ccclass, property } = _decorator;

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
    enemy1SpawnInterval: number = 1;
    @property(Number)
    enemy2SpawnInterval: number = 60;
    @property(Number)
    enemy3SpawnInterval: number = 10;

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
        1: {
            prefab: () => this.enemyPrefab1,
            interval: () => this.enemy1SpawnInterval,
            lastSpawnTime: () => this._lastEnemy1SpawnTime,
            setLastSpawnTime: (time: number) => this._lastEnemy1SpawnTime = time,
            blowupAnimName: "enemy1_blowup",
            flyAnimName: null,
            hitAnimName: null,
            type: 1,
            health: 10,
            moveSpeed: 200,
            fireRate: 2,
            damage: 10
        },
        2: {
            prefab: () => this.enemyPrefab2,
            interval: () => this.enemy2SpawnInterval,
            lastSpawnTime: () => this._lastEnemy2SpawnTime,
            setLastSpawnTime: (time: number) => this._lastEnemy2SpawnTime = time,
            blowupAnimName: "enemy2_blowup",
            flyAnimName: "enemy2_fly",
            hitAnimName: "enemy2_hit",
            type: 2,
            health: 500,
            moveSpeed: 50,
            fireRate: 2,
            damage: 10
        },
        3: {
            prefab: () => this.enemyPrefab3,
            interval: () => this.enemy3SpawnInterval,
            lastSpawnTime: () => this._lastEnemy3SpawnTime,
            setLastSpawnTime: (time: number) => this._lastEnemy3SpawnTime = time,
            blowupAnimName: "enemy3_blowup",
            flyAnimName: null,
            hitAnimName: "enemy3_hit",
            type: 3,
            health: 100,
            moveSpeed: 100,
            fireRate: 2,
            damage: 10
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

        console.log('spawn enemy', config);
        // 配置敌机属性
        enemyController.type = config.type;
        enemyController.health = config.health;
        enemyController.moveSpeed = config.moveSpeed;
        enemyController.fireRate = config.fireRate;
        enemyController.damage = config.damage;
        enemyController.flyAnimName = config.flyAnimName;
        enemyController.hitAnimName = config.hitAnimName;
        enemyController.blowupAnimName = config.blowupAnimName;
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


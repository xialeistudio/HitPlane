import { _decorator, Component, find, instantiate, Node, Prefab, Size, UITransform, Vec2 } from 'cc';
import { EnemyController } from './EnemyController';
const { ccclass, property } = _decorator;

@ccclass('EnemySpawner')
export class EnemySpawner extends Component {
    @property(Prefab)
    enemyPrefab1: Prefab = null;

    @property(Number)
    spawnInterval: number = 1;

    private _lastSpawnTime: number = 0;
    private _stageSize: Size;

    start() {
        this._stageSize = find('Canvas').getComponent(UITransform).contentSize;
    }

    update(deltaTime: number) {
        this._lastSpawnTime += deltaTime;
        if (this._lastSpawnTime < this.spawnInterval) return;
        this._lastSpawnTime = 0;
        const enemy = instantiate(this.enemyPrefab1);
        const enemyController = enemy.getComponent(EnemyController);
        enemyController.blowupAnimName = "enemy1_blowup";
        enemyController.health = 10;
        enemyController.moveSpeed = 300;
        enemyController.fireRate = 3;

        // 获取敌人精灵大小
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
        this.node.addChild(enemy);
    }
}


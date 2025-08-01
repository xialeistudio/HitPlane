import { _decorator, Component, director, Label, Node, Sprite } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('GameUIController')
export class GameUIController extends Component {
    @property(Label)
    private scoreLabel: Label = null;
    @property(Label)
    private levelLabel: Label = null;
    @property(Label)
    private hpLabel: Label = null;
    @property(Sprite)
    private pauseSprite: Sprite = null;
    @property(Node)
    private heroNode: Node = null;
    @property(Node)
    private pauseUINode: Node = null;

    start() {
        this.heroNode.on("score_changed", this.setScore, this);
        this.heroNode.on("level_changed", this.setLevel, this);
        this.heroNode.on("hp_changed", this.setHp, this);
        this.pauseSprite.node.on(Node.EventType.TOUCH_START, this.onPause, this);
        this.pauseUINode.active = false;
    }

    update(deltaTime: number) {

    }

    public setScore(score: number) {
        this.scoreLabel.string = `Score ${score}`;
    }

    public setLevel(level: number) {
        this.levelLabel.string = `Level ${level}`;
    }

    public setHp(hp: number) {
        this.hpLabel.string = `HP ${hp}`;
    }

    private onPause() {
        director.pause();
        this.pauseUINode.active = true;
    }
}


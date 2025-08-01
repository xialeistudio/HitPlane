import { _decorator, Component, Label, Node } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('GameUIController')
export class GameUIController extends Component {
    @property(Label)
    private scoreLabel: Label = null;
    @property(Label)
    private levelLabel: Label = null;
    @property(Label)
    private hpLabel: Label = null;

    @property(Node)
    private heroNode: Node = null;

    start() {
        this.heroNode.on("score_changed", this.setScore, this);
        this.heroNode.on("level_changed", this.setLevel, this);
        this.heroNode.on("hp_changed", this.setHp, this);
    }

    update(deltaTime: number) {

    }

    onDestroy() {
        this.heroNode.off("score_changed", this.setScore, this);
        this.heroNode.off("level_changed", this.setLevel, this);
        this.heroNode.off("hp_changed", this.setHp, this);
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
}


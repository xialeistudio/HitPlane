import { _decorator, AudioSource, Button, Component, director, find, Node, Slider } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('PauseUIController')
export class PauseUIController extends Component {
    @property(Slider)
    private bgmSlider: Slider = null;
    @property(Slider)
    private effectSlider: Slider = null;
    @property(Button)
    private resumeButton: Button = null;
    @property(Button)
    private restartButton: Button = null;

    private _bgmAudioSource: AudioSource = null;
    private _effectAudioSource: AudioSource = null;

    onEnable() {
        this.resumeButton.node.on(Node.EventType.TOUCH_START, this.onResumeClicked, this);
        this.restartButton.node.on(Node.EventType.TOUCH_START, this.onRestartClicked, this);
        this.bgmSlider.node.on("slide", this.onBgmSliderChanged, this);
        this.effectSlider.node.on("slide", this.onEffectSliderChanged, this);
        this._bgmAudioSource = find("BGM").getComponent(AudioSource);
        this._effectAudioSource = find("Canvas/Hero").getComponent(AudioSource);
    }

    update(deltaTime: number) {

    }

    private onBgmSliderChanged(slider: Slider) {
        this._bgmAudioSource.volume = slider.progress;
    }
    private onEffectSliderChanged(slider: Slider) {
        this._effectAudioSource.volume = slider.progress;
    }

    onDisable() {
        this.resumeButton.node.off(Node.EventType.TOUCH_START, this.onResumeClicked, this);
        this.restartButton.node.off(Node.EventType.TOUCH_START, this.onRestartClicked, this);
    }

    private onResumeClicked() {
        director.resume();
        this.node.active = false;
    }

    private onRestartClicked() {
        this.node.active = false;
        director.resume();
        director.loadScene("Main");
    }
}


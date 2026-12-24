import generators from "./generators";

const MUSIC_VOLUME = 0.5;
const MUSIC_FADE_IN_S = 1.5;
const MUSIC_FADE_OUT_S = 0.5;

export class SoundController {
    activated = true;
    ready = false;
    private _context = null;
    private _generators = null;
    failed = false;
    private _audioBuffers = [];
    private _initialized = false;
    private _music: AudioBufferSourceNode | null = null;
    private _musicGain: GainNode | null = null;
    constructor() {}

    init() {
        if (this._initialized !== false)
            throw new Error("SoundController can only be initialized once");
        this._initialized = true;
        try {
            this._context = new AudioContext();
            for (const generator of generators) {
                this._audioBuffers[generator.name] = generator.buffer(this._context);
            }
            this.ready = true;
        } catch (e) {
            console.error(e);
            this._context = null;
            this.failed = true;
        }

        this.ready = true;
    }

    /**
     * Browsers keep audio suspended until the player has touched the page or pressed a key, and
     * iOS suspends it again after e.g. a phone call. Must be called from an input event.
     */
    unlock() {
        if (this._context == null || this._context.state === "running") return;
        this._context.resume().catch((e) => console.debug("could not resume sound", e));
    }

    /** Plays the sound over and over, until stopMusic is called */
    startMusic(id: string) {
        if (this._music != null || !(this._context instanceof AudioContext)) return;
        const gain = this._context.createGain();
        const now = this._context.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(MUSIC_VOLUME, now + MUSIC_FADE_IN_S);
        gain.connect(this._context.destination);
        this._music = this._context.createBufferSource();
        this._music.buffer = this._audioBuffers[id];
        this._music.loop = true;
        this._music.connect(gain);
        this._music.start(0);
        this._musicGain = gain;
    }

    stopMusic() {
        if (this._music == null) return;
        const end = this._context.currentTime + MUSIC_FADE_OUT_S;
        const { gain } = this._musicGain;
        // the volume it has now, as it may still be fading in
        gain.setValueAtTime(gain.value, this._context.currentTime);
        gain.cancelScheduledValues(this._context.currentTime + 0.001);
        gain.linearRampToValueAtTime(0, end);
        this._music.stop(end);
        this._music = null;
    }

    get allSoundKeys() {
        return Object.keys(this._audioBuffers);
    }

    playSound(id, { throwErrors = false } = {}) {
        if (this.failed == true) {
            return false;
        }
        if (this.activated !== true) {
            console.debug("sound deactivated");
            return false;
        }
        console.debug("playSound:" + id);
        if (this.ready !== true) {
            console.warn("tried to play sound before ready");
            return false;
        }
        if (!(this._context instanceof AudioContext)) {
            console.debug("tried to play sound with an invalid AudioContext");
            return false;
        }
        try {
            const source = this._context.createBufferSource(); // creates a sound source
            source.loop = false;
            source.buffer = this._audioBuffers[id];
            source.playbackRate.value = 1.0;
            // tell the source which sound to play
            source.connect(this._context.destination); // connect the source to the context's destination (the speakers)
            source.start(0); // play the source now
            const timeout = (source.buffer.length / this._context.sampleRate) * 1000 + 100;
            setTimeout(() => source.disconnect(), timeout);
            return true;
        } catch (e) {
            console.warn(e);
            if (throwErrors) throw e;
            return false;
        }
    }
}

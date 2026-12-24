import { noteToFreq } from "./notes";

export default function Sound(audioContext: AudioContext) {
    const sampleDuration = 15;
    const sampleRate = audioContext.sampleRate;
    const sampleLength = sampleRate * sampleDuration;
    const buffer = audioContext.createBuffer(1, sampleLength, sampleRate);

    const data = buffer.getChannelData(0);

    const tick = 60 / 128;

    track1(tick, data, sampleRate);
    track2(tick, data, sampleRate);
    addEcho(data, Math.round(sampleRate * tick * 1.5), 0.22);

    return buffer;
}

function track1(tick, data, sampleRate) {
    const delay = Math.floor(sampleRate * (tick / 2));

    const scale = function (start, count, scales) {
        for (let i = 0; i < count; i++) {
            const noteNumber = scales[i % scales.length];
            note(data, start, noteToFreq(noteNumber), 0.8, sampleRate);
            start += delay;
        }
        return start;
    };

    let start = 0;

    start = scale(start, 8, [64, 69, 72]);
    start = scale(start, 8, [64, 69, 71]);
    start = scale(start, 8, [65, 69, 72]);
    start = scale(start, 4, [64, 69, 74]);
    start = scale(start, 4, [67, 72, 76]);

    start = scale(start, 8, [65, 69, 74]);
    start = scale(start, 8, [65, 69, 72]);
    start = scale(start, 8, [64, 69, 72]);
    start = scale(start, 4, [64, 69, 71]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    start = scale(start, 4, [67, 72, 76]);
}

function track2(tick, data, sampleRate) {
    const delay = Math.floor(sampleRate * tick);
    const noteLength = tick * 0.95;

    const bass = function (start, count, noteNumber) {
        for (let i = 0; i < count; i++) {
            note2(
                data,
                start + Math.round(delay / 2),
                noteToFreq(noteNumber),
                noteLength,
                sampleRate,
            );
            note2(
                data,
                start + Math.round(delay / 2),
                noteToFreq(noteNumber + 12),
                noteLength,
                sampleRate,
            );
            start += delay;
        }
        return start;
    };

    let start = 0;

    start = bass(start, 4, 21);
    start = bass(start, 4, 23);
    start = bass(start, 4, 17);
    start = bass(start, 2, 21);
    start = bass(start, 2, 24);

    start = bass(start, 4, 26);
    start = bass(start, 4, 24);
    start = bass(start, 4, 21);
    start = bass(start, 2, 26);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    start = bass(start, 2, 24);
}

/** Adds to the sound. What goes past the end continues at the start, so the loop has no gap. */
function add(data: Float32Array, index: number, value: number) {
    data[index % data.length] += value;
}

/** A soft bell: starts gently and rings out */
function note(data: Float32Array, startIndex, freq, duration, sampleRate) {
    const length = Math.floor(sampleRate * duration);
    const attack = sampleRate * 0.015;
    const step = (2 * Math.PI * freq) / sampleRate;
    for (let i = 0; i < length; i++) {
        const left = 1 - i / length;
        const volume = 0.16 * Math.min(1, i / attack) * left * left * left;
        // the overtone fades sooner, which makes the sound rounder
        const wave = Math.sin(step * i) + 0.25 * left * left * Math.sin(2 * step * i);
        add(data, startIndex + i, wave * volume);
    }
}

/** A warm bass that swells and fades without clicks */
function note2(data: Float32Array, startIndex, freq, duration, sampleRate) {
    const length = Math.floor(sampleRate * duration);
    const attack = 0.12;
    const step = (2 * Math.PI * freq) / sampleRate;
    for (let i = 0; i < length; i++) {
        const position = i / length;
        const fade =
            position < attack
                ? Math.sin((position / attack) * (Math.PI / 2))
                : Math.cos(((position - attack) / (1 - attack)) * (Math.PI / 2));
        add(data, startIndex + i, Math.sin(step * i) * fade * 0.13);
    }
}

/** Repeats the whole sound once, more quietly */
function addEcho(data: Float32Array, delay: number, volume: number) {
    const original = data.slice();
    for (let i = 0; i < original.length; i++) add(data, i + delay, original[i] * volume);
}

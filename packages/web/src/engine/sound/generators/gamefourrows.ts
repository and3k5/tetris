import { noteToFreq } from "./notes";
import { note } from "./gamerow";

export default function Sound(audioContext: AudioContext) {
    const { sampleRate } = audioContext;
    const buffer = audioContext.createBuffer(1, sampleRate * 1.2, sampleRate);
    const data = buffer.getChannelData(0);

    const step = Math.floor(sampleRate * 0.07);
    [60, 64, 67, 72, 76, 79].forEach((number, i) => {
        note(data, i * step, noteToFreq(number), i === 5 ? 0.45 : 0.09, sampleRate);
    });

    return buffer;
}

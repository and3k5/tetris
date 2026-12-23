import { noteToFreq } from "./notes";
import { note } from "./gamerow";

export default function Sound(audioContext: AudioContext) {
    const { sampleRate } = audioContext;
    const buffer = audioContext.createBuffer(1, sampleRate * 0.3, sampleRate);
    const data = buffer.getChannelData(0);

    note(data, 0, noteToFreq(55), 0.06, sampleRate);
    note(data, Math.floor(sampleRate * 0.05), noteToFreq(62), 0.08, sampleRate);

    return buffer;
}

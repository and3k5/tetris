import { noteToFreq } from "./notes";
import { note } from "./gamerow";

export default function Sound(audioContext: AudioContext) {
    const { sampleRate } = audioContext;
    const buffer = audioContext.createBuffer(1, sampleRate * 0.2, sampleRate);
    const data = buffer.getChannelData(0);

    note(data, 0, noteToFreq(62), 0.05, sampleRate);

    return buffer;
}

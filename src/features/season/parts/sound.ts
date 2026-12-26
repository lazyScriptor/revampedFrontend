import { useLookStore } from "../useLook";

// Soft sounds, made by the browser: nothing to download. Silent until somebody turns them on.
let context: AudioContext | null = null;
function audio(): AudioContext | null {
  if (!useLookStore.getState().sound || typeof AudioContext === "undefined") return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

export function note(pitch: number, seconds = 0.9, volume = 0.1, after = 0) {
  const ac = audio();
  if (!ac) return;
  const tone = ac.createOscillator();
  const level = ac.createGain();
  const start = ac.currentTime + after;
  tone.frequency.value = pitch;
  level.gain.setValueAtTime(0, start);
  level.gain.linearRampToValueAtTime(volume, start + 0.008);
  level.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  tone.connect(level).connect(ac.destination);
  tone.start(start);
  tone.stop(start + seconds);
}

export function bell(pitch: number, after = 0) {
  note(pitch, 1.3, 0.1, after);
  note(pitch * 2.76, 0.5, 0.03, after);
}

/** Snow under a boot, ice under a finger. */
export function crunch(volume = 0.12, seconds = 0.12, pitch = 2600) {
  const ac = audio();
  if (!ac) return;
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.35 ? 1 : 0.25) * (1 - i / length);
  const source = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const level = ac.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = 0.7;
  level.gain.value = volume;
  source.connect(filter).connect(level).connect(ac.destination);
  source.start();
}

/** Something put down on the lorry. */
export function land() {
  note(110, 0.18, 0.22);
  bell(784 + Math.floor(Math.random() * 4) * 98);
}

export const jingle = () => [1319, 1319, 1319, 1319, 1568, 2093].forEach((pitch, i) => bell(pitch, [0, 0.13, 0.26, 0.45, 0.58, 0.71][i]));

export const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

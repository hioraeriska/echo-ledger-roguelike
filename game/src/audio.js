// audio.js — tiny WebAudio bleeps, no assets, mutable with M.
import { G } from "./state.js";

let ctx = null;
function tone(freq, dur = 0.09, type = "triangle", gain = 0.05, when = 0) {
  if (G.muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* audio is garnish, never a blocker */ }
}
export const sfx = {
  play: () => tone(520, 0.08),
  bank: () => { tone(392, 0.1); tone(587, 0.12, "triangle", 0.05, 0.07); },
  release: (chain = 1) => { tone(440 + chain * 110, 0.12, "square", 0.035); tone(880 + chain * 110, 0.14, "triangle", 0.05, 0.05); },
  hit: () => tone(150, 0.12, "sawtooth", 0.04),
  hurt: () => tone(110, 0.18, "sawtooth", 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.05, i * 0.1)),
  coin: () => { tone(988, 0.07, "square", 0.03); tone(1319, 0.1, "square", 0.03, 0.06); },
};

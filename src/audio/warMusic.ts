// 🥁 War music for the world boss's room (director 26 Nov: "war music in the boss room") — made in code with WebAudio, no
// music files: big war drums (taiko), snare rolls, a low drone, brass stabs on a minor march (Dm - Bb - C - A), a string
// ostinato and a slow choir pad. 8 bars loop, the second half fuller. warScore() writes bars into any audio context (the
// live game, or an offline one to render a sample file); WarMusic plays it live with a lookahead scheduler.
import { audioOut, audioState } from './sfx';

const BPM = 96, BAR = 60 / BPM * 4, STEP = BAR / 16;
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
// the march: chord roots (midi) + chord tones for each of the 8 bars
const PROG: number[][] = [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52], [50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]];
let noiseBuf: AudioBuffer | null = null;
function noise(c: BaseAudioContext) {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (noiseBuf = b);
}
function env(c: BaseAudioContext, out: AudioNode, t: number, a: number, peak: number, d: number) {
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g;
}
/** a war drum: a falling sine body + a thump of filtered noise */
function taiko(c: BaseAudioContext, out: AudioNode, t: number, v: number, f = 62) {
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.7);
  o.connect(env(c, out, t, 0.004, 0.9 * v, 0.75)); o.start(t); o.stop(t + 0.8);
  const n = c.createBufferSource(); n.buffer = noise(c); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
  n.connect(lp); lp.connect(env(c, out, t, 0.002, 0.5 * v, 0.18)); n.start(t, Math.random() * 0.5, 0.25);
}
function snare(c: BaseAudioContext, out: AudioNode, t: number, v: number) {
  const n = c.createBufferSource(); n.buffer = noise(c); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;
  n.connect(bp); bp.connect(env(c, out, t, 0.002, 0.32 * v, 0.14)); n.start(t, Math.random() * 0.5, 0.2);
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
  o.connect(env(c, out, t, 0.002, 0.18 * v, 0.1)); o.start(t); o.stop(t + 0.15);
}
/** a brass stab: stacked saws through a lowpass that opens and closes (the "blare") */
function brass(c: BaseAudioContext, out: AudioNode, t: number, notes: number[], len: number, v: number) {
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(2200, t + 0.08); lp.frequency.exponentialRampToValueAtTime(700, t + len);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.05); g.gain.setValueAtTime(0.12 * v, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  lp.connect(g); g.connect(out);
  for (const m of notes) for (const det of [-7, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + len + 0.05); }
}
function pluck(c: BaseAudioContext, out: AudioNode, t: number, m: number, v: number) {
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1600, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.18);
  o.connect(lp); lp.connect(env(c, out, t, 0.004, 0.07 * v, 0.2)); o.start(t); o.stop(t + 0.25);
}
function pad(c: BaseAudioContext, out: AudioNode, t: number, notes: number[], len: number, v: number) {
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 * v, t + len * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + len); g.connect(out);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(g);
  for (const m of notes) for (const [type, det] of [['triangle', -5], ['sine', 4]] as const) { const o = c.createOscillator(); o.type = type; o.frequency.value = hz(m + 12); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + len + 0.05); }
}
function drone(c: BaseAudioContext, out: AudioNode, t: number, root: number, len: number) {
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.3); g.gain.setValueAtTime(0.09, t + len - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + len); lp.connect(g); g.connect(out);
  for (const m of [root - 12, root - 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.connect(lp); o.start(t); o.stop(t + len + 0.05); }
}
// the drums of one bar (16 steps): 1 = big drum, 2 = high drum, s = snare
const DRUM_A = 'b..b..b.b..b.b..', DRUM_B = 'b.hb..b.bhhb.bhh';
/** write bars [from, from + n) of the score into the context, bar `from` starting at t0 */
export function warScore(c: BaseAudioContext, out: AudioNode, t0: number, from: number, n: number) {
  for (let k = 0; k < n; k++) {
    const bar = from + k, i = bar % 8, t = t0 + k * BAR, full = i >= 4, ch = PROG[i];
    const pat = full ? DRUM_B : DRUM_A;
    for (let s = 0; s < 16; s++) {
      const ts = t + s * STEP, p = pat[s];
      if (p === 'b') taiko(c, out, ts, s % 4 === 0 ? 1 : 0.7);
      else if (p === 'h') taiko(c, out, ts, 0.45, 110);
      if (s === 4 || s === 12) snare(c, out, ts, 0.8);
      if (i === 7 && s >= 12) snare(c, out, ts + STEP / 2, 0.5 + (s - 12) * 0.12);   // (the roll into the loop)
      pluck(c, out, ts, ch[0] + (s % 4 === 2 ? 12 : s % 8 === 6 ? 7 : 0), full ? 1 : 0.7);   // the string ostinato
    }
    drone(c, out, t, ch[0], BAR);
    brass(c, out, t, ch, STEP * 3, full ? 1 : 0.8);
    brass(c, out, t + STEP * 6, ch, STEP * 2, 0.7);
    if (full) brass(c, out, t + STEP * 10, [ch[0] + 12, ch[2]], STEP * 5, 0.9);
    pad(c, out, t, ch, BAR, full ? 1 : 0.6);
  }
}
export const WAR_BAR = BAR;

/** the live player: starts quietly, keeps ~2 bars scheduled ahead, fades out on stop */
export class WarMusic {
  private g: GainNode | null = null; private timer: ReturnType<typeof setInterval> | null = null; private next = 0; private bar = 0;
  start() {
    if (this.timer || !audioState.music) return;
    const a = audioOut(); if (!a) return;
    const g = a.c.createGain(); g.gain.setValueAtTime(0.0001, a.c.currentTime); g.gain.linearRampToValueAtTime(0.55, a.c.currentTime + 3); g.connect(a.out); this.g = g;
    this.next = a.c.currentTime + 0.15; this.bar = 0;
    const tick = () => { const c = a.c; if (!this.g) return; while (this.next < c.currentTime + BAR * 1.5) { warScore(c, this.g, this.next, this.bar, 1); this.next += BAR; this.bar++; } };
    tick(); this.timer = setInterval(tick, 400);
  }
  stop() {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    const g = this.g; this.g = null; if (!g) return;
    try { const t = g.context.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.2); setTimeout(() => { try { g.disconnect(); } catch { /* gone */ } }, 1500); } catch { /* closed */ }
  }
}

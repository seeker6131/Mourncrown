// 🥁 War music for the world boss's room (director 26 Nov: "war music in the boss room" → "more thrilling, fiercer") — made in
// code with WebAudio, no music files. 132 BPM D minor: driving 16th war drums (taiko + toms + snare flams + a shaker),
// a distorted low "braam" on the bar, distorted brass stabs on the off-beats, a 16th spiccato string ostinato, anvil hits,
// and every 4th bar a rising whoosh into a big impact. 8 bars loop, the second half fuller. warScore() writes bars into any
// audio context (the live game, or an offline one to render a sample file); WarMusic plays it live with a lookahead.
import { audioOut, audioState } from './sfx';

const BPM = 132, BAR = 60 / BPM * 4, STEP = BAR / 16;
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
// the progression (midi chord tones): Dm Dm Bb A | Dm Gm Bb A
const PROG: number[][] = [[50, 53, 57], [50, 53, 57], [46, 50, 53], [45, 49, 52], [50, 53, 57], [43, 46, 50], [46, 50, 53], [45, 49, 52]];
let noiseBuf: AudioBuffer | null = null;
function noise(c: BaseAudioContext) {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (noiseBuf = b);
}
const curves = new Map<number, Float32Array>();
function dist(c: BaseAudioContext, k: number) {
  let cv = curves.get(k);
  if (!cv) { cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = (1 + k) * x / (1 + k * Math.abs(x)); } curves.set(k, cv); }
  const w = c.createWaveShaper(); w.curve = cv; w.oversample = '2x'; return w;
}
function env(c: BaseAudioContext, out: AudioNode, t: number, a: number, peak: number, d: number) {
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g;
}
function nz(c: BaseAudioContext, t: number, len: number) { const n = c.createBufferSource(); n.buffer = noise(c); n.start(t, Math.random(), len); return n; }
/** a war drum: a falling sine body (a little driven) + a thump */
function taiko(c: BaseAudioContext, out: AudioNode, t: number, v: number, f = 58) {
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 2, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.6);
  const d = dist(c, 3); o.connect(d); d.connect(env(c, out, t, 0.003, 0.75 * v, 0.6)); o.start(t); o.stop(t + 0.7);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; nz(c, t, 0.2).connect(lp); lp.connect(env(c, out, t, 0.002, 0.55 * v, 0.12));
}
function tom(c: BaseAudioContext, out: AudioNode, t: number, v: number, f: number) {
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
  o.connect(env(c, out, t, 0.002, 0.4 * v, 0.22)); o.start(t); o.stop(t + 0.3);
}
function snare(c: BaseAudioContext, out: AudioNode, t: number, v: number) {
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.7; nz(c, t, 0.22).connect(bp); bp.connect(env(c, out, t, 0.001, 0.4 * v, 0.16));
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.07); o.connect(env(c, out, t, 0.001, 0.22 * v, 0.09)); o.start(t); o.stop(t + 0.14);
}
function shaker(c: BaseAudioContext, out: AudioNode, t: number, v: number) {
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; nz(c, t, 0.06).connect(hp); hp.connect(env(c, out, t, 0.004, 0.07 * v, 0.04));
}
/** an anvil / metal strike: inharmonic partials */
function anvil(c: BaseAudioContext, out: AudioNode, t: number, v: number) {
  for (const [f, a] of [[1120, 0.12], [1847, 0.08], [2731, 0.06], [3920, 0.04]]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 8; o.connect(bp); bp.connect(env(c, out, t, 0.001, a * v, 0.5)); o.start(t); o.stop(t + 0.55); }
}
/** the low "braam": a distorted saw cluster that opens up */
function braam(c: BaseAudioContext, out: AudioNode, t: number, root: number, len: number, v: number) {
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(120, t); lp.frequency.exponentialRampToValueAtTime(1300, t + 0.25); lp.frequency.exponentialRampToValueAtTime(260, t + len);
  const d = dist(c, 8), g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2 * v, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  lp.connect(d); d.connect(g); g.connect(out);
  for (const m of [root - 24, root - 17, root - 12]) for (const det of [-9, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + len + 0.05); }
}
/** a brass stab: driven saws through an opening filter */
function brass(c: BaseAudioContext, out: AudioNode, t: number, notes: number[], len: number, v: number) {
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(3200, t + 0.05); lp.frequency.exponentialRampToValueAtTime(900, t + len);
  const d = dist(c, 2.5), g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12 * v, t + 0.025); g.gain.setValueAtTime(0.1 * v, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  lp.connect(d); d.connect(g); g.connect(out);
  for (const m of notes) for (const det of [-8, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + len + 0.05); }
}
function spicc(c: BaseAudioContext, out: AudioNode, t: number, m: number, v: number) {
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.09);
  o.connect(lp); lp.connect(env(c, out, t, 0.002, 0.075 * v, 0.1)); o.start(t); o.stop(t + 0.14);
}
function choir(c: BaseAudioContext, out: AudioNode, t: number, notes: number[], len: number, v: number) {
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045 * v, t + 0.25); g.gain.setValueAtTime(0.045 * v, t + len - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + len); g.connect(out);
  const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 800; f1.Q.value = 1.2; f1.connect(g);   // ("aah" formant)
  for (const m of notes) for (const det of [-12, 0, 11]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m + 12); o.detune.value = det; o.connect(f1); o.start(t); o.stop(t + len + 0.05); }
}
/** a rising whoosh over `len`, then a big hit at its end */
function riser(c: BaseAudioContext, out: AudioNode, t: number, len: number) {
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(6000, t + len);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + len); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.03); nz(c, t, len + 0.05).connect(bp); bp.connect(g); g.connect(out);
  const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + len);
  const og = c.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.05, t + len); og.gain.linearRampToValueAtTime(0.0001, t + len + 0.03); o.connect(og); og.connect(out); o.start(t); o.stop(t + len + 0.05);
}
function impact(c: BaseAudioContext, out: AudioNode, t: number) {
  taiko(c, out, t, 1.4, 42);
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.4); o.connect(env(c, out, t, 0.005, 0.9, 1.5)); o.start(t); o.stop(t + 1.6);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5000, t); lp.frequency.exponentialRampToValueAtTime(300, t + 1.2); nz(c, t, 1.4).connect(lp); lp.connect(env(c, out, t, 0.002, 0.35, 1.2));
}
// drums per bar (16 steps): b = big drum, h = high drum, t/T = toms
const DR = ['b..hb.b.b..hb.bh', 'b.hhb.bhb.hhbbhh'];
const OST = [0, 0, 12, 0, 7, 0, 12, 7, 0, 0, 12, 0, 10, 7, 5, 7];   // the string ostinato (semitones over the root)
/** write bars [from, from + n) of the score into the context, bar `from` starting at t0 */
export function warScore(c: BaseAudioContext, out: AudioNode, t0: number, from: number, n: number) {
  for (let k = 0; k < n; k++) {
    const bar = from + k, i = bar % 8, t = t0 + k * BAR, full = i >= 4, ch = PROG[i], pat = DR[full ? 1 : 0];
    if (i === 0 || i === 4) impact(c, out, t);
    for (let s = 0; s < 16; s++) {
      const ts = t + s * STEP, p = pat[s];
      if (p === 'b') taiko(c, out, ts, s % 4 === 0 ? 1 : 0.75);
      else if (p === 'h') taiko(c, out, ts, 0.5, 96);
      if (s === 4 || s === 12) { snare(c, out, ts - 0.012, 0.35); snare(c, out, ts, 1); }   // (a flam on the backbeat)
      shaker(c, out, ts, s % 2 ? 0.6 : 1);
      spicc(c, out, ts, ch[0] + OST[s], s % 4 === 0 ? 1.2 : 0.8);
      if (full) spicc(c, out, ts, ch[0] + 12 + OST[(s + 8) % 16], 0.5);
      if ((i === 3 || i === 7) && s >= 8) tom(c, out, ts, 0.6 + (s - 8) * 0.06, 220 - (s - 8) * 14);   // (a tom run into the hit)
    }
    braam(c, out, t, ch[0], BAR * 0.95, full ? 1.1 : 0.9);
    for (const [s, len, v] of [[0, 2, 1], [3, 2, 0.8], [6, 1.5, 0.8], [10, 2, 0.9], [12, 3, 1]] as const) brass(c, out, t + s * STEP, full && s === 12 ? [ch[0] + 12, ch[1] + 12, ch[2]] : ch, STEP * len, v);
    if (full) { anvil(c, out, t + STEP * 8, 1); anvil(c, out, t + STEP * 14, 0.6); choir(c, out, t, ch, BAR, 1); }
    if (i === 3 || i === 7) riser(c, out, t, BAR);
  }
}
export const WAR_BAR = BAR;

/** the live player: fades in, keeps ~1.5 bars scheduled ahead, fades out on stop */
export class WarMusic {
  private g: GainNode | null = null; private timer: ReturnType<typeof setInterval> | null = null; private next = 0; private bar = 0;
  start() {
    if (this.timer || !audioState.music) return;
    const a = audioOut(); if (!a) return;
    const comp = a.c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3.5; comp.connect(a.out);
    const g = a.c.createGain(); g.gain.setValueAtTime(0.0001, a.c.currentTime); g.gain.linearRampToValueAtTime(0.5, a.c.currentTime + 2.5); g.connect(comp); this.g = g;
    this.next = a.c.currentTime + 0.15; this.bar = 0;
    const tick = () => { const c = a.c; if (!this.g) return; while (this.next < c.currentTime + BAR * 1.5) { warScore(c, this.g, this.next, this.bar, 1); this.next += BAR; this.bar++; } };
    tick(); this.timer = setInterval(tick, 300);
  }
  stop() {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    const g = this.g; this.g = null; if (!g) return;
    try { const t = g.context.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.2); setTimeout(() => { try { g.disconnect(); } catch { /* gone */ } }, 1500); } catch { /* closed */ }
  }
}

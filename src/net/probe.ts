// 🛟 Problem reports (director 27 Nov: "the game reports problems to the back office by itself" — the endless "please wait"
// of 26 Nov was found only because a player complained on Discord). This device sends: a script error (the first few of
// a session, each once), the "please wait" screen up for more than 30 s, and a minute of low frame rate (with the screen
// size and graphics chip, to see which machines struggle). Nothing personal; reports that cannot be sent wait in this
// browser and go with the next visit. The server keeps at most a few per player an hour (server/worker.ts /probe).
import type Phaser from 'phaser';
import { sendProbes } from './cloud';

export interface Probe { k: 'err' | 'stuck' | 'fps' | 'dng' | 'net'; at: number; m?: string; s?: string; ms?: number; fps?: number; dev?: string; where?: string; b?: string }
const KEY = 'mcProbe', MAX_KEEP = 10, MAX_ERR = 5, STUCK_MS = 30000, FPS_LOW = 25, FPS_EVERY = 10 * 60000;
declare const __BUILD__: string;
const build = () => { try { return __BUILD__; } catch { return '?'; } };

let queue: Probe[] = [], sending = false, errN = 0;
const seenErr = new Set<string>();
const load = () => { try { const q = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(q) ? q as Probe[] : []; } catch { return []; } };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(queue.slice(-MAX_KEEP))); } catch { /* private mode */ } };
async function flushProbes() {
  if (sending || !queue.length) return; sending = true;
  const out = queue.slice(0, MAX_KEEP);
  const okSent = await sendProbes(out).catch(() => false);
  if (okSent) queue = queue.slice(out.length);
  keep(); sending = false;
}
function add(p: Omit<Probe, 'at' | 'b'>) { queue.push({ ...p, at: Date.now(), b: build() }); if (queue.length > MAX_KEEP) queue = queue.slice(-MAX_KEEP); keep(); void flushProbes(); }

/** (Hizeds 29 Nov) a dungeon / tower result the server would not take, with its reason — the back office sees why */
export function probeNote(k: 'dng', m: string) { add({ k, m: m.slice(0, 300), where: whereOf() }); }
/** 📶 the links' last 10 minutes (net/netWatch.ts): drops, dead sockets found, how fast they came back */
export function netReport(m: string) { add({ k: 'net', m: m.slice(0, 300), where: whereOf() }); }
/** where the player is (active scenes + map), for the report */
let whereOf: () => string = () => '';
/** the device in a few words: screen, pixel ratio, graphics chip, browser */
function device(game: Phaser.Game): string {
  let gpu = '';
  try { const gl = (game.renderer as unknown as { gl?: WebGLRenderingContext }).gl; const ext = gl?.getExtension('WEBGL_debug_renderer_info'); if (gl && ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)).slice(0, 80); } catch { /* */ }
  const ua = navigator.userAgent, br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : 'other';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'other';
  return `${os} ${br} ${screen.width}x${screen.height}@${(devicePixelRatio || 1).toFixed(2)} ${gpu}`.trim();
}

export function probeInit(game: Phaser.Game, where: () => string) {
  whereOf = where; queue = load(); void flushProbes();
  const onErr = (m: string, s: string) => {
    const key = m.slice(0, 120); if (!m || seenErr.has(key) || errN >= MAX_ERR) return;
    if (/ResizeObserver|Script error\.?$|extension:\/\/|Java object is gone/.test(m) || /iabjs:\/\/|extension:\/\//.test(s)) return;   // (browser noise, not the game — e.g. the Facebook / Instagram in-app browser's own logger)
    seenErr.add(key); errN++;
    add({ k: 'err', m: m.slice(0, 200), s: s.split('\n').slice(0, 4).map(l => l.trim().replace(/https?:\/\/[^/]+\//, '')).join(' | ').slice(0, 300), where: whereOf() });
  };
  window.addEventListener('error', e => { if (e.message) onErr(e.message, String(e.error?.stack ?? `${e.filename}:${e.lineno}`)); });
  window.addEventListener('unhandledrejection', e => { const r = e.reason as { message?: string; stack?: string } | undefined; onErr(String(r?.message ?? r ?? ''), String(r?.stack ?? '')); });
  // the "please wait" screen (core/wait.ts) left up
  let waitFrom = 0, stuckSent = false;
  setInterval(() => {
    const on = !!document.getElementById('wait')?.classList.contains('on') && document.visibilityState === 'visible';
    if (!on) { waitFrom = 0; return; }
    if (!waitFrom) waitFrom = Date.now();
    if (!stuckSent && Date.now() - waitFrom > STUCK_MS) { stuckSent = true; add({ k: 'stuck', ms: Date.now() - waitFrom, where: whereOf(), dev: device(game) }); }
  }, 5000);
  // frame rate: a sample every 2 s; a whole minute below FPS_LOW (the tab in front, the game playing) = one report, at most every 10 min
  let samples: number[] = [], fpsSent = 0;
  setInterval(() => {
    if (document.visibilityState !== 'visible' || document.getElementById('wait')?.classList.contains('on')) { samples = []; return; }
    samples.push(game.loop.actualFps);
    if (samples.length < 30) return;
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length; samples = [];
    if (avg < FPS_LOW && Date.now() - fpsSent > FPS_EVERY) { fpsSent = Date.now(); add({ k: 'fps', fps: Math.round(avg), where: whereOf(), dev: device(game) }); }
  }, 2000);
  window.addEventListener('pagehide', () => { void flushProbes(); });
}

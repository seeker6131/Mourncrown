// 🧪 The skin trial room (director 7 Dec: "a test room on the buy page — a small map with monsters to hit"). Any player, any
// class, tries a skin on map 1 as a top-form hero of the skin's class. The game plays on a COPY of the hero: nothing is sent
// to the server (play.send refuses 'trial'), nothing is saved (saveGame does nothing), and the server's own news goes to the
// real hero (play.apply). Leaving — the button, a portal, dying, any other map — puts the real hero back, in the village,
// and asks the server for its copy again.
import { runtime } from './events';
import type { GameState } from './state';

/** the map the trial plays on (map 1: weak monsters) */
export const TRIAL_STAGE = 1;
export const trial = { on: false, real: null as GameState | null, skin: '' };
/** the hero the server's answers belong to: the real one, even during a trial */
export const realState = (): GameState | null => trial.real ?? runtime.state;
/** start: `make` turns the copy into the trial hero */
export function trialBegin(skin: string, make: (copy: GameState) => void): boolean {
  const s = runtime.state; if (!s || trial.on) return false;
  const copy = structuredClone(s) as GameState; make(copy);
  trial.real = s; trial.skin = skin; trial.on = true; runtime.state = copy;
  return true;
}
/** the real hero back (true = a trial was on) */
export function trialEnd(): boolean {
  if (!trial.on) return false;
  runtime.state = trial.real; trial.real = null; trial.on = false; trial.skin = '';
  return true;
}

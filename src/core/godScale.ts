// ✦ "Divine rebirth" numbers (director 3 Dec: "god-form damage numbers must be grand — like being reborn; HP tens of
// thousands, ATK tens of thousands"). In the god form every combat number the player sees is shown ×GOD_SCALE: the hero's
// ATK / MATK / DEF / HP, the items' numbers, damage dealt and taken, heals and shields, the HP numbers of monsters.
// Only the view: every rule (server too) keeps its own numbers, so the balance is exactly the same — nothing can break.
import { S } from './events';
import { activeTier } from '../systems/stats';
export const GOD_SCALE = 10;
/** (director 3 Dec: "gods may go down to the old maps, but there the numbers stay as before") only on the divine maps */
let onGodMap = false;
export const setGodMap = (on: boolean) => { onGodMap = on; };
/** ×10 while the local hero wears the god form (the fifth form, Lv100) AND stands in the divine lands / the sky stairs */
export const godK = () => { try { return onGodMap && activeTier(S()) >= 4 ? GOD_SCALE : 1; } catch { return 1; } };
/** a number as the player sees it */
export const gN = (n: number) => Math.round(n * godK());

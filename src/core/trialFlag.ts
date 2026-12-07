// 🧪 Is the skin trial on? (its own file with no imports: the save code — also used by the server's tests — reads it
// without pulling in the game engine; core/trial.ts runs the trial)
import type { GameState } from './state';
export const trial = { on: false, real: null as GameState | null, skin: '' };

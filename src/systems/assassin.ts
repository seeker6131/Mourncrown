// 🗡 The assassin class (director 10 Dec: "a free skin for whoever moves to this class"). The welcome skin sk_n_wel is given
// once a hero becomes an assassin — from the villager (advanceClass) or with the class ticket — and worn at once.
// The server alone gives it (server/handlers.ts advanceClass / classTicket); owning it once is enough (never a second copy).
import type { GameState } from '../core/state';
export const ASN_SKIN = 'sk_n_wel';
type SS = GameState & { skins?: string[]; skinOn?: Record<string, string>; asnGift?: number };
/** give the welcome skin if this hero is an assassin and never had it; true = given now */
export function asnWelcome(s: GameState, now = Date.now()): boolean {
  const p = s as SS;
  if (s.cls !== 'assassin' || p.asnGift || (p.skins ?? []).includes(ASN_SKIN)) return false;
  (p.skins ??= []).push(ASN_SKIN); (p.skinOn ??= {}).assassin = ASN_SKIN; p.asnGift = now;
  return true;
}

// 🗡 (director 10 Dec: "different from the sword — and harder") the assassin's own rules, monsters only (never PvP):
/** แทงข้างหลัง: a blow from behind the monster (±60° of straight behind the way it faces) — the shadow step lands behind */
export const ASN_BACK = 1.3;
/** เลือดไหล: an assassin skill leaves this share of its hit as bleed, over ASN_BLEED_TICKS ticks; the bleed drains life back */
export const ASN_BLEED = 0.24, ASN_BLEED_TICKS = 3, ASN_BLEED_MS = 1000, ASN_BLEED_LEECH = 0.3;
/** ตราประทับเงา: these skills mark their target; ASN_MARK_HITS more hits within ASN_MARK_MS burst it for power × ATK (+ splash) */
export const ASN_MARK: Record<string, number> = { n3_mark: 2.5, n5_doom: 3.5 };
export const ASN_MARK_HITS = 5, ASN_MARK_MS = 8000, ASN_MARK_R = 60, ASN_MARK_SPLASH = 0.5;
/** ประหาร: these skills hit a foe below ASN_EXEC_HP of its HP this many times harder */
export const ASN_EXEC: Record<string, number> = { n4_execute: 1.8, n5_reaper: 1.5 };
export const ASN_EXEC_HP = 0.3;
/** how much these rules can add to an assassin's damage at most (server/worker.ts heroDps: the room's damage cap allows it) */
export const ASN_EXTRA_DPS = 0.55;   // (+0.1: the vanish's 1.5 s ambush window — director 11 Dec)
/** 🗡 (director 11 Dec, BaNaNa's idea, choice A) after the ambush, every hit for ASN_AMB_MS more is a sure crit, ×(1 + ASN_AMB_NEXT) */
export const ASN_AMB_MS = 1500, ASN_AMB_NEXT = 0.4;

/** 🗡 เงาอมตะ (director 16 Dec: "take dodge out of the game — put in something that really helps"): a killing blow leaves the
 *  assassin at 1 HP, untouchable UND_INV_MS, hidden at once; then it waits undCdMs(level) (90 s at Lv1 → 45 s at Lv10; PvP ×2) */
export const UND_INV_MS = 2000, UND_PVP_K = 2;
export const undCdMs = (lv: number) => Math.max(45, 90 - (Math.max(1, lv) - 1) * 5) * 1000;

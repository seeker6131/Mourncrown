# 🌑 Divine content — Lv90+ (rewritten 4 Dec 2026 from the code)

**The code is the source of truth: `src/systems/divine.ts`.** Everything valuable is decided on the server (kills, drops,
crafting, the room's HP); the game only shows it. Update this file whenever a number there changes.

## Divine power (พลังเทพ, DP) — `divineParts(s)` / `divinePower(s)`
| source | DP |
|---|---|
| level (`dpOfLevel`) | Lv90 = 30 … +2 a level … Lv100 = 50 (below Lv90: 0) |
| god form worn now (tier 4, `isGodForm`) | 50 (`DP_GOD`) |
| each glory star (`paraView(s).lv`) | 1 (`DP_STAR`) |
| GOD Set (set `divine`) worn: 2 / 3+ pieces | 10 / 25 — ×2 in god form |
| each worn awakened piece (`blessDp`) | 6 a stage (Legend 4) + 2 per upgrade above +10 |
| each worn GOD piece (`godUpDp`, director 4 Dec) | 2 per upgrade above +10 (+15 = 10; all 5 = 50) |

Used ONLY in divine content (maps 510 / 520 / 530 and the sky dungeon 550). PvP and the old maps never see it.
- Damage dealt there — `divK(dp, req)`: `1 + dp/100` when dp ≥ req, else `(1 + dp/100) · max(0.05, (dp/req)²)`.
- Damage taken there — `takeK(dp, req)`: ×`1 + min(1, (req − dp)/req)` below the requirement (up to ×2), ×1 otherwise.
- Numbers ×10 on screen (display only) for form 5 in the divine lands / sky stairs: `src/core/godScale.ts` (`setGodMap`).

## The three maps (`DIV_MAP`, room-run, Lv95+ may enter any)
| n | req DP | mob Lv | mob HP | mob ATK | DEF | 🪶 feather chance |
|---|---|---|---|---|---|---|
| 510 | 40 | 115 | 160,000 | 3,000 | 104 | 4% |
| 520 | 120 | 125 | 320,000 | 4,000 | 113 | 6% |
| 530 | 200 | 135 | 650,000 | 5,300 | 122 | 8% |

- Elites (gold): HP ×3, ATK ×1.5 (`ELITE_K`). Kill EXP / gold ×4 of a normal map of the same level (`DIV_EXP_K`).
- Map names on screen: `mapName` in `src/world/stages.ts` (land + I–X, never numbers).
- Food: the divine maps eat 8 per 5 minutes (`stageFood` in `src/systems/supplies.ts`).

### Map boss (`divBoss`)
- Every 15 minutes (`DIV_BOSS_EVERY`). HP fixed when it appears, never grows mid-fight:
  `REF_DPS (25,000) × divK(req, req) × 150 s × (3 + 0.7 × heroes in the room, max 8)`. ATK = map ATK × 1.5 (4 Dec: monsters −⅓, boss ×1.8 → ×1.5 — Lv95+ heroes died in 2.5–5 s to 4 monsters).
- At 50% HP: a 15 s shield worth 10% of max HP; not broken in time = a blast of 60% of every hero's max HP (`SHIELD_BLAST`).
- At 25% HP: enraged.
- ❤ god heart: the one who strikes it down always; helpers with ≥5% of the damage 25% of the time (`HEART_HELP_*`).

## Sky dungeon "บันไดสู่สรวง" (n 550)
- 20 tiers, Lv90+, 3 runs a day (Thai day). Highest tier open: `floor(stars / 10) + 1` (`skyMaxTier`). Tier req DP = 10 × (tier − 1).
- 3 waves × 6 monsters + the boss (`SKY_NEED` = 19 must be seen dying). Time limit 300 s, fastest believable clear 40 s.
- Monster (`skyMob`): HP 60,000 × 1.15^(t−1) · ATK 3,500 × 1.08^(t−1) · DEF 100 + 2t · EXP 6,000 + 600t.
- Boss (`skyBoss`): monster HP ×20, ATK ×1.6, EXP ×40, gold ×20. Enrages at 3 minutes: ×3 damage.
- Loot (`skyLoot`): ✨ skylight 2 + ⌊t/2⌋ · tier 10+: ❤ heart 15% + 1% a tier above 10 · tier 15+: 👑 crown shard 20%.
- Gold per cleared tier (`skyGold`): 20,000 + 5,000 × tier.

## Materials
| item | from |
|---|---|
| 🪶 mat_feather | divine map monsters 4% / 6% / 8% |
| ✨ mat_skylight | sky dungeon |
| ❤ mat_godheart | map boss, sky dungeon tier 10+ |
| 👑 mat_crown | sky dungeon tier 15+ |

## ✦ Divine awakening (เตาหลอมเทพ) — `forgeBless`
- Lv100, Legend / SL gear only (weapon, armor, helmet, boots, accessory), never a GOD piece.
- 5 stages, +10% of the piece's numbers each → full = +50%.

| stage | 🪶 | ✨ | ❤ | gold | 🪨 stone (village store) | pieces burned |
|---|---|---|---|---|---|---|
| 1 | 20 | 0 | 0 | 500,000 | 0 | 1 |
| 2 | 40 | 0 | 0 | 1,000,000 | 0 | 1 |
| 3 | 60 | 5 | 0 | 2,000,000 | 1,500 | 2 |
| 4 | 80 | 10 | 1 | 3,000,000 | 3,000 | 2 |
| 5 | 100 | 20 | 2 | 5,000,000 | 6,000 | 3 |

- Burned pieces: same rarity and slot, lowest upgrade first; never worn, awakened, set or GOD pieces (`fodderFor`).
- 10 👑 crown shards → title "skycrown" (`forgeCrown`).

## ⚜ GOD Set — dropped, never crafted
- 8 items: one weapon per class line (god_sword / god_staff / god_bow / god_hammer) + armor, helmet, boots, amulet. Set id `divine`.
- Numbers: the SL ones ×1.5. Tradeable / market (director 4 Dec — was bound). The weekly drop limit still holds.
- Drop chance per kill (`GOD_DROP`, halved 4 Dec): monster 0.005% · elite 0.1% · map boss: striker 2%, helper with 5%+ 0.5%.
- At most **1 piece a character a week** (Monday 00:00 Bangkok) — `GOD_WEEK_MAX`, counted on the server (`godWeekTake`).
- Which piece: one of the five slots at random; the weapon is the hero's own class line (`godPiece`).

## Related systems (4 Dec)
- 🌳 Star tree: 300 stars, 3 branches of up to 200 — `src/systems/paragon.ts`; first reset free, then 💎300; no effect in PvP.
- 🏛 Temple of the gods (village x410 y262): 4 ways in + the inscribed stone (Lv100 guide) — `src/ui/templeDom.ts`.
- 🏘 Buildings Lv6–10 for Lv100 heroes (feathers + food) — `GOD_BLD_*` in `src/data/buildings.ts`.
- ⚔ Guild war: a damage ceiling per hero (god form ×1.2) — `src/systems/war.ts`.

## ✦ Divine potions (4 Dec) — `src/systems/potions.ts`
- `hp_potion_g` ยาฟื้นพลังเทพ: 45% of max HP · `mp_potion_g` ยามานาเทพ: 60% of max MP.
- Made from old potions (bag → the potion → ✦ button, server-checked `potUpgrade`): 3 big or 8 small of the same kind + 1,500 gold each (`GOD_POT`). Never sold in the shop.
- By the FORM (director 4 Dec): the god form drinks them first (old ones only when none are left); other forms never (`potGodForm`).
- Also sold in the village shop: 2,000 gold, 20 a day each. Upgrade gold = shop price − the old potions' shop price (big + small may mix), so buying old ones to upgrade is never cheaper.
- Icons `potion_hp_g` / `potion_mp_g` (PixelLab). The potion button shows the potion it drinks next and its count.

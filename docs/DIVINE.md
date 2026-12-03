# 🌑 Divine content (director 3 Dec 2026) — Lv90+ up to 200 glory stars

Everything is server-decided (rewards, drops, crafting, the room's HP); the numbers here are the source of truth for
`src/systems/divine.ts`.

## Divine power (พลังเทพ, DP) — `divinePower(s)`
| source | DP |
|---|---|
| god form active (tier 4) | 50 |
| each glory star (para.lv) | 1 |
| divine set worn 2 / 3 pieces | 10 / 25 (×2 in god form) |
| each worn SL piece blessed with god hearts (`dv`) | 10 + 2 per upgrade above +10 |

Used ONLY in divine content (the 3 maps + the sky dungeon). PvP / old maps never see it.

Damage dealt there: `divK(dp, req)` = `1 + dp/100` when dp ≥ req, else `(1 + dp/100) · max(0.05, (dp/req)²)` →
gold numbers, big and real (the one choke point `TdCombat.hurtMon`; the room's hit budget uses the same K).
Damage taken there: ×`1 + min(1, (req − dp)/req)` below the requirement, ×1 otherwise.

## The 3 maps (room-run like the Fallen Heaven, CH 1–3, Lv95+ may enter any)
| n | name | req DP | mob Lv | mob HP | mob ATK | boss |
|---|---|---|---|---|---|---|
| 510 | ☁ ลานเมฆทอง | 40 | 115 | 160k | 4.5k | bs9 อัครเทวดาหกปีก |
| 520 | ⚡ วิหารสายฟ้า | 120 | 125 | 320k | 6k | bs10 เทพอสนี |
| 530 | ✨ บัลลังก์ดวงดาว | 200 | 135 | 650k | 8k | bs11 ราชันย์ดวงดาว |
Bosses: HP fixed at spawn (≈5 heroes at the requirement × 150 s; +70%/hero in the room, up to 8), never grows mid-fight.
At 50%: a 15 s shield (10% max HP) — not broken = a big blast on everyone (no heal). At 25%: enraged, +30% attack speed.
Every 15 minutes.

## Sky dungeon "บันไดสู่สรวง" (n 550) — straight lane to the right over the clouds
Tier 1–20, unlocked `floor(stars/10)+1`, Lv90+, 3 runs a day. Tier req DP = 10·(t−1).
Mob HP 60k·1.15^(t−1); boss = mob × 20 (bs8 / bs12 / bs13 by tier); boss enrage at 3 min (×3 damage).

## Materials & crafting (เตาหลอมเทพ)
| item | from |
|---|---|
| 🪶 mat_feather | divine map monsters 4% / 6% / 8% (elite ×5) |
| ✨ mat_skylight | sky dungeon (more on high tiers) |
| ❤ mat_godheart | map boss (killer always, helpers ≥5% share 25%), dungeon boss tier 10+ 15% (+1%/tier) |
| 👑 mat_crown | dungeon boss tier 15+ 20% |
Recipes: GOD Set piece = 100 feather + 30 skylight + 1M gold (its own item god_*: SL tier, the SL numbers ×1.5, crit / speed ×1.25; the slot is chosen, weapon = own class; never dropped, never blessed) · bless an SL piece = 3 heart +
500k gold · 10 crown = title "👑 ผู้สืบทอดบัลลังก์สวรรค์".
GOD Set: 2 pcs ATK +20% HP +20% · 3 pcs ATK +35% HP +35% DEF +25% crit +10% (land sets top out at +15%) + the DP above. Slot: the normal SL frame and glow, a 'GodSet' mark in the generated pixel font.

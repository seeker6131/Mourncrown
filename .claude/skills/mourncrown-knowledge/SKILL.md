---
name: mourncrown-knowledge
description: The whole Mourncrown game at a glance — what every system is, which file owns it, map numbers, classes, rarities, server objects, database tables, back-office routes, money rules, and the lessons from past bugs. Read it before answering any question about the game or touching any code, together with mourncrown-dev (how to work) and pixellab-art (art).
---

# Mourncrown — the game, all of it (map of knowledge)

Thai mobile-first online action RPG (top-down 3/4 pixel art, dark forest). Phaser 3 + TypeScript (Vite) on the client;
Cloudflare Worker + Durable Objects + D1 on the server. Live at https://mourncrown.com · back office https://mourncrown.com/admin2/
· server https://mourncrown.egowenit.workers.dev (`/online` = players now). ~25-35 online, ~700 weekly players (1 Dec 2026).
The director (owner) writes short Thai; answer in short Thai, with risks + PixelLab balance + a Discord text in a code block.

## 1. How the game is built (read once)
- **Client:** `src/main.ts` → scenes `BootScene` → `TitleScene` → `TopDownScene` (the world: hero, monsters, map, portals, AUTO) +
  `TdUIScene` (HUD) . Windows are either Phaser panels (`src/ui/panels.ts`, huge) or DOM windows (`src/ui/*Dom.ts`).
- **Rules are pure functions** over `GameState` (`src/core/state.ts`) in `src/systems/*.ts`. The same rules run on the server:
  `src/server/handlers.ts` maps action names → rules. The client calls `act(name, args)` (runs locally AND on the server) or
  `actServer`/`callServer` (server only: anything with diamonds, random prizes, valuables). `src/net/client.ts` `SERVER_ONLY`.
- **Server** (`server/worker.ts`, one big file): Durable Objects **Player** (one per account: the save, every action, mail, trade,
  shop, boxes), **Room** (one per map room: other players' positions, roaming bosses, Fallen Heaven monsters, PvP, raid, chat),
  **Guild**. D1 = accounts, saves (JSON), market, flags… The server keeps only its own copy; the client-owned keys are
  `CLIENT_KEYS` (positions, settings…). Everything else the server decides and sends back as `own` diffs.
- `SOLO_MONSTERS = true`: ordinary map monsters run in each player's own game; the room runs only roaming bosses / Heaven / raid.
- Valuables: diamonds = real money only (top-up QR + slip check), never given by the back office.

## 2. Map numbers (`src/world/stages.ts`)
0 village · 1-50 monster maps (5 lands: forest, haunt, lava, snow, dung — every 10th a boss map) · 100 Deepwild (gathering,
animals, VIP auto-farm) · 200-204 daily dungeon (one land a day Mon-Fri, any on weekends; a cave) · 300 village raid (RAID_ON=false)
· 400 team PvP battlefield · 500 Fallen Heaven (Lv30+, 5 level bands = rooms, monsters follow the room's level up to Lv110, boss
every 10 min, Secret Boxes, abyss crystals Lv100+) · 600 world boss arena · 700 Cursed Tower (100 floors, weekly reset) · 800 Golden Temple PvP event.
Test in the browser: `window.__game.scene.start('TopDown', { stage: N })`.

## 3. Heroes, gear, numbers
- Classes (`src/data/classes.ts`): villager → sword / archer / mage / cleric (form 2 at Lv10) → forms up to 5. Skills per form
  (`src/data/skills.ts`), passives (`systems/passives.ts`, form passives bought with gold), skill points 2 a level.
- Rarity 0-5: Common, Uncommon, Rare, Super Rare, Legend, **SL** (`RARITY_NAMES`). Gear slots: weapon, armor, helmet, boots,
  accessory. Each class has ONE weapon per rarity. Affixes (`systems/loot.ts rollAffixes`). Upgrade +1..+10 (`inventory.ts`),
  SL +11..+15 with abyss crystals (`abyss.ts`). Sets: one per land (`data/sets.ts`), 2 / 3 pieces bonus.
- Moving the + (`upgMove.ts`), changing a weapon to another class (`wpnConvert.ts`), class change ticket 💎300 (`classTicket.ts`).
- Wings (`data/wings.ts`), mounts (`data/mounts.ts`, rocket = admin only), pets (snake, cloud, fox), gacha skins (`data/skins.ts`),
  auras, titles. Diamonds ≈ 0.33-0.48 baht each (2 diamonds ≈ 1 baht). SL gear sells outside the game for 150-200 baht.
- Server-wide counts (1 Dec): SL 112 pieces (36 players), Legend 574 (89 players).

## 4. Money & events
Top-up (`topup.ts`, `topupDom.ts`): QR + slip checked by Thunder. VIP cards, season pass, supporter tiers, diamond shop, diamond
wheel, skin gacha / skin chest event (Christmas theme to 25 Dec), Secret Boxes (server-wide count decides wings), lucky set (one per
3 days), weekly boards, world boss event, Golden Temple event, post-to-promote event (`promoBox.ts`: screenshot → back-office
queue → 10 boxes; odds set 8% / SL 3% / gold 31%), comeback gift, offline farming, guilds + guild war.

## 5. Back office (`public/admin2/index.html` → `/admin/*` in worker.ts)
Players (search, flags, give items / gear / a set, grant mount / wing / cloud, letters, ban, mute, move hero), economy, growth
charts, market, cheat summary, probes (device problem reports: err / stuck / fps / dng / net), reports, announcements, mail to
all, bots, skin event, world boss, season pass, supporters, payments (QR, review slips), arena, post event (on/off, queue).
Admin account id is in `server/cf.json admins`.

## 6. Database (D1, read-only for us: `python3 -I tools/d1_read.py "SELECT …"`)
accounts saves flags market market_pay guilds reports sessions mail_all econ econ_snap payments pay_try kv char_names town
referrals trades off_log stats_hourly probes promo_posts. A save is JSON in `saves.data` — use `json_each(s.data,'$.inventory')`.
`flags` = server's notes (anti-cheat refusals `killRefused`, admin actions `admin:*`, wins). `kv` = small settings (promo_on…).

## 7. Lessons from real bugs (check them every time)
- A server deploy drops every socket once → every server-decided step must survive a retry and never pay twice.
- Rewards never vanish: full bag → mailbox (`addLootMail`).
- Reach it the way players do (the map gate opens `ui/mapSelectDom.ts`). Screenshot at 915×412 (phone landscape).
- The scene object survives `scene.restart` → reset fields in `create()` (AUTO circle bug, 1 Dec).
- Never append `// comment` inside a one-line statement (it eats the rest of the line).
- New Thai text → English in `src/core/i18n.ts` (no Thai left in the English, no duplicate keys).
- Monster knock-back / fleeing must respect walls and where the hero can stand (Deepwild edge bug, 1 Dec).
- AUTO's chosen foe must be the one hit (`combat.prefer`); a foe losing no HP for 6 s is a room ghost (not bosses).
- Old games keep running after an update until reload → accept the old way for a while when a rule changes.
- Do not trust `potOf(s)` for writes (it returns a copy) — set `s.pot`.
- Network (`src/net/netWatch.ts`): ping 15 s, Cloudflare auto-pong, 40 s silence = reconnect; 'net' probes every 10 min.

## 8. Every file and what it does (first comment line of each)
## src/systems
- abyss.ts: 💠 Abyss crystals (director 22 Nov): what awakens SL gear past +10 (src/data/items.ts maxUpgrade). Where they come from:
- adminKit.ts: The director's own account (server/cf.json admins): everything in the game, given once by the server when the account
- alchemy.ts: Mining rewards and alchemy — pure rules (server-side when online).
- arena.ts: ⚔ The Golden Temple free-for-all (director 29 Nov): open all the time, every class, every level. A round lasts 10 minutes on
- autoBack.ts: ▶ AUTO comes back (player feedback 26 Nov: "after I die / the game drops, AUTO should go on farming").
- bots.ts: 🤖 Village life: heroes who live in the world like players (director 22 Nov: "like real players in everything — they shop,
- bounty.ts: Wandering bounty boss (docs/GUILD_WAR.md 9.1): every 20 minutes the server names a map near the player's level and a
- br.ts: ⚔ Team battlefield, last team standing (director 15 Nov — replaces the open PvP map). Run by the map room on the server.
- buffs.ts: Active buffs, for the 🧪 chips on the game screen (director / players: "which buff is on, how long is left, will a new
- cbtGift.ts: CBT gift (director): every CBT player claims VIP 7 days now, once per account, plus a small pack and a testers' title.
- chars.ts: 👥 Several characters on one account (director 2026-11-14). The account keeps ONE saved state (one Player object on the
- classTicket.ts: 📜 Class change ticket (director 30 Nov: "different from what exists, worth paying for, but no balance break").
- comeback.ts: 💌 Welcome back (director 27 Nov): a hero away for 3 days or more finds a gift letter on return — potions, EXP tonics and
- cosmetics.ts: Special looks (the diamond wheel's 🔒 prizes, src/systems/diamondWheel.ts): the storm-cloud pet, the black horse skin,
- daily.ts: Daily tasks: 3 small goals that reset every day, so there's always a reason to log in.
- diamondWheel.ts: 💎 The diamond wheel (director): spun with diamonds (real money only). No pay-to-win: no gear, no elixirs, no mana shards.
- economy.ts: Economy guard (server-side): resources must stay scarce — no inflation from 24 h auto play.
- farm.ts: Auto farming in the Deepwild (director 2026-11-12: "auto gather by choosing what and how much — e.g. wood 50, meat 50,
- fashion.ts: 👑 The fashion throne (director 29 Nov): the three heroes with the richest wardrobe stand at the thrones on the village plaza
- fashionAura.ts: 💫 Fashion auras sold for diamonds (director 23 Nov): looks only, no power. Bought forever (💎120); one worn at a time; others see it (the map room passes it on only if the
- foxPet.ts: 🦊 What the spirit fox does (director 22 Nov: "abilities about monsters — hunting meat and more"; it comes from the paid
- fusion.ts: 🔥 Fusion luck (director 2026-11-14): at the forge, spare gear can be sacrificed when upgrading (+1..+10) to raise the
- guild.ts: Guild village & guild war — pure rules (server side; see docs/GUILD_WAR.md).
- inventory.ts: Inventory / Equipment / Upgrade — pure functions over GameState.
- itemGuide.ts: 📖 What every item is for (director 22 Nov: "every item, when tapped in the bag, must say clearly what it is for, where,
- loot.ts: Loot / rarity / random affixes — power comes from gear, not stat points.
- lootOpt.ts: VIP loot settings (players asked, director: VIP only): for each GEAR rarity, pick it up / dismantle it into mana shards on
- luckySet.ts: 🍀 The lucky set (director 28 Nov: "every 3 days a set comes out — Super Rare / Legend / SL — a full 3 pieces for one person;
- mail.ts: The mailbox (director): gifts and rewards come as letters the player opens and claims — from the admin's back office
- market.ts: Player market (auction house). Pure rules — when the game goes online these run on the server.
- mountDrop.ts: 🐎 Mounts from fights (director 16 Nov: "golden monsters can drop them; the roaming boss at a fair rate — don't cheat the
- mounts.ts: Owning and choosing a mount (server rules). Riding itself is a picture + walking speed on the client.
- obtWipe.ts: 🧹 The OBT wipe (director 20 Nov): every character starts over (Lv1, nothing) except what the admin ticks to keep in the
- offFarm.ts: 🌙 Offline farming (director 22 Nov: "turn it on and close the game; everyone Lv15+ can, VIP gets the full system and more,
- paragon.ts: ⭐ Glory stars (docs/ENDGAME.md A — director 22 Nov: "after Lv100, go"): at Lv100 the EXP keeps working. Every PARA_EXP
- party.ts: 👥 Parties (director 22 Nov): up to 4 heroes. Farming near each other gives each one an EXP bonus on their own kills
- passives.ts: ⭐ Passive skills (director 23 Nov: "add passive skills to spend skill points on — points pile up"). Four for each class,
- petTrade.ts: 📜 Trading wings and mounts (director 26 Nov: "players asked to trade pets + wings" → "the recommended way, Limited never"):
- podium.ts: 🏆 (director 28 Nov: "a podium for places 1-3 so people can show off their fashion — wings, skins, forms — standing
- potions.ts: Potions in battle (director: a potion button beside the skills, and a settings menu — when to drink, or automatic).
- premium.ts: Premium: 💎 diamonds (only from real-money top-ups) and VIP cards (3 / 7 / 15 days, real money).
- progress.ts: Retention systems — pure rules (server-side when online): first-time tutorial reward, 7-day login calendar.
- promoBox.ts: 📣 The post-to-promote event (director 30 Nov): a player posts about the game and sends the post to the admins; the admins
- pvp.ts: ⚔ PvP battlefield rules (director 15 Nov): Lv40+, open at set hours (Bangkok), an entry fee in gold. Dying to a player
- pvpChest.ts: 📦 Battlefield treasure chests (director 15 Nov): now and then a chest is hidden somewhere on the PvP map (everyone
- quests.ts: Quest logic — pure functions over GameState.
- refer.ts: 🤝 Invite a friend (director 15 Nov): every account has a code; a new player types a friend's code once (in their first
- rewards.ts: Kill rewards for the top-down stages — pure (no Phaser), randomness comes in as rnd.
- rooms.ts: Automatic rooms (channels) per map (docs/ONLINE_RISKS.md 10). Players never choose: entering a map puts you in the
- season.ts: ❄ (director 28 Nov: "the village all new — winter, falling snow") the winter look of the main village: snow on the ground,
- seasonPass.ts: 🎟 Season pass (director 22 Nov: "ซีซั่นพาส ขอเป็นเงินจริง"). One season at a time (the admin sets its dates in the back
- secretBox.ts: 🎁 Secret Box (director 23 Nov): dropped by Fallen Heaven monsters (more by its boss), kept and opened many at once, or
- settlement.ts: Settlement: resources, building, upgrading, production and forge crafting — pure logic.
- shopCap.ts: 🧪 How many potions the village shop sells a hero a day (director 23 Nov: potions were far too plentiful — CBT heroes held
- skillCast.ts: Skill rules for the top-down game — pure (no Phaser). The scene only draws the effects.
- skinGacha.ts: 💎 The skin gacha (director 24 Nov: "a skin machine with a button to choose the class — players only roll their own line;
- spawnRate.ts: Monsters keep up with the players on a map (docs/ONLINE_RISKS.md 10): the more people hunting in one map, the more
- stats.ts: Character / Stats / Progression — pure functions over GameState.
- supplies.ts: Why food matters (pure rules; server-side later):
- supporter.ts: 👑 Supporter tiers "ผู้ร่วมสร้างตำนาน" (docs/SUPPORTER.md; director 18-19 Nov, for the OBT launch).
- tdQuests.ts: Quest chain for the top-down game — pure (online later: the server checks progress and pays the reward).
- testKit.ts: TESTING ONLY — gives a full SL set for the current class plus resources. Must be removed/disabled before open beta
- topup.ts: 💳 Real-money top-up (diamonds) — the shared, testable part.
- tower.ts: 🗼 The Cursed Tower, 100 floors (director 27 Nov, from a player's wish: "a 100-floor tower, the days feel empty"). One small
- town.ts: 🏘 The shared village's buildings (docs/VILLAGE_RAID.md): the village raid can break them; a broken one cannot be used by
- townRaid.ts: ⚔ The village raid (มอนบุกหมู่บ้าน, docs/VILLAGE_RAID.md): every small monster of every land storms the central village
- trade.ts: 🤝 Player trade (director 23 Nov): two heroes put items and gold on the table, both lock, both confirm, the server swaps.
- upgMove.ts: ⚒ Moving the + (director 30 Nov, players llSJllSJ / BaNaNa: "a better-rolled piece dropped — move my +10 to it, don't make me
- war.ts: Guild war, the mixed way (director's choice): the SYSTEM fights the whole war — our members' squad storms the enemy
- weekCount.ts: 🏆 The weekly counters (systems/weekly.ts has the boards and the payout). Kept apart so the kill pay / gainExp can count
- weekly.ts: 🏆 Weekly boards (director 27 Nov): who hunted the most monsters, who gained the most levels, who won the most team
- wheel.ts: 🎡 The lucky wheel (director): spun with GOLD — a gold sink (gold is inflating). The rarest prize is a Legend item; the
- wings.ts: 🪽 Wings: who owns which (server-written, `wings`), which one is out (`wingOn`, the player's own setting) and the
- worldBoss.ts: 🌋 The world boss event (director 26 Nov): ONE giant boss for the whole server, 2,000,000,000 HP, open all the time for
- wpnConvert.ts: 🗡 Changing a weapon to another class line (director 30 Nov, player Hizeds: "I changed class — my weapon is useless now").
- xmas.ts: 🎄 The Christmas aura for everyone (director 27 Nov: "only the aura — give it, a popup says claim it in the mail and how to
## src/ui
- bossListDom.ts: 👹 Where the roaming bosses are now (player 28 Nov: "a way to see the bosses"; director: show them — no warp next to the boss).
- charDom.ts: 👥 "Name your new character" — a small HTML box (the phone's own keyboard works). The server checks the name is free.
- chatDom.ts: 📜 The chat window (director: like the big games) — slides in from the left side, live, and scrolls back through the
- guildPanels.ts: Guild window (overview, members, donate, buildings, defenses, goals, shop, raid, log) and the house windows
- itemSort.ts: ↕ (player request 24 Nov: "a button to sort the items in the chest by value or colour") the bag and the shared chest
- kit.ts: Black & gold fantasy UI kit (vector drawn, crisp at any scale).
- lootPopup.ts: "You got it!" popups for Rare and better — the rarer, the bigger: Rare = a card sliding in, Super Rare = centre card
- mapSelectDom.ts: 🗺 Choose a map (director 22 Nov: "make it new — beautiful, modern, easy to pick, easy to read"). An HTML window over the
- minimap.ts: Minimap (top-right under the menu): the map's ground in miniature, the hero, the exits (always marked so nobody
- monumentDom.ts: 🗿 The supporters' monument in the village (supporter tier 4: "ชื่อสลักบนอนุสาวรีย์ในหมู่บ้าน"). Walking up to it shows the
- offFarmDom.ts: 🌙 Offline farming, the game's side (rules: systems/offFarm.ts, run by the server). Director 24 Nov: the button switches it
- paidDom.ts: 💳 (director 24 Nov) a top-up arrived: a small popup saying what came in (VIP / diamonds / the season pass), with the
- panels.ts: 
- paraDom.ts: ⭐ The glory stars window (rules: src/systems/paragon.ts). At Lv100 the EXP fills a star bar; every star is a point to put
- partyDom.ts: 👥 The party window and the invite card (net/party.ts; rules src/systems/party.ts). DOM like the chat window: works the
- passDom.ts: 🎟 The season pass window (rules: src/systems/seasonPass.ts). A banner with the season's prizes (the hourglass wing, the
- promoDom.ts: 📣 The post-to-promote event window (director 30 Nov: "a glowing sign button: event — come get SL"). How to take part, the
- qtyDom.ts: 🔢 "How many?" — a small HTML box (the phone's number pad works): type a number or tap 1 / 5 / 10 / 20 / max, see the total.
- questClaim.ts: ⭐ Claiming the main quest's reward (23 Nov audit — "the server refused" on a reward): online the SERVER decides it, with
- roomMenuDom.ts: 📋 A building's actions in one small menu (director 22 Nov: "no more going inside buildings") — what the furniture of its
- sboxDom.ts: 🎁 Opening Secret Boxes (rules: systems/secretBox.ts, run by the server): open 1 / 10 / all (up to 100 a press); a card
- skillRing.ts: 🎯 The round skill button's frame (director 22 Nov: "beautiful, round only, none alike — every form of every class").
- skin.ts: Image-based UI skin made from the Director's UI kit (tools/import_ui.py -> src/assets/ui).
- skinChest.ts: 🎁 The skin treasure-chest event (director 25 Nov: "a 7-day event only — its own menu, a game-like moving button; a treasure
- skinDom.ts: 💎 My skins: the skins this hero owns, per class line, wear / take off. The chests themselves are the 7-day event's window
- skinTest.ts: 🧪 The skin test room (director 25 Nov: "make me a test room — I will test every skin's moves and effects"). The admin only:
- topupDom.ts: 💳 The top-up window: an HTML box over the game (the phone's own file picker works for the slip). Shows the director's
- towerFx.ts: 🗼 The tower's show (director 28 Nov: "make it like a AAA game — put in all you can"): a big title card on each floor, a
- townDom.ts: 🏘 The central village window: the five shared buildings (fine / broken + the repair bar), donate resources or gold to
- tradeDom.ts: 🤝 The trade window (rules: systems/trade.ts, run by the server — server/worker.ts Player.trade). Started from the party
- tradeHead.ts: 🤝 (director 27 Nov: "walk up to someone and a trade button shows over their head") the nearest other player standing next
- weeklyDom.ts: 🏆 The weekly boards' window (director 27 Nov): three boards — monsters hunted, levels gained, team battles won — this
- wiki.ts: 📖 The in-game Wiki (director 25 Nov: "a wiki — what each thing is, where to find it, where it is used, what it does, its
- worldBossDom.ts: 🌋 The world boss event's window (director 26 Nov): the board (rank, total damage), what every rank / goal gives, the
## src/world
- ambience.ts: Ambient pixel particles per land, following the camera: fireflies and leaves in the forest and the villages,
- atlas.ts: Atlas pages (tools/pack_atlas.py): many small pictures in a few files (director: faster loading). After a page loads,
- auraView.ts: 💫 Fashion auras (systems/fashionAura.ts; art tools/gen_auras.py): layers so the hero stays clear and the aura has depth —
- botCrowd.ts: 🤖 The heroes who live in the world (src/systems/bots.ts) shown in this room. Everything they do comes from seeds and the
- brView.ts: ⚔ The team round on screen (rules: systems/br.ts; the room on the server decides everything): the lobby's team list
- cave.ts: 🕳 The daily dungeon as a cave (director 27 Nov): one winding tunnel from the way in to the boss's hall, black rock all
- chars.ts: PixelLab characters (heroes, monsters, NPCs) for the top-down world, driven by src/assets/td/chars.json
- crowd.ts: Other players in the Deepwild (shared server map). Until the game is online these are simulated locally:
- cull.ts: 🚀 Draw only what the camera can see (director 29 Nov: "lighten the players' phones, keep the frame rate, lose nothing").
- defense.ts: Village defense (test / simulation until online): an enemy BOT guild storms our guild village. Raiders come through the
- dmgFont.ts: ⚡ Damage numbers and short floating texts from ONE pre-drawn font picture (director 26 Nov: "smooth, no stutter" — a
- fashionPlaza.ts: 👑 The fashion thrones (director 29 Nov): a plaza just south of the spawn where the three heroes with the richest wardrobe
- flag.ts: Guild flags in the world: the 16x16 cloth (data/flag.ts) becomes a small waving spritesheet (4 frames, the columns
- fx2.ts: Animated effects made by PixelLab's VFX artist (tools/gen_vfx2.py): spritesheet + JSON per effect in src/assets/td/fx.
- guildTown.ts: The guild village on the top-down scene (docs/GUILD_WAR.md 2): no NPC villagers — the guild's buildings (level art,
- headStack.ts: What sits over a hero's head, bottom to top, never on the face and never on each other (director 22 Nov):
- hpBar.ts: Small pixel HP bar over a player's head (the hero and other players / test bots — never NPCs).
- hunters.ts: Test: bot players on a monster map (until the game is online). Heroes of every class walk to monsters and fight them,
- interiors.ts: Building interiors of the guild village (docs/GUILD_WAR.md 4, 5, 13): one small room per building, furnished with the
- mount.ts: Riding, drawn so it reads as ONE picture (director: seamless, no pasted look):
- nameTag.ts: A name tag's look over a hero's head: gold (bold, softly glowing) for the diamond wheel's gold name, else its usual colour.
- npcs.ts: Village life: NPCs with daily routines. They leave their house (fade in at the door), walk real paths (A* on the
- others.ts: Other real players in this map (net/room.ts): their own hero form, name over the head with the HP bar under it, the
- pathfind.ts: A* path finding for auto play: an 8 px grid of cells where the hero's feet fit (trees, rocks, water, walls blocked).
- petCloud.ts: ⛈ The storm-cloud pet (diamond wheel prize, systems/cosmetics.ts): the round cloud with a face (art-source/pixellab/
- petFox.ts: 🦊 The spirit fox (season pass 1, premium row Lv20 — systems/seasonPass.ts): a small white fox with blue spirit fire
- pfx.ts: Skill effects from pixelfx (https://github.com/patch-gg/pixelfx, MIT — src/assets/pfx/LICENSE.txt).
- podiumHero.ts: 🏆 A hero standing on a podium, facing the viewer, in what they really wear (systems/podium.ts PLook): the form or gacha skin,
- pxShadow.ts: Pixel-game shadows (director: pixel style; later: "prettier, darker, more realistic"): an oval drawn at its exact size so
- raid.ts: Raid battle (docs/GUILD_WAR.md 7): the hero goes into a matched rival village (a BOT village until the game is online)
- ruin.ts: Burnt ruins, made from each building's own picture so every building burns the same way and stays recognisable:
- skillAt.ts: Where each skill's designed PixelLab effect (fx_sk_<id>) plays, and the 4th / 5th-form finishers' big effects — shared by
- skinFx.ts: 🔥 The look that makes a gacha skin rare (director 24 Nov: "burning fire, aura, dark black smoke … a Superlegend / Limited
- stages.ts: 50 stages in 5 lands. Monster level, numbers and loot rarity scale with the stage; every 10th stage is a boss.
- supPlate.ts: 👑 The supporter name plate behind a hero's name (src/systems/supporter.ts plateOf). Director (19-22 Nov): small — just a
- tdCombat.ts: 
- townRaidView.ts: ⚔ The village raid as the game shows it: the five central buildings (HP bars, fire, ruin), the clock, the result.
- upgRing.ts: ⚔ The upgrade circle (director): a weapon at +5..+9 shows a slowly turning gold rune circle under the feet; +10 a red
- vfx.ts: Visual effects for combat: glowing additive textures drawn once on canvas + Phaser particle bursts.
- villageLayout.ts: Guild village layout (docs/GUILD_WAR.md 2). One layout for every village: your own and the rival villages you raid.
- villagePodium.ts: 🏆 The village podium (director 28 Nov; 29 Nov: moved to its own plaza south-east of the spawn, beside the fashion thrones,
- warClient.ts: The war as the client sees it: the latest state from the server (systems/war.ts via act 'warSync'), which side the
- wingView.ts: 🪽 Wings on a hero (data/wings.ts): the sheet from tools/build_wings.py (5 directions x 4 flap poses; the west side is
- winter.ts: ❄ The winter village (director 28 Nov): snow on the ground and on what stands on it, drawn from the green pictures by code —
## src/net
- chatHub.ts: 💬 World chat and guild chat (server/worker.ts /chat/world, /chat/guild — the same chat filter, mute and reports as the
- chatInput.ts: The chat line: a small HTML box at the bottom of the screen so the phone's own keyboard (Thai / English) works.
- client.ts: The ONLY way the game client changes valuable state: act('action', args).
- cloud.ts: The save kept on the game server (server/worker.ts on Cloudflare). Every device gets a guest account by itself; a
- devices.ts: 📱 Playing on several devices (director 16 Nov: "like any game"). Boxes for:
- googleBtn.ts: The "Sign in with Google" button (Google Identity Services), drawn by Google in a small box over the title screen.
- interp.ts: Smooth movement of other players (director: "they warp and stutter"). Each position carries the SENDER's clock (`ts`),
- linkGoogle.ts: "Link a Google account" from the in-game menu (director): a guest plays first; when they like the game they link a
- namePrompt.ts: "Name your hero" — asked once, right after the first Google sign-in (director). A small HTML box over the title screen
- netWatch.ts: 📶 Keeping the links alive (director 1 Dec: "the network / server stability — keep at it until it is good").
- party.ts: 👥 The party on this game's side (rules: src/systems/party.ts; the book lives in the server's chat-world room). Notes come
- play.ts: The player's own game on the server (server/worker.ts Player): every action goes there; the server's answer brings
- probe.ts: 🛟 Problem reports (director 27 Nov: "the game reports problems to the back office by itself" — the endless "please wait"
- report.ts: 🚩 Report a chat line: the last lines other players wrote in this map, each with a report button (HTML, like the chat box).
- room.ts: The map room on the game server (server/worker.ts Room): the players in the same map see each other and talk.
- townView.ts: 🏘 The central village as the server last told this game (every hello, ≤ 1 min old; fresh after a donation):
## src/server
- config.ts: Server settings. ⚠️ Before OBT: DEV_TOOLS must be false (test kit, free VIP/diamonds, level-up buttons are refused).
- handlers.ts: ===== SERVER-SIDE GAME LOGIC =====
- mapSim.ts: The map's monsters, run by the game server (server/worker.ts Room) — director: nobody's game may steer them.
- moveCheck.ts: 🏃 The map room's walking rule (24 Nov: speed hacks). Director: "a normal player must NEVER be pulled back" — so nothing is
## src/data
- achievements.ts: Collection & titles: reach a goal -> claim gold + unlock a title shown above the hero.
- alchemy.ts: Alchemy recipes (brewed at the village kitchen). Ores come only from mining; rare gems make the 'god' elixirs.
- buildings.ts: Village buildings — built and upgraded with materials earned by hunting. Each one makes the hero stronger.
- classes.ts: Character classes: villager (form 1) -> class (form 2, Lv5) -> advanced (form 3, Lv20) -> master (form 4, Lv35).
- flag.ts: Guild flags: a 16x16 pixel cloth, stored as 256 hex digits (one per pixel, an index into PALETTE).
- guild.ts: Guild village & guild war numbers (docs/GUILD_WAR.md). Behind the scenes only: never shown to players as rates.
- items.ts: Item database. Icons are generated in art/iconArt.ts using `icon` keys.
- monsters.ts: 
- mounts.ts: Mounts (director): ride for speed — the dragon faster than the horse. The animal is drawn alone with an empty saddle
- quests.ts: 
- sets.ts: Gear sets: one per land. Set pieces drop from that land's boss, golden monsters and the daily dungeon chest.
- skills.ts: Data-driven skills. Every class form has its OWN 3 skills (no repeats between forms or classes).
- skins.ts: 💎 Gacha hero skins (director 24 Nov: two per class — a Superlegend and a Limited; "very beautiful, burning fire, aura,
- wings.ts: 🪽 Wings (director 14 Nov): a look worn on the back — the hero floats (legs still, the shadow stays on the ground) and
## src/core
- changelog.ts: "What's new" (director): after an update, a popup lists what changed — once per entry, on this device.
- debug.ts: Test hooks used by automated browser tests (window.__dbg).
- events.ts: Global event bus between World and UI scenes. */
- fullscreen.ts: Full screen on every platform:
- gameRef.ts: The running game, for DOM windows that show a game picture (an item icon). Set once in main.ts.
- i18n.ts: Language: English by default (first visit), Thai as an option. The game's text is written in Thai; every text object
- moveIn.ts: 🔗 (24 Nov) the game moved from seeker6131.github.io/Mourncrown to mourncrown.pages.dev. The old page sends the player
- qr.ts: A small QR code maker (byte mode, error correction M, versions 1–20) — for the 💳 top-up QR (src/systems/topup.ts).
- resume.ts: Back to where the player was after the game reloads itself for an update (director): same map, same spot, auto
- rng.ts: Deterministic random + value noise (used by map generation and art).
- save.ts: 
- state.ts: Single source of truth for persistent player progress. Serialised by save.ts.
- testBots.ts: Test setting (not saved): how many bot players to simulate on monster maps and in the Deepwild (menu button).
- testHooks.ts: Console shortcuts (window.__game, __tdS, __dbg) exist ONLY on the developer's own machine (localhost) for the
- uiOptions.ts: Player UI preferences (stored in the save so they follow the account when online).
- update.ts: A new version of the game is out (director): a popup counts down 1 minute with a button to reload now; when the
- wait.ts: "Please wait..." overlay (index.html #wait) shown while a scene loads and builds its map.
## src/scenes
- BootScene.ts: 
- PodiumScene.ts: 🏆 The podium (director 28 Nov: "places 1-3 on a podium so people can show off — wings, skins, forms — standing facing the
- TdUIScene.ts: 
- TitleScene.ts: 
- TopDownScene.ts: Prototype of the new art direction: top-down 3/4 pixel art, muted dark-forest tone.
## src/audio
- sfx.ts: Sound effects via WebAudio: recorded Kenney samples with synthesised fallbacks. No background music.
- skillSfx.ts: Big skill sounds, synthesised in layers (no files needed): whooshes, sub booms, crackles, shimmering chords,
- warMusic.ts: 🥁 War music for the world boss's room (director 26 Nov: "war music in the boss room" → "more thrilling, fiercer") — made in
## server
- schema.sql: Mourncrown online server (Cloudflare D1). Applied by tools/deploy_server.mjs (idempotent).
- worker.ts: Mourncrown game server — Cloudflare Worker + D1 + Durable Objects (free plan). Deployed by tools/deploy_server.py.
## tools
- audit_chars.py: Look at characters the way the game anchors them: idle | walk f0 | walk f3 | attack f0 (| chop | mine), south + east,
- audit_dirs.py: One character, every direction: rows = the 8 directions, columns = idle + every Nth frame of the chosen animations,
- build_collection.py: 📖 Thumbnails for the collection page (public/collection.html): wings, mounts, pets, auras from the game's own art.
- build_pet_fox.py: 🦊 Season 1 pet fox (art-source/pixellab/season1/pet_fox.zip) → src/assets/td/pet_fox.webp
- build_pet_snake.py: 🐍 The OBT gift snake (art-source/pixellab/pets/pet_snake.zip) → src/assets/td/pet_snake.webp
- build_wings.py: 🪽 Wings for the game (director 14 Nov): every approved front picture (art-source/pixellab/wings/<id>_s.png) becomes one
- cf_usage.py: Cloudflare usage by hour (DO requests, duration GB-s, worker requests, D1 rows) — read-only analytics. Usage: python3 -I tools/cf_usage.py 2026-11-14T00:00:00Z 2026-11-15
- d1_read.py: READ-ONLY look at the live D1 database (SELECT only). Usage: python3 -I tools/d1_read.py "SELECT ..."  — the Cloudflare token is injected by the network proxy (never put 
- deploy_server.py: Deploy the Mourncrown game server to Cloudflare (Workers + D1, free plan).
- deploy_web_cf.py: Put the game's web pages on mourncrown.com WITHOUT GitHub (29 Nov 2026: GitHub locked the account, the GitHub-linked
- fringe_check.py: Report white/light fringe pixels on sprite silhouettes. python3 tools/fringe_check.py [min_count]"""
- gen_anim.py: Add one animation (some directions) to an existing PixelLab character, then re-download its zip.
- gen_attack8.py: Fill in the missing directions of each character's 'attack' animation (same text action, PixMiniMax, added to the
- gen_attack_fix.py: Hero attacks re-made with mode 'skeleton-v3' + an action text: ONE 3D motion per hero, posed onto the idle picture of
- gen_auras.py: 💫 Fashion auras sold in the diamond shop (director 23 Nov): each aura = 3 layers so the hero stays clear and it has depth:
- gen_boss2.py: Finish the bosses: the remade Obsidian Serpent (bs3b: attack / special / die, facing south, east, north - west is
- gen_buildings.py: Generate front-facing buildings via PixelLab API; reject slanted (isometric) results by mirror symmetry.
- gen_chars.py: Create characters + animations via PixelLab API, then download each as ZIP into art-source/pixellab/chars/<key>.zip.
- gen_cloudpet.py: ⛈ Storm cloud pet (fashion, director 2026-11-13): a little dark-grey thundercloud with a face that floats after the
- gen_dragon2.py: Re-make boss bs3 (Obsidian Serpent) on a big canvas so the wings are not cut: character + walk & attack (S, E, N;
- gen_firestep.py: 🔥 Fire footprints (fashion, director 2026-11-13): an animated burning sole print for the trail (src/world/fireSteps.ts).
- gen_fix_props.py: Re-generate slanted props as straight front-facing (reject slanted by flat bottom edge)."""
- gen_gather.py: Gathering animations: chop (axe) and mine (pickaxe) for the villager hero (all 8 directions) and the woodcutter /
- gen_gather2.py: Deepwild gatherer (hg) work poses, remade so each job reads clearly and the tool is the SAME in every direction:
- gen_gatherer.py: Empty-handed villager for the Deepwild (key 'hg'): no sword. Walks empty-handed (8-dir skeleton walk),
- gen_guild_art.py: Art for the guild village / guild war (docs/GUILD_WAR.md):
- gen_guild_art2.py: Guild art, take 2 — flat 2D like the rest of the village (the first batch came out slanted / isometric and was thrown away).
- gen_heroine.py: The female starting villager ('heroF'): the look a player can pick instead of the male villager 'hero' (wardrobe).
- gen_hud_buttons.py: Small pictures for the left-side HUD buttons (director 22 Nov: "everything still drawn in code / emoji -> real art").
- gen_item_icons.py: Item icons for the class weapons (PixelLab map objects 48x48 -> art-source/pixellab/icons/<icon>.png -> src/assets/icons/<icon>.webp).
- gen_jungle.py: Jungle gathering map art (PixelLab map-objects) -> art-source/pixellab/api/<key>.png (then run import_td_objs.py)."""
- gen_mounts.py: Mounts (rideable animals): the animal alone with an EMPTY saddle, 8 directions, idle + walk. The rider is drawn by
- gen_npc_work.py: Work poses of the village woodcutter (np4: chop) and miner (np5: mine), re-made in all 8 directions with nothing but
- gen_passive_icons.py: Icons of the form passives (director 29 Nov: 16 new passives, 4 classes x forms 2-5). PixelLab map objects 48x48 ->
- gen_pet_snake.py: 🐍 The OBT gift pet (director 23 Nov): a little naga hatchling that slithers after the hero. The same steps as the fox
- gen_props.py: Big trees and structures via PixelLab map-objects (transparent, low top-down). -> art-source/pixellab/api/<key>.png"""
- gen_props2.py: Map dressing props per land (PixelLab map-objects, 'high top-down', house_1 as the colour reference) ->
- gen_riders.py: Riding poses (director: a real sitting pose, not a cut-off hero): for every hero form, a new STATE of its own PixelLab
- gen_room_tiles.py: Interior tilesets for the guild village rooms (PixelLab /create-tileset, 'cliff' sets: transition_size 1.0).
- gen_rotfix.py: Redraw only some directions of a mount / character so they match the ones that are already right (director 30 Nov: the
- gen_season1.py: 🎟 Season 1 "the hourglass of time" + 👑 supporter rewards (director 22 Nov: "เจนออร่า อนุ ปีก สัตว์เลี้ยง ป้ายชื่อ").
- gen_sfx.py: Render the game's impact sounds (director: mining sounded like banging a tin sheet). Physically inspired, short and
- gen_skill_icons.py: One unique skill icon per skill (37), PixelLab map objects 64x64 -> art-source/pixellab/skills/<id>.png (1 gen each)."""
- gen_skill_icons2.py: Skill icons, round and gold-rimmed like the painted set players liked (src/assets/ui/skill0-7) — one per skill, none
- gen_skill_icons3.py: Round skill icons (director 22 Nov: "very beautiful, none alike, every form of every class, round buttons only").
- gen_skin_fx.py: 💥 Every skill effect, new, for each gacha skin (director 25 Nov: "whoever wears these skins gets ALL new skill effects —
- gen_skins.py: 💎 Gacha hero skins (director 24 Nov: "very beautiful, burning fire, aura, dark black smoke — looks rare; a Superlegend / Limited
- gen_ui.py: Generate a UI skin that matches the dark-forest pixel look (PixelLab map objects, 1 gen each).
- gen_vfx.py: Skill VFX sprites (PixelLab map-objects, transparent) -> art-source/pixellab/vfx/<key>.png, imported to src/assets/vfx/*.png"""
- gen_vfx2.py: Animated effects from PixelLab's VFX artist (POST /vfx, 'lite' = about half a cent each).
- gen_walk8.py: Re-make every character's walk with PixelLab's skeleton template 'walking-8-frames' in all 8 directions
- gen_walk_fix.py: Re-make hero walk directions whose weapon / shield / cape vanished in the 'walking-8-frames' template walk.
- gen_wboss.py: 🌋 World boss art (director 26 Nov: bigger than the roaming bosses, still sharp). Uses gen_chars.run (same state file / zip).
- gen_wings.py: 🪽 Wings (fashion, diamond wheel only — director 14 Nov): one wing picture per tier, drawn behind / in front of any hero.
- import_ai_assets.py: Convert the Game Director's AI-generated art (art-source/*.png) into game sprites in src/assets/ai/.
- import_anims.py: Split the Director's animation sheets (art-source/anim/*.png) into game spritesheets.
- import_chars.py: All PixelLab character zips -> src/assets/td/<key>_<anim>.webp sheets + src/assets/td/chars.json manifest.
- import_forms.py: Import the Director's character-form sheets (art-source/forms/<CODE><suffix>.png) into game strips.
- import_guild_art.py: Guild art (art-source/pixellab/guild, made by tools/gen_guild_art2.py) -> the game.
- import_mounts.py: Mount zips -> src/assets/td/<key>_idle.webp (1 row x 8 dirs) + <key>_walk.webp (8 rows x N frames) + mounts.json.
- import_pending.py: Import the Director's batch-2 single images (art-source/pending) into src/assets/ai as 2x world art.
- import_pfx.py: pixelfx (https://github.com/patch-gg/pixelfx, MIT) sprite sheets -> src/assets/pfx/<name>.webp + pfx.json
- import_riders.py: Riding poses (tools/gen_riders.py) -> src/assets/td/ride_<form>.webp (1 row x 8 dirs, DIRS order) + riders.json
- import_skill_icons3.py: The picked round icons (art-source/pixellab/skillicons3/<id>_<NN>.png, chosen by eye) -> src/assets/skills/<id>.webp,
- import_skills.py: art-source/pixellab/skills/<id>.png -> src/assets/skills/<id>.webp (trimmed, centred on a square canvas)."""
- import_td.py: PixelLab character zip -> top-down sprite sheets for the TopDown scene.
- import_td_objs.py: PixelLab object zips (art-source/pixellab/objs/batch*.zip) -> src/assets/td/obj/<name>.png + objs.json (foot = bbox bottom).
- import_td_ui.py: PixelLab UI pieces (art-source/pixellab/ui, from tools/gen_ui.py) -> src/assets/ui/*.webp + meta.json,
- import_ui.py: Slice the Director's UI kit (art-source/pending/ui) into game textures -> src/assets/ui/*.webp + meta.json.
- import_vfx.py: art-source/pixellab/vfx/*.png -> src/assets/vfx/*.png (trimmed) + white copies (fx_circle_w, fx_blast_w) that can be tinted any colour."""
- mount_grid.py: A mount's 8 idle frames blown up with a 10 px grid (labels every 10) — for reading the saddle point by eye.
- mount_preview.py: Riding preview drawn exactly the way world/mount.ts layers it (animal → rider seated at the seat point → the animal's
- mount_seats.py: Where the rider sits on each mount, per direction: found from the saddle's own colours in the imported idle sheet
- pack_atlas.py: Pack many small pictures into a few atlas pages (director: faster loading — hundreds of separate files -> a handful).
- pixellab_api.py: Tiny PixelLab v2 client (token injected by the session proxy; never stored here).
- plate_build.py: Stitch village plates into one composite (art px, 1 art px = 0.5 game px).
- plate_reg.py: Find the offset of plate B relative to plate A (B origin = A origin + (dx,dy)) by matching their overlap.
- prompts.py: Prompt Book v4 — PixelLab Tier 1 workflow, step by step (menu → settings → text to paste).
- reimport_chars.py: Re-import some characters without touching the others:  python3 -I tools/reimport_chars.py hr7 hr10 hg ...
- sprite_tools.py: Helpers to turn AI-generated sheets (white background) into game-ready pixel sprites."""
- to_webp.py: Convert game art in src/assets to LOSSLESS WebP (pixel-identical, ~30% smaller). Run after any importer.
- web_worker.js: 🌐 The game's web pages on mourncrown.com, served by a Cloudflare Worker from KV (tools/deploy_web_cf.py uploads them).
- wing_dirs_preview.py: 🪽 Wings: the 8 directions made from the ONE approved front picture (PixelLab per-direction pictures did not match — 14 Nov).
- wing_flap_preview.py: 🪽 Wings flapping preview (4 poses: each wing turns round its root, 0/14/28/14 degrees) -> <out>/wings_flap.gif

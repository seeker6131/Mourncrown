---
name: mourncrown-dev
description: Fast, accurate bug-fixing and feature work on Mourncrown (Phaser 3 + TypeScript + Cloudflare Workers) — reproduce in the real game first, find the root cause, fix server + client, test, report in Thai, deploy only on "อัพ". Use for every player report, bug, balance change or new feature in this repo.
---

# Mourncrown — work fast, analyse right, change once

Read `HANDOFF.md` §0 first (rules + latest state). The director writes short Thai; answer in short Thai a non-coder understands, with risks, PixelLab balance and a Discord text in a code block.

## 1. Understand before touching (the step that saves re-dos)
1. Restate the ask in one line. If it can mean two things that lead to different code, ask ONE short question; otherwise pick the obvious reading and say so.
2. `git log --oneline -15` + grep the HANDOFF: maybe it is already done / half done / hidden (example: the "storage" a player asked for already existed behind the 👥 window).
3. Find who owns the behaviour: client `src/scenes/TopDownScene.ts`, `src/world/tdCombat.ts`, UI `src/ui/panels.ts`, rules `src/server/handlers.ts` (`act()` = server-checked), room `src/server/mapSim.ts` + `server/worker.ts`. Note `SOLO_MONSTERS = true`: common monsters run in each player's game, the room runs only roaming bosses / raid.

## 2. Reproduce in the real game (Playwright, offline-safe)
```js
// node script; chromium is preinstalled. Block the live server so no real accounts are touched.
await page.route(/workers\.dev|googleapis|accounts\.google/, r => r.abort());
await page.goto('http://localhost:5173/');   // npx vite --port 5173 (background)
await page.waitForTimeout(6000);
await page.evaluate(() => window.__game.scene.start('TopDown', { stage: 1 }));   // 0 village · 1-50 maps · 100 wild · 200-204 dungeon · 300 raid
// window.__tdS() = player state, scene 'TopDown' (hero, combat, portals…), scene 'TdUI' (.panels.open('bag'))
// before a new start: getScenes(true).forEach(s => s.scene.stop()), wait 300 ms · daily runs: delete __tdS().dng
```
Measure, do not guess: positions before/after, `isBlocked`, counts, screenshots (`deviceScaleFactor: 1`, look at them). Repeat a random case 5-10 times (a dungeon spawn bug showed in 5 of 6 runs from map 1, never from the village).

## 3. Fix the cause, both sides
- Valuables / anything cheatable → server (`handlers.ts` / `mapSim.ts`) and client; never trust the client.
- New Thai text → English in `src/core/i18n.ts` (no duplicate keys: tsc fails on them).
- Settings that must sync go in an existing synced field (`pot`, `uiOpt`, `lootOpt`…) — the server keeps only `CLIENT_KEYS` (server/worker.ts).
- Scene objects stored on the scene must be reset in `create` (the scene instance survives `restart`).
- Keep diffs small; follow the file's comment style (a short reason in brackets, "director:" / "player feedback").

## 4. Prove it
`npx tsc --noEmit -p .` · server types `npx tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --resolveJsonModule server/worker.ts` (6 old errors are normal) · `npm test` (add a test in `tests/` for server rules) · `npm run build` · re-run the Playwright repro: before vs after numbers.

## 4b. Bug sweep before EVERY deploy (director 28 Nov: "always hunt bugs first — no more player reports")
Lessons from real reports — check each one that the change touches:
1. **A server deploy drops answers in flight.** Every server-decided step (kill, clear, claim, buy) must: retry on `timeout`/`offline` in the game, and be idempotent on the server (keep the last answer for a minute or two and send it back with `again: true`, never pay twice). Test: call it twice in a row in a vitest.
2. **Rewards never vanish.** `addItem` fails on a full bag → put what did not fit in the mailbox (`addLootMail`) and say so on screen. Test with a full bag.
3. **Reach it the way players do.** A new window/button must be on the path players really use (the map gate opens `ui/mapSelectDom.ts`, not the old Phaser list). Screenshot that real path at 844×390 (phone) and 960×540.
4. **Players not refreshed yet.** Changing a server rule the game also follows (counts, monster lists, map ids) breaks old games until they reload → accept the old way for ~a day (`*_OLD_UNTIL`), then it ends by itself.
5. **Every instanced place needs a visible way out** (a button on screen, not only a gate at the start) and must never trap the player after a refusal.
6. **New modes must not out-pay normal play.** Compare EXP / gold / drops per kill with the best map of the same level (`payOf`, `KILL_PAY`, monster level vs the hero) before shipping; a mode meant for ranking pays with its own one-time rewards.
7. **Layout changes:** grep every hard-coded coordinate (NPC routines `world/npcs.ts`, bots' spots, portals, props) and walk to every door / portal with the real path-finder.
8. **One-line statements:** never append `// comment` inside a single-line block — it swallows the rest of the line (happened twice).
9. Check the server's own refusal log after a deploy: `flags` table `killRefused` (by reason) — a jump in one reason = a new bug.

## 5. Ship only on "อัพ"
- Until then: `git commit … [skip ci]` + push to the work branch (`ccr-dcfcac78-b3qj60`).
- On "อัพ": server first if server code changed — `python3 -I tools/deploy_server.py` (check `curl https://mourncrown.egowenit.workers.dev/online` and the raid hours 12:00/18:00/21:00 Bangkok first); then push without `[skip ci]` (or run the workflow `deploy.yml` on the branch if the last commit was `[skip ci]`); confirm the run succeeded and the live bundle changed.
- Update news popup `src/core/changelog.ts` (new id on top, + i18n) only with what the director allows — never the secret tweaks.
- Update `HANDOFF.md` §0 after each piece of work.

## 6. Report (every answer)
What changed (player words) · what was tested and how · what was NOT tested · risks · PixelLab balance · Discord text in a code block.

## 7. Balance requests ("บัฟสายนี้หน่อย") — always from the base
The director (15 Dec): every class has the base in `docs/hero_balance_15dec.png`; any later buff / nerf request is worked out from the
LATEST base, with reasons. The base as numbers (vs the sword: boss damage, pack farming, HP, per form + real gear at Lv100) is
`docs/hero_base.json`, guarded by `tests/heroBaseline.test.ts` (fails on any move > 3%).
1. Run the test / read the JSON: where does the class stand now in that level band?
2. Say what the request would change in those numbers (before → after) and why it is fair or not (a class leading already gets no more).
3. Only after the director's OK: change, re-write the base (`BASE_WRITE=1 npx vitest run tests/heroBaseline.test.ts`), make a new picture,
   note the reason in HANDOFF.

---
name: mourncrown-money-audit
description: Pre-deploy audit of Mourncrown for bugs that hurt players — rewards paid wrong, the % shown not matching the real chance, gold taken twice or too much, items put in and nothing received, quotas lost, client and server disagreeing after a deploy. Use before every "อัพ" that touches rewards, shops, crafting, fusion, melting, events, drops, mail, trade, gold or any shown %, and whenever the director asks to "เช็คบัค" before an update.
---

# Mourncrown — money / reward audit before "อัพ"

The director's words (7 Dec): "บัคที่กระทบผู้เล่น เช่น รางวัลจ่ายไม่ตรง % ไม่ตรง ใส่ของ โดนหักทองเกิน ไม่ได้ของ — เจอบ่อยเวลาอัพ".
These bugs cost trust. Run this list on EVERY change not yet live, then fix what fails before deploying.

## 0. What is not live yet
- `git log --oneline` back to the last HANDOFF line that says "อัพแล้ว" — every commit after it is in scope.
- `git diff <last-live>..HEAD --stat` → list each feature that touches gold, items, eggs/points, mail, drops, quotas, shown %.
- Before deploying, check CF `modified_on` of `mourncrown` and `mourncrown-web` (CF API `/workers/scripts`, token is added by the proxy) matches the last deploy in HANDOFF — nobody else changed it.

## 1. Every server action that takes something and gives something
Read the handler from top to bottom (`src/server/handlers.ts`, `server/worker.ts` methods such as `eggDo`, `gearFuse`, `sboxOpen`, `altarInfo`):
1. **Check everything BEFORE taking anything.** All refusals (`refused: ...`) return with the state untouched. Test each refusal path: the item, the gold, the eggs and the counters are the same afterwards.
2. **Order = check → give → pay.** If giving can fail (bag full, mailbox, pool empty) it runs before paying, and on failure nothing is taken.
3. **Shared counters (D1 kv: server-wide quotas, weekly SSL, event stock) are rolled back on EVERY later failure.** Example bug (7 Dec): the egg shop took the server's SSL count, then a full mailbox refused → one of the server's 2 SSL was lost. Each `take()` needs a `back()` on every return after it.
4. **Pay the exact price from ONE constant** (`FUSE_GOLD[r]`, `EGG_SHOP[].cost`) — the panel shows the same constant. Never a number typed in the text (bug: a toast showed `/1200` written in after the stamina changed).
5. **Duplicates and junk input:** `[...new Set(uids.map(Number))]`, a max count, ids that are not the hero's, worn items, items with `dv` (blessed), GOD/SSL that must not be used, a missing slot.
6. **Every item that leaves:** not worn (`isEquipped`), not on the market / in a trade (check how those hold items), not a protected rarity.
7. **The result reaches the game:** the action returns `own: this.diff(b)` (gold, inventory, the event state) so the screen updates; long actions mark `this.dirty` and save (`later()` / `SAVE_NOW` set for valuables).
8. **Rewards are only ever from the server** (`act()`); the game never adds gold / items itself.

## 2. Every % or number shown to players
- The panel calls the SAME function the server rolls with (`fuseSetChance(r, n)` shown = `rnd() < fuseSetChance(r, uids.length)` rolled). grep both sides and compare arguments (n counted the same way? before / after the minimum?).
- Never show secret rates (drop odds, SL ×2, SSL weekly) — only what the director allowed (the smelter set % is allowed).
- Descriptions with numbers (skills, passives, sets) come from the data (`r1(lv * x)`), not typed text. After a balance change grep the old number in `src/` and `src/core/i18n.ts`.
- English: every new Thai string has an i18n key; `npx vitest run tests/i18n.test.ts | grep -E '^\s*\+\s+"'` must be empty.

## 3. Client vs server after the deploy
- The server is deployed FIRST, then the web. New methods / new rules must work with the OLD game for the minutes in between (the old game may send the old rule: e.g. the old 8/20-piece fusion — the new server refuses it with a clear message, never takes the pieces).
- New fields sent from the server are optional on the client and the reverse.
- New stats the game adds (party auras, buffs) must be inside the room's damage cap (`heroDps` in server/worker.ts), or hits are dropped and "damage shown, not taken".
- A grep that filters lines can hide the very line you look for (7 Dec: `grep -v eggEvent.ts` hid the egg drops — a false alarm). Search the call, not the file name.

## 4. Event switches and times
- Start / end constants (`EGG_START`, `ALTAR_START`) set to the real deploy time; a back-office switch (kv `fuse_on`, `egg_off`) — tell the director which ones to turn on.
- D1 is read only from here (`python3 -I tools/d1_read.py "SELECT ..."`) — aggregates only, never player personal data.

## 5. Prove it
- Server types (`npx tsc --noEmit --strict ... server/worker.ts`), `npx tsc --noEmit -p .`, `npx vitest run` — add a test for each refusal and each rollback (see `tests/eggSsl.test.ts`: a real `Player` with an in-memory D1 via node:sqlite).
- Playwright smoke on the built game (`npx vite preview`): open every new panel, zero page errors.
- `npm run build`, then deploy server → web, then confirm both `modified_on` changed.

## 6. Report to the director (Thai, short)
What was checked · bugs found and fixed (in player words: "แลก SSL ตอนจดหมายเต็ม โควต้าเซิร์ฟหาย") · what was NOT tested · risks left · PixelLab balance · a Discord text in a code block.

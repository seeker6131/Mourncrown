// Other real players in this map (net/room.ts): their own hero form, name over the head with the HP bar under it, the
// VIP aura by card, a chat bubble when they talk. Positions are smoothed between the updates the server relays.
import { wbFlag } from '../systems/worldBoss';
import { arenaFlag } from '../systems/arena';
import { fpkFlag } from '../systems/fpk';
import { SkinFx, skinFxAt } from './skinFx';
import { SKIN_BY_ID, SKIN_SCALE, type SkinDef } from '../data/skins';
import { AuraView } from './auraView';
import { FAURA_BY_ID } from '../systems/fashionAura';
import { WingView, liftSprite } from './wingView';
import { WING_BY_ID, WING_LIFT } from '../data/wings';
import { DELAY } from '../net/interp';
import Phaser from 'phaser';
import { CH, setIdle, playAnim, hasAnim, headH, clsOfForm } from './chars';
import { sfx, atkLine } from '../audio/sfx';
import { hpBar } from './hpBar';
import { pxShadow } from './pxShadow';
import { VIP_AURA } from '../systems/premium';
import type { RoomLink, RoomEvent } from '../net/room';
import { Riding, mountReady } from './mount';
import { MOUNTS, type MountId } from '../data/mounts';
import { StormCloud } from './petCloud';
import { FoxPet } from './petFox';
import { nameStyle } from './nameTag';
import { UpgRing } from './upgRing';
import { raidFlag } from '../systems/townRaid';
import { gfx } from '../core/uiOptions';
import { SKILL_BY_ID } from '../data/skills';
import { playSkill } from '../audio/skillSfx';
import { SKILL_PFX, ensurePfx, playPfx } from './pfx';
import { fx2, hasFx2, preloadSkinFx, softFx } from './fx2';
import { SKILL_AT, SKILL_ULT, SKILL_FX_LIKE, SKILL_ROT } from './skillAt';
import { SUP_AURA_TIER } from '../systems/supporter';
import { SupPlate, plateOver } from './supPlate';
import { TradeHead, TRADE_NEAR } from '../ui/tradeHead';
import { headStack } from './headStack';
import { party } from '../net/party';

interface View { sp: Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Image; tag: Phaser.GameObjects.Text; bubble?: Phaser.GameObjects.Text; bubbleT: number; form: string; aura: number; glow?: Phaser.FX.Glow; busy: number; dir: number; moving: boolean; ride?: Riding; pet?: StormCloud; fox?: FoxPet; gold?: number; ring?: UpgRing; wing?: WingView; lift?: number; plate?: SupPlate; /** 👑 the supporter aura (tier 3+) */ supAura?: Phaser.GameObjects.Sprite | null; /** 👥 a party friend (green name) */ pt?: boolean; /** 💫 their fashion aura */ fa?: AuraView; /** 🐍 their snake */ snake?: FoxPet; fairy?: FoxPet; squid?: FoxPet; /** 💎 their gacha skin's look */ sk?: { def: SkinDef; low: boolean; fx: SkinFx } }

/** how far in the past other players are shown (a bit more than the 0.2 s between their updates) */

export class OtherPlayers {
  views = new Map<string, View>(); bars: Phaser.GameObjects.Graphics; private trade: TradeHead;
  constructor(public sc: Phaser.Scene, public link: RoomLink) { this.bars = sc.add.graphics().setDepth(99990); this.trade = new TradeHead(sc); }
  /** the room's news: a swing to animate, a chat line to show over the speaker, someone left */
  event(e: RoomEvent, heroBubble: (text: string) => void) {
    if (e.t === 'bye') { this.drop(e.id); return; }
    if (e.t === 'c') { if (e.id === this.link.me) heroBubble(e.text); else { const v = this.views.get(e.id); if (v) this.say(v, e.text); } return; }
    if (e.t === 'hit') {   // their swing / skill: played every time, then back to standing
      const v = this.views.get(e.id), k = v ? (hasAnim(v.form, e.k) ? e.k : hasAnim(v.form, 'attack') ? 'attack' : '') : ''; if (!v || !k) return;
      v.dir = e.d; v.busy = this.sc.time.now + 450; playAnim(v.sp, v.form, k, e.d, false);
      v.sp.off('animationcomplete').once('animationcomplete', () => { if (!v.moving && v.sp.active) setIdle(v.sp, v.form, v.dir); });
      if (!e.s && this.allFx()) {   // (⚔ the temple / a boss fight — director: "the sounds must be 100%") their normal swing, by class
        const me = (this.sc as unknown as { hero?: { x: number; y: number } }).hero, d = me ? Math.hypot(me.x - v.sp.x, me.y - v.sp.y) : 0;
        if (d < 320) sfx.atk(atkLine(clsOfForm(v.form), v.form));
      }
      if (v.sk && !gfx.low) { this.skinHit(v, e.s, e.d); return; }   // (💎 director 25 Nov: everyone sees a skin's own effects — its skills and its normal hits, in the village too)
      if (e.s && this.allFx()) this.skillFx(v, e.s, e.d);   // (🌋 director: in the world boss's room everyone's skills show too — 29 Nov: and on any map while a roaming boss / bounty lord is out; the sound even on low graphics)
    }
  }
  /** (director 29 Nov: "hear and see the others' skills when they fight the boss — make it epic") a roaming boss / bounty lord
   *  is alive on this map */
  /** another hero's skill sound (director 29 Nov: "every sound must be there"): always heard in sight, softer than your own */
  private vol(d: number) { if (fpkFlag.on) return d > 700 ? 0 : Math.max(0.55, Math.min(1, 1.1 - d / 900)); return d > 640 ? 0 : Math.max(0.3, Math.min(0.6, 0.7 - d / 1200)); }   // (director: "not loud — just there"; 🩸 Free PK: full sound near you — director 1 Dec: with sound, never faint)
  /** (director 1 Dec: "everyone sees every skill of everyone — like ROV") every fighting map shows the others' swings and skills */
  private allFx() { return arenaFlag.on || fpkFlag.on || raidFlag.on || wbFlag.on || this.bossOut() || ((this.sc as unknown as { stageN?: number }).stageN ?? 0) > 0; }
  private bossOut() { const c = (this.sc as unknown as { combat?: { mons: { alive: boolean; wb?: unknown; bounty?: unknown }[] } }).combat; return !!c?.mons.some(m => m.alive && (m.wb || m.bounty)); }
  /** 💎 another player's skin: its own effect for this skill (or its normal hit when no skill), in front of them / around them */
  private skinHit(v: View, skill: string | undefined, d: number) {
    const def = v.sk!.def, sk = skill ? SKILL_BY_ID[skill] : undefined, fx = Math.sin(d * Math.PI / 4), fy = Math.cos(d * Math.PI / 4);
    const self = !!sk && ['buff', 'heal', 'shield', 'spin', 'nova'].includes(sk.kind), far = !!sk && ['rain', 'shot', 'pierce'].includes(sk.kind);
    const dist = self ? 0 : far ? 50 : 22, at = () => ({ x: v.sp.x + fx * dist, y: v.sp.y - 18 + fy * dist * 0.6 });
    this.sc.time.delayedCall(sk ? (far ? 300 : 120) : 200, () => { if (!v.sp.active) return; const p = at(); skinFxAt(this.sc, def, sk ? skill! : 'hit', p.x, p.y, v.sp.y + 3, { flip: fx < -0.2, alpha: 1 }); });
    if (skill && this.allFx()) { const me = (this.sc as unknown as { hero?: { x: number; y: number } }).hero, dd = me ? Math.hypot(me.x - v.sp.x, me.y - v.sp.y) : 0; if (sk && this.vol(dd) > 0) playSkill(sk, this.vol(dd)); }
  }
  /** ⚔ a friend's skill on a boss map (the raid, the world boss, a roaming boss / bounty lord out): its effect, a little fainter,
   *  and its sound, softer than your own and fading with distance */
  private fxBusy = 0; private fxT = 0;
  private skillFx(v: View, id: string, d: number) {
    const sk = SKILL_BY_ID[id]; if (!sk) return;
    const me = (this.sc as unknown as { hero?: { x: number; y: number } }).hero, dist = me ? Math.hypot(me.x - v.sp.x, me.y - v.sp.y) : 0;
    if (this.vol(dist) > 0) playSkill(sk, this.vol(dist));   // (🔊 always there, softer than your own — heard on low graphics too)
    if (gfx.low) return;
    const now = this.sc.time.now; if (now - this.fxT > 1500) this.fxBusy = 0;
    if (this.fxBusy >= (arenaFlag.on || fpkFlag.on ? 12 : 6)) return;   // (the temple: more at once — director wants every skill seen) this.fxBusy++; this.fxT = now;   // (a few at a time at most: phones)
    const fx = Math.sin(d * Math.PI / 4), fy = Math.cos(d * Math.PI / 4), x0 = v.sp.x, y0 = v.sp.y;
    // (director 29 Nov: "still can't see the others' skills at the boss") the same designed PixelLab effect the caster sees
    //  (fx_sk_<id>, world/skillAt.ts), the finishers' big one on top; the old pixelfx pack only where there is no designed one;
    //  a plain burst for the skills that have neither (12 of the later forms' skills showed nothing at all)
    const at = sk.atTarget ? 'target' : SKILL_AT[id] ?? (sk.kind === 'rain' || sk.kind === 'shot' || sk.kind === 'pierce' ? 'target' : sk.kind === 'strike' ? 'front' : sk.kind === 'dash' || sk.kind === 'leap' ? 'land' : 'hero');
    const spot = at === 'hero' ? { x: x0, y: y0 + 4 } : at === 'front' ? { x: x0 + fx * 24, y: y0 - 4 + fy * 14 } : at === 'land' ? { x: x0, y: y0 + 2 } : { x: x0 + fx * 70, y: y0 - 10 + fy * 44 };
    const ult = SKILL_ULT[id];
    if (ult) this.sc.time.delayedCall(ult[2], () => softFx(this.sc, fx2(this.sc, ult[0], ult[1] === 'land' ? x0 : x0 + fx * 70, ult[1] === 'land' ? y0 + 4 : y0 + fy * 44, y0 + 2, 1.3)));
    const own = hasFx2('fx_sk_' + id), rot = own && SKILL_ROT.has(id);   // (its own designed effect once it has one; line effects turned to the aim)
    const sp = fx2(this.sc, 'fx_sk_' + (own ? id : SKILL_FX_LIKE[id] ?? id), spot.x, spot.y, y0 + 2, at === 'hero' ? 1.15 : 1.1);
    if (sp) { if (rot) sp.setOrigin(0.5, 0.5).setRotation(Math.atan2(fy, fx)).setFlipY(fx < 0); else sp.setFlipX(at === 'front' && fx < -0.2); softFx(this.sc, sp); return; }   // (✨ see-through, as the hero's own)   // (full strength — director: "only faint")
    const uses = SKILL_PFX[id] ?? []; ensurePfx(this.sc, uses.map(u => u.fx));
    let shown = false;
    for (const u of uses) if (playPfx(this.sc, u.fx, u.at === 'front' ? spot.x : x0, u.at === 'front' ? spot.y : y0 + 2, { scale: (u.scale ?? 1) * 1.1, delay: u.delay, flip: fx < -0.2 }) >= 0) shown = true;
    if (!shown) fx2(this.sc, sk.stat === 'matk' ? 'fx_hit_magic' : sk.kind === 'heal' || sk.kind === 'shield' || sk.kind === 'buff' ? 'fx_hit_holy' : 'fx_hit_crit', spot.x, spot.y - 6, y0 + 2, 1.4)?.setAlpha(0.9);
  }
  say(v: View, text: string) {
    v.bubble?.destroy();
    v.bubble = this.sc.add.text(0, 0, text, { fontFamily: 'sans-serif', fontSize: '7px', color: '#1a1410', backgroundColor: '#f3ead6', padding: { x: 3, y: 2 }, wordWrap: { width: 110 }, resolution: 6 }).setOrigin(0.5, 1).setDepth(99993);
    v.bubble.setData('noTr', true).setText(text);   // (what a player typed is shown as typed)
    v.bubbleT = this.sc.time.now + 4500;
  }
  private drop(id: string) { const v = this.views.get(id); if (!v) return; v.sp.destroy(); v.sh.destroy(); v.tag.destroy(); v.bubble?.destroy(); v.ride?.destroy(); v.pet?.destroy(); v.fairy?.destroy(); v.squid?.destroy(); v.fox?.destroy(); v.ring?.destroy(); v.wing?.destroy(); v.fa?.destroy(); v.snake?.destroy(); v.sk?.fx.destroy(); v.plate?.destroy(); v.supAura?.destroy(); this.views.delete(id); }
  update(dt: number) {
    const now = this.sc.time.now; this.bars.clear();
    for (const id of [...this.views.keys()]) if (!this.link.others.has(id)) this.drop(id);
    let spots: { x: number; y: number }[] | undefined;
    const me0 = (this.sc as unknown as { hero?: { x: number; y: number } }).hero; let tw: { id: string; name: string; x: number; y: number; d: number } | null = null;   // (🤝 the one next to the hero)   // (👑 where everyone stands, for the see-through plates — made once a frame)
    for (const o of this.link.others.values()) {
      const form = CH[o.f] && this.sc.textures.exists(`c_${o.f}_idle`) ? o.f : 'hero';
      let v = this.views.get(o.id);
      if (!v) {
        const sp = this.sc.add.sprite(o.tx, o.ty, `c_${form}_idle`, 0);
        v = { sp, sh: pxShadow(this.sc, o.tx, o.ty, 18, 6, 0.5), tag: this.sc.add.text(o.tx, o.ty, o.name, { fontFamily: 'sans-serif', fontSize: '7px', color: '#bfe8ff', stroke: '#06121a', strokeThickness: 3, resolution: 6 }).setOrigin(0.5, 1).setDepth(99990), bubbleT: 0, form: '', aura: 0, busy: 0, dir: o.d, moving: false };
        v.tag.setData('noTr', true).setText(o.name);   // (a player's name is never translated)
        this.views.set(o.id, v); o.x = o.tx; o.y = o.ty;
      }
      // smooth: shown a little in the past (DELAY), moving at an even pace between the spots they reported
      // (the usual way online games show other players — no stops and jumps between updates)
      const px = o.x, py = o.y, nowP = performance.now(), b = o.tr.buf;
      if ((o as { bot?: number }).bot) { o.x = o.tx; o.y = o.ty; }   // (🤖 world/botCrowd.ts places them itself)
      else { const q = o.tr.at(nowP, dt); o.x = q.x; o.y = q.y; }   // (net/interp.ts: the sender's clock, a little in the past, no stops / jumps)
      const dist = Math.hypot(o.x - px, o.y - py) / Math.max(1, dt) * 1000;   // (shown speed, px a second)
      const moving = (o as { bot?: number }).bot ? !!o.mv : dist > 12 || (!!o.mv && nowP - DELAY < (b[b.length - 1]?.t ?? 0) + 150);   // (🤖 a village hero says itself when it walks — botCrowd places it before this runs)
      if (form !== v.form || (now > v.busy && (moving !== v.moving || o.d !== v.dir))) {
        v.form = form; v.moving = moving; v.dir = o.d;
        if (moving && hasAnim(form, 'walk') && !(o.wg && !o.r)) playAnim(v.sp, form, 'walk', o.d, true); else setIdle(v.sp, form, o.d);   // (🪽 flying: legs still)
      }
      v.sp.setPosition(Math.round(o.x), Math.round(o.y)).setDepth(o.y);
      v.sh.setPosition(Math.round(o.x), Math.round(o.y));
      // their mount (the black horse skin too), drawn the same way as the hero's own
      const rid = (o.r && o.r in MOUNTS && mountReady(this.sc, o.r as MountId) ? o.r : '') as MountId | '', skin = rid === 'horse' && o.sk ? 'horse_black' : null;
      if (v.ride && (v.ride.id !== rid || v.ride.skin !== skin)) { v.ride.destroy(); v.ride = undefined; v.sp.setAlpha(1); v.sh.setVisible(true); }
      if (rid && !v.ride) v.ride = new Riding(this.sc, rid, o.x, o.y, skin);
      if (v.ride) { v.ride.update(Math.round(o.x), Math.round(o.y), o.d, moving, form, v.sp.scaleX, now); v.sp.setAlpha(0); v.sh.setVisible(false); }
      // their wings (🪽): float, flap, effects (low graphics: the wings only)
      { const wid = o.wg && WING_BY_ID[o.wg] ? o.wg : '';   // (🪽 on a mount too — director 27 Nov)
        if (v.wing && v.wing.id !== wid) { v.wing.destroy(); v.wing = undefined; }
        if (wid && !v.wing) v.wing = new WingView(this.sc, wid, !gfx.low);
        v.lift = wid && !v.ride ? WING_LIFT + Math.sin(now / 230) * 1.5 : 0; liftSprite(v.sp, v.lift);
        if (v.ride) v.wing?.ride(v.ride, headH(this.sc, form) * v.sp.scaleY, o.d, moving, now, true);
        else v.wing?.update(o.x, o.y, v.lift, headH(this.sc, form) * v.sp.scaleY, o.d, moving, now, true); }
      // their storm cloud
      const pe = o.pe && !gfx.low;   // (low graphics: other players' pets hidden)
      if (pe && !v.pet) v.pet = new StormCloud(this.sc, o.x, o.y - 30); else if (!pe && v.pet) { v.pet.destroy(); v.pet = undefined; }
      // their 🦊 season fox (low graphics: hidden like the other pets)
      { const fo = (o as { fo?: number }).fo && !gfx.low; if (fo && !v.fox) v.fox = new FoxPet(this.sc, o.x, o.y, false); else if (!fo && v.fox) { v.fox.destroy(); v.fox = undefined; }
        v.fox?.update(o.x, o.y, o.d, true); }
      { const fy = o.fy && !gfx.low; if (fy && !v.fairy) v.fairy = new FoxPet(this.sc, o.x, o.y, false, 'fairy'); else if (!fy && v.fairy) { v.fairy.destroy(); v.fairy = undefined; } }   // (🧚 their invite fairy)
      { const sq = o.sq && !gfx.low; if (sq && !v.squid) v.squid = new FoxPet(this.sc, o.x, o.y, false, 'squid'); else if (!sq && v.squid) { v.squid.destroy(); v.squid = undefined; } }   // (🐙 their baby squid)
      { const sn = o.sn && !gfx.low; if (sn && !v.snake) v.snake = new FoxPet(this.sc, o.x, o.y, false, 'snake'); else if (!sn && v.snake) { v.snake.destroy(); v.snake = undefined; }   // (🐍 their gift snake)
        v.snake?.update(o.x, o.y, o.d, true); v.fairy?.update(o.x, o.y, o.d, true); v.squid?.update(o.x, o.y, o.d, true); }
      // the top of the head: the name sits on it; the HP bar only on monster maps / the Deepwild (villages: the name only)
      const fight = /^[mw]/.test(this.link.room), head = v.ride ? v.ride.headY() : o.y - headH(this.sc, form) * v.sp.scaleY - (v.lift ?? 0);
      v.pet?.update(o.x, o.y, o.d, now, true, head - (fight ? 6 : 1));
      { const t = Math.max(0, Math.min(2, o.wu ?? 0)); if (v.ring && v.ring.tier !== t) { v.ring.destroy(); v.ring = undefined; } if (t && !v.ring) v.ring = new UpgRing(this.sc, t); v.ring?.update(Math.round(o.x), Math.round(o.y), now, true); }   // (⚔ their +5 / +10 weapon circle)
      { const pt = party.has(o.id); if ((o.nc ?? 0) !== (v.gold ?? 0) || pt !== !!v.pt) { v.gold = o.nc ?? 0; v.pt = pt; nameStyle(v.tag, v.gold, pt ? '#8fffa8' : '#bfe8ff', '#06121a'); } }   // (👥 party friends: green names)
      const hs = headStack(head, fight, false);   // (bar → name → bubble — director 22 Nov)
      if (fight) hpBar(this.bars, o.x, hs.bar, o.hp / 100, 22);
      v.tag.setText(o.name).setPosition(Math.round(o.x), Math.round(hs.name));
      if (me0 && this.link.online) { const d = Math.hypot(o.x - me0.x, o.y - me0.y); if (d < TRADE_NEAR && (!tw || d < tw.d)) tw = { id: o.id, name: o.name, x: o.x, y: v.bubble ? hs.bubble - 14 : hs.name - 9, d }; }
      // 👑 the supporter plate (the room never sends it on the battlefield); see-through when it covers someone
      { const on = (o.sp ?? 0) >= SUP_AURA_TIER && !o.au; if (on && !v.supAura) v.supAura = fx2(this.sc, 'fx_sup_aura', o.x, o.y, o.y - 4, 0.7)?.setAlpha(0.9) ?? null; else if (!on && v.supAura) { v.supAura.destroy(); v.supAura = null; }
        v.supAura?.setPosition(Math.round(o.x), Math.round(o.y) + 2).setDepth(o.y - 4); }   // (👑 supporter tier 3+: the gold aura)
      { const t = o.sp ?? 0, pl0 = Number((o as { pl?: number }).pl) || 0, pl = pl0 >= 5 && pl0 <= 8 ? pl0 : 0; if ((t || pl) && !v.plate) v.plate = new SupPlate(this.sc); if (v.plate) { const me = (this.sc as unknown as { hero?: { x: number; y: number } }).hero; v.plate.update(v.tag, t, plateOver(v.tag.x, v.tag.y, spots ??= [...this.link.others.values(), ...(me ? [me] : [])], o), now, pl); } }
      if (v.bubble) { if (now > v.bubbleT) { v.bubble.destroy(); v.bubble = undefined; } else v.bubble.setPosition(Math.round(o.x), Math.round(hs.bubble)); }
      // the VIP aura by card
      // 💫 their fashion aura (the room passes it on only if they own it; none in PvP) — one look at a time: no VIP glow under it
      { const fid = o.au && FAURA_BY_ID[o.au] ? o.au : '';
        if (v.fa && (v.fa.id !== fid || v.fa.low !== gfx.low || v.fa.stale())) { v.fa.destroy(); v.fa = undefined; }
        if (fid && !v.fa) v.fa = new AuraView(this.sc, fid, gfx.low);
        if (v.fa) { const me = (this.sc as unknown as { hero?: { x: number; y: number } }).hero, near = !!me && Math.abs(me.x - o.x) < 22 && Math.abs(me.y - o.y) < 18;
          v.fa.update(o.x, o.y, headH(this.sc, form) * v.sp.scaleY, o.d, true, now, near); } }
      // 💎 their gacha skin's look (the room lets the skin through only if they wear it); low graphics: the plate only
      { const sd = form.startsWith('sk_') ? SKIN_BY_ID[form] : undefined; v.sp.setScale(sd ? SKIN_SCALE : 1);
        if (v.sk && (v.sk.def !== sd || v.sk.low !== gfx.low)) { v.sk.fx.destroy(); v.sk = undefined; }
        if (sd && !v.sk) { v.sk = { def: sd, low: gfx.low, fx: new SkinFx(this.sc, sd, gfx.low ? undefined : v.sp, 40, gfx.low) }; if (!gfx.low) preloadSkinFx(this.sc, sd.id); }   // (its skill effects: loaded on first sight)
        v.sk?.fx.update(o.x, o.y, v.sp.depth, v.sp.visible); }
      const au = gfx.low || o.au || form.startsWith('sk_') ? 0 : o.a;   // (low graphics: other players' auras off; a skin has its own outline)
      if (au !== v.aura) {
        if (v.glow) { v.sp.preFX?.remove(v.glow); v.glow = undefined; }
        v.aura = au; const c = VIP_AURA[au]; if (c && v.sp.preFX) v.glow = v.sp.preFX.addGlow(c.col, 1.6, 0, false, 0.1, 4);
      }
      if (v.glow) v.glow.outerStrength = 1.5 + Math.sin(now / 90 + o.x) * 0.5;
    }
    this.trade.update(tw);
  }
  destroy() { for (const id of [...this.views.keys()]) this.drop(id); this.bars.destroy(); this.trade.destroy(); }
}

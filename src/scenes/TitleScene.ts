import Phaser from 'phaser';
import { lang, setLang } from '../core/i18n';
import { showWait } from '../core/wait';
import { UIKit } from '../ui/kit';
import { hasSave, loadGame, startNewGame } from '../core/save';
import { runtime } from '../core/events';
import { unlockAudio, audioState, setMusic, setVolume } from '../audio/sfx';
import { uiOpt } from '../core/uiOptions';
import { newGameState } from '../core/state';
import { queueTd } from './TopDownScene';
import { loadAtlas } from '../world/atlas';
import { formKeyOf } from '../world/chars';
import { activeTier } from '../systems/stats';
import { guildOf } from '../systems/guild';
import { mountOn } from '../systems/mounts';
import { cloud, googleLinked, accountName, relogin, prevHeroes } from '../net/cloud';
import { openEnterCode, openPrev } from '../net/devices';
import { askName } from '../net/namePrompt';
import { showGoogleButton } from '../net/googleBtn';
import { takeResume, type Resume } from '../core/resume';

export class TitleScene extends Phaser.Scene {
  /** starting the game (the cloud must not restart this screen now) */
  busy = false;
  constructor() { super('Title'); }

  artLeft = 0; artMid = 0;
  create() {
    // turning the phone (portrait -> landscape) changes the screen size: lay the title out again
    // (not once the game is starting: going full screen resizes too, and a restart would cancel the start)
    let starting = false; this.busy = false;
    const relayout = () => { if (!starting) this.time.delayedCall(80, () => { if (this.sys.isActive() && !starting) this.scene.restart(); }); };
    this.scale.on('resize', relayout); this.events.once('shutdown', () => this.scale.off('resize', relayout));
    const u = this.scale.height / 360, VW = this.scale.width / u;
    this.cameras.main.setOrigin(0, 0).setZoom(u);
    const k = new UIKit(this, () => u);
    if (this.textures.exists('ai_cover')) {
      // (director 27 Nov) the pixel cover fills the screen (nearest-neighbour, never blurred), centred on the four heroes; a
      // wide screen crops a little sky / ground (more off the top, the heroes' feet stay), a narrow one the forest at the sides
      const bg = this.add.image(0, 0, 'ai_cover').setOrigin(0, 0);
      const sc = Math.max(VW / bg.width, 360 / bg.height); bg.setScale(sc);
      bg.x = Math.round(VW / 2 - bg.width * sc / 2); bg.y = Math.round((360 - bg.height * sc) * 0.3);
      this.artLeft = bg.x; this.artMid = VW / 2;
      // ✨ (director 27 Nov: "a little movement") light only — the picture itself stays still and sharp: the crown's glow
      //  breathes, the halos shimmer, the mage's orb blinks, lightning now and then in the storm, embers rise
      const P = (ax: number, ay: number) => ({ x: bg.x + ax * sc, y: bg.y + ay * sc });
      const glow = (ax: number, ay: number, w: number, h: number, tint: number, a0: number, a1: number, ms: number, delay = 0) => {
        const q = P(ax, ay), im = this.add.image(q.x, q.y, 'fx_glow').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setAlpha(a0);
        im.setScale(w * sc / Math.max(1, im.width), h * sc / Math.max(1, im.height));
        this.tweens.add({ targets: im, alpha: a1, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay });
        return im;
      };
      glow(343, 50, 150, 110, 0x5aff9a, 0.18, 0.5, 1800);   // the crown's curse
      const ring = glow(343, 70, 260, 150, 0xb05aff, 0.08, 0.22, 2600, 400);   // the storm's eye
      this.tweens.add({ targets: ring, angle: 360, duration: 24000, repeat: -1 });
      [[192, 203], [291, 226], [430, 213], [545, 209]].forEach(([x, y], i) => glow(x, y, 46, 16, 0xffd86a, 0.12, 0.55, 1100, i * 280));   // halos
      glow(441, 238, 30, 30, 0xbfe8ff, 0.2, 0.8, 700, 150);   // the mage's orb
      const flash = this.add.rectangle(VW / 2, 180, VW, 360, 0xd8c0ff, 0).setBlendMode(Phaser.BlendModes.ADD);
      const bolt = () => {   // lightning somewhere in the sky, a double flicker, then quiet for a few seconds
        if (!this.sys.isActive()) return;
        const q = P(80 + Math.random() * 528, 30 + Math.random() * 90), b = this.add.image(q.x, q.y, 'fx_glow').setTint(0xe8d0ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
        b.setScale(70 * sc / Math.max(1, b.width), 90 * sc / Math.max(1, b.height));
        this.tweens.chain({ targets: b, tweens: [{ alpha: 0.9, duration: 60 }, { alpha: 0.1, duration: 80 }, { alpha: 0.7, duration: 50 }, { alpha: 0, duration: 380 }], onComplete: () => b.destroy() });
        this.tweens.chain({ targets: flash, tweens: [{ alpha: 0.07, duration: 60 }, { alpha: 0, duration: 80 }, { alpha: 0.05, duration: 50 }, { alpha: 0, duration: 380 }] });
        this.time.delayedCall(3500 + Math.random() * 5000, bolt);
      };
      this.time.delayedCall(1500, bolt);
      for (let i = 0; i < 18; i++) {   // embers rising from the ground
        const e = this.add.rectangle(0, 0, 1.2, 1.2, Math.random() < 0.5 ? 0xffa040 : 0xffd080).setBlendMode(Phaser.BlendModes.ADD);
        const fly = () => { e.setPosition(Math.random() * VW, 330 + Math.random() * 40).setAlpha(0.9);
          this.tweens.add({ targets: e, y: e.y - 120 - Math.random() * 140, x: e.x + Math.random() * 60 - 30, alpha: 0, duration: 3500 + Math.random() * 3000, onComplete: fly }); };
        this.time.delayedCall(Math.random() * 4000, fly);
      }
      const sh = this.add.graphics();
      sh.fillStyle(0x0b0906, 0.35).fillRect(0, 76, VW, 92);   // (a soft band behind the logo: it reads on the castle)
      sh.fillGradientStyle(0x0b0906, 0x0b0906, 0x0b0906, 0x0b0906, 0, 0, 0.85, 0.85).fillRect(0, 230, VW, 130);
    } else this.add.graphics().fillGradientStyle(0x1a1438, 0x1a1438, 0x1b2420, 0x1b2420, 1).fillRect(0, 0, VW, 360);
    // motes
    for (let i = 0; i < 30; i++) {
      const m = this.add.image(Math.random() * VW, Math.random() * 360, 'fx_glow').setScale(0.08).setTint(0xe0ff8a).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: m, y: m.y - 40 - Math.random() * 40, x: m.x + Math.random() * 40 - 20, alpha: { from: 0.9, to: 0 }, duration: 3000 + Math.random() * 3000, repeat: -1, delay: Math.random() * 3000 });
    }
    // logo: drawn by the game (sharp on any screen, never baked into the picture)
    const art = this.textures.exists('ai_cover');
    const title = k.text(VW / 2, art ? 100 : 68, 'MOURNCROWN', art ? 34 : 38, '#ffe7a0', { fontFamily: 'Georgia, serif', fontStyle: 'bold', strokeThickness: 7, stroke: '#2a1408' }).setOrigin(0.5);
    title.setShadow(0, 3, '#000000', 6, true, true);
    const cx = art ? Math.max(90, this.artMid) : VW / 2;
    const sub = k.text(cx, art ? 156 : 104, lang() === 'en' ? 'Lift the curse • defend the last village' : 'ป่าต้องสาป • ชำระคำสาป ปกป้องหมู่บ้านสุดท้าย', 12, '#f3e6c4').setOrigin(0.5);
    sub.setShadow(0, 2, '#000000', 4, true, true);
    { // ✨ OPEN BETA (director 22 Nov: the cover says it) — a gold badge under the logo with a soft pulsing glow
      const by = art ? 133 : 128, bw = 132, bh = 22, g = this.add.graphics();
      const glow = this.add.image(cx, by, 'fx_glow').setTint(0xffc84a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55); glow.setScale(bw * 1.6 / Math.max(1, glow.width), bh * 3 / Math.max(1, glow.height));
      g.fillStyle(0x1a0f06, 0.88).fillRoundedRect(cx - bw / 2, by - bh / 2, bw, bh, 6).lineStyle(1.5, 0xffd84a, 1).strokeRoundedRect(cx - bw / 2, by - bh / 2, bw, bh, 6).lineStyle(1, 0x8a5a1a, 1).strokeRoundedRect(cx - bw / 2 + 3, by - bh / 2 + 3, bw - 6, bh - 6, 4);
      const bt = k.text(cx, by, 'OPEN BETA', 13, '#ffe7a0', { fontFamily: 'Georgia, serif', fontStyle: 'bold', stroke: '#3a1a04', strokeThickness: 4 }).setOrigin(0.5);
      bt.setShadow(0, 0, '#ffb030', 8, true, true);
      this.tweens.add({ targets: glow, alpha: { from: 0.3, to: 0.75 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: bt, scale: { from: 1, to: 1.05 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (!art) { const lg = this.add.graphics(); k.diamond(lg, VW / 2 - 150, 70, 6); k.diamond(lg, VW / 2 + 150, 70, 6); lg.lineStyle(1, 0xd9b45a, 1).lineBetween(VW / 2 - 120, 120, VW / 2 + 120, 120); }
    this.tweens.add({ targets: title, scale: { from: 1, to: 1.03 }, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const start = (fresh: boolean, rs?: Resume) => {
      starting = true; this.busy = true;   // (25 Nov: the server's save arriving now must not restart this screen — it threw a player resuming after an update back to the title)
      unlockAudio();
      // (no automatic full screen — director: players in a window got thrown into it; the ⛶ button on the top bar does it)
      const st = fresh ? startNewGame() : (loadGame() ?? startNewGame());
      runtime.state = st;
      audioState.sfx = st.sfx; setMusic(st.music); setVolume(uiOpt(st).vol);
      this.cameras.main.fadeOut(250, 0, 0, 0);
      // the village files were already coming in behind the title: let them finish here (the next scene finds them)
      const go = () => this.time.delayedCall(30, () => this.scene.start('TopDown', rs ? { stage: rs.stage, room: rs.room, guild: rs.guild, inside: (rs.inside ?? -1) >= 0 ? rs.inside : undefined, pos: { x: rs.x, y: rs.y }, farm: rs.farm } : undefined));
      this.time.delayedCall(260, () => { showWait(); if (this.load.isLoading()) this.load.once(Phaser.Loader.Events.COMPLETE, go); else go(); });
    };
    // a guest plays at once; a Google account keeps the hero on any device (it can be linked later in the menu — nothing is lost)
    const linked = googleLinked(), save = hasSave();
    let by = art ? 236 : 150, gy = -1;
    if (!linked) { gy = by + 22; by += 44; k.text(cx, gy - 22, '🔑 เคยเล่นแล้ว / ย้ายเครื่อง? เข้า Google บัญชีเดิม หรือกด 📱 ใส่โค้ดย้ายเครื่อง (มุมซ้ายบน)', 8.5, '#ffe7a0', art ? { backgroundColor: 'rgba(12,8,6,0.72)', padding: { x: 6, y: 2 } } : {}).setOrigin(0.5); }   // Google sign-in in the middle of the screen (Google draws it over the game) — a player changed phones, pressed guest and thought the hero was gone
    if (save) {
      this.add.existing(k.button(cx - 80, by, 160, 30, linked ? '▶ เล่นต่อ' : '▶ เล่นต่อ (แขก)', () => start(false), { size: 12, color: 0x1f4a2a }));
      this.add.existing(k.button(cx - 55, by + 36, 110, 18, 'เริ่มเกมใหม่', () => start(true), { size: 9 }));
    } else this.add.existing(k.button(cx - 90, by, 180, 30, linked ? '▶ เริ่มผจญภัย' : '▶ เล่นแบบแขก (ตัวละครใหม่)', () => start(true), { size: 11, color: linked ? undefined : 0x1f4a2a }));
    k.text(cx, 351, 'แนะนำ: เล่นแนวนอน + เต็มจอ  •  v0.3', 8, '#c8d8c0').setOrigin(0.5);
    // the game server: is the save kept there (net/cloud.ts)
    const cl = k.text(cx, 338, '', 7.5, '#9fd4ff').setOrigin(0.5);
    let note = '';
    const showCloud = () => cl.active && cl.setText(note || (relogin ? '🔑 เข้าสู่ระบบ Google อีกครั้ง เพื่อเล่นตัวละครเดิมของคุณ' : cloud.state === 'ok' || cloud.state === 'saving' ? (googleLinked() ? '☁ เชื่อม Google แล้ว — เข้าเครื่องไหนก็เจอตัวละครเดิม' : '☁ เล่นแบบแขกได้เลย • ผูก Google ทีหลังได้ที่เมนู ของไม่หาย') : cloud.state === 'error' ? '☁ ยังต่อเซิร์ฟไม่ได้ — กำลังลองใหม่เอง (เล่นไปก่อนได้)' : '☁ กำลังเชื่อมต่อเซิร์ฟ...')).setColor(relogin ? '#ffd84a' : cloud.state === 'error' ? '#c8b89a' : '#9fd4ff');
    if (gy >= 0) {
      const b = this.game.canvas.getBoundingClientRect(), px = b.left + cx * u * (b.width / this.scale.width), py = b.top + gy * u * (b.height / this.scale.height);
      const off = showGoogleButton(r => {
        if (r === 'switched') { off(); this.scene.restart(); return; }   // the hero of that Google account is now on this device
        if (r === 'linked') { off(); note = '✔ เชื่อม Google แล้ว — เข้าเครื่องไหนก็เจอตัวละครเดิม'; if (!accountName()) askName(n => { note = `✔ ยินดีต้อนรับ ${n}!`; showCloud(); }); }
        else if (r === 'cancel') note = 'ยกเลิกแล้ว — เล่นตัวละครบนเครื่องนี้ต่อ';
        else note = '✖ เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง';
        showCloud();
      }, { x: px, y: py, big: b.height > 600 });
      this.events.once('shutdown', off);
    }
    showCloud(); this.time.addEvent({ delay: 600, loop: true, callback: showCloud });
    // signed in with Google but no name yet (e.g. this device just loaded that account): name the hero now
    if (googleLinked() && !accountName()) askName(n => { note = `✔ ยินดีต้อนรับ ${n}!`; showCloud(); });
    // language switch (English by default on the first visit)
    // 📱 another device: type the code from the device that has the hero (no Google needed) / back to a hero played here before
    this.add.existing(k.button(10, 10, 132, 24, '📱 ใส่โค้ดย้ายเครื่อง', () => openEnterCode(() => location.reload()), { size: 9.5, color: 0x2a4a5a }));
    if (prevHeroes().length) this.add.existing(k.button(10, 38, 132, 22, '↩ ตัวละครเดิมบนเครื่องนี้', () => openPrev(() => location.reload()), { size: 8.5, color: 0x3a3a5a }));
    this.add.existing(k.button(VW - 118, 10, 108, 24, lang() === 'en' ? '🌐 ภาษาไทย' : '🌐 English', () => { setLang(lang() === 'en' ? 'th' : 'en'); location.reload(); }, { size: 10, color: 0x2a4a5a }));
    this.cameras.main.fadeIn(400);
    this.prefetch();
    // the game just reloaded itself for an update: straight back to where the player was (no title in between)
    const rs = takeResume();
    if (rs && hasSave()) {
      start(false, rs);
      // sound needs a tap after a reload (browser rule): the first tap brings it back
      const back = () => { unlockAudio(); };
      window.addEventListener('pointerdown', back, { once: true });
    }
  }

  /** fetch what the first scene (the village, or the guild village) waits for while the player looks at the title */
  prefetch() {
    try {
      const s = loadGame() ?? newGameState();
      queueTd(this, { gv: false, stageN: 0, st: null, boss: false, mount: !!mountOn(s), form: formKeyOf(s.cls, activeTier(s), s.look) });
      loadAtlas(this, 'skill'); loadAtlas(this, 'icon');   // the HUD's icons (TdUIScene)
      if (this.load.list.size) this.load.start();
    } catch { /* the scene loads what is missing itself */ }
  }
}

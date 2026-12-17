// 🤝 (director 27 Nov: "walk up to someone and a trade button shows over their head") the nearest other player standing next
// to the hero gets a small "🤝 เทรด" button over the head; a tap asks them to trade (ui/tradeDom.ts askTrade — the same
// checks as the party window). A page button, not a game object: a tap on it never walks / attacks in the game.
import type Phaser from 'phaser';
import { tr } from '../core/i18n';
import { askTrade, tradeBlocked } from './tradeDom';

/** how close (px in the world) a player must stand for the button */
export const TRADE_NEAR = 46;

export class TradeHead {
  private el: HTMLButtonElement | null = null; private who: { id: string; name: string } | null = null;
  constructor(private sc: Phaser.Scene) {}
  private make() {
    const b = document.createElement('button');
    b.style.cssText = 'position:fixed;z-index:6;transform:translate(-50%,-100%);border:1px solid #ffd84a;border-radius:10px;background:rgba(40,28,10,.88);color:#ffd84a;font:700 12px system-ui;padding:3px 9px;cursor:pointer;pointer-events:auto;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.5)';
    const stop = (e: Event) => e.stopPropagation();
    b.addEventListener('pointerdown', stop); b.addEventListener('touchstart', stop, { passive: true });
    b.onclick = e => { e.stopPropagation(); const w = this.who; if (w) void askTrade(w.id, w.name); };
    document.body.appendChild(b); this.el = b; return b;
  }
  /** each frame: who stands next to the hero (or null) and where the top of their head is (world) */
  update(t: { id: string; name: string; x: number; y: number } | null) {
    const ui = this.sc.scene.get('TdUI') as unknown as { panels?: { isOpen: boolean } } | null;   // (a window open over the game: hidden)
    if (!t || tradeBlocked() || ui?.panels?.isOpen) { if (this.el) this.el.style.display = 'none'; this.who = null; return; }
    const b = this.el ?? this.make(), cam = this.sc.cameras.main, cv = this.sc.game.canvas.getBoundingClientRect();
    const k = cv.width / this.sc.scale.width, sx = (t.x - cam.worldView.x) * cam.zoom * k + cv.left, sy = (t.y - cam.worldView.y) * cam.zoom * k + cv.top;
    if (this.who?.id !== t.id) b.textContent = `🤝 ${tr('เทรด')}`;
    this.who = { id: t.id, name: t.name };
    b.style.display = ''; b.style.left = `${Math.round(sx)}px`; b.style.top = `${Math.round(sy - 4)}px`;
  }
  destroy() { this.el?.remove(); this.el = null; this.who = null; }
}

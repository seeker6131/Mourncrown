// ⭐ Claiming the main quest's reward (23 Nov audit — "the server refused" on a reward): online the SERVER decides it, with
// its own counts; the game no longer pays itself first and then gets told off. If the server's count is behind, the player
// is told plainly and the screen takes the server's numbers.
import { act, actServer, isOnline, refused } from '../net/client';
import { play } from '../net/play';
import { bus, EV } from '../core/events';
import type { TdQuest } from '../systems/tdQuests';

let busy = false;
export function claimMainQuest(done: (q: (TdQuest & { skillPt?: number }) | null) => void) {
  if (!isOnline()) { done(act('claimTdQuest', {}) as never); return; }
  if (busy) return; busy = true;
  actServer('claimTdQuest', {}).then(q => {
    busy = false;
    if (q && !refused(q)) { done(q as never); return; }
    const why = refused(q) ? q.refused : '';
    play.resync();
    bus.emit(EV.TOAST, why === 'offline' || why === 'timeout' ? '⚠ เน็ตหลุด/ช้า — ลองกดรับรางวัลใหม่อีกครั้ง' : '⏳ เซิร์ฟยังนับไม่ครบ — อัปเดตความคืบหน้าให้ตรงแล้ว ทำต่ออีกนิดแล้วกดใหม่', '#ffd0a0');
    done(null);
  });
}

// A name tag's look over a hero's head: gold (bold, softly glowing) for the diamond wheel's gold name, else its usual colour.
import type Phaser from 'phaser';
/** look: false / 0 = the usual colour · true / 1 = gold · 2 = 🌊 deep sea (the team shard shop) */
export function nameStyle(t: Phaser.GameObjects.Text, look: boolean | number, col: string, stroke: string) {
  const sea = look === 2, gold = !sea && !!look;
  if (sea) { t.setColor('#6af0e0').setStroke('#04232a', 3).setFontStyle('bold').setShadow(0, 0, '#2ad8ff', 4, false, true); return; }
  t.setColor(gold ? '#ffd23a' : col).setStroke(gold ? '#5a3000' : stroke, 3).setFontStyle(gold ? 'bold' : '').setShadow(0, 0, gold ? '#ffb000' : '#000', gold ? 4 : 0, false, gold);
}

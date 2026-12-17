import { describe, it, expect } from 'vitest';
import { ITEMS } from '../src/data/items';
import { itemGuide, itemUses, itemSources } from '../src/systems/itemGuide';

describe('📖 every item says what it is for, where it comes from and what the shop pays', () => {
  it('all items', () => {
    const missing: string[] = [];
    for (const d of Object.values(ITEMS)) {
      const g = itemGuide({ uid: 1, id: d.id, qty: 1, upg: 0 } as never);
      expect(g.some(l => l.startsWith('💰'))).toBe(true);
      if (!itemUses(d).length || !itemSources(d).length) missing.push(`${d.id}${itemUses(d).length ? '' : ' (no use)'}${itemSources(d).length ? '' : ' (no source)'}`);
    }
    expect(missing).toEqual([]);
  });
});

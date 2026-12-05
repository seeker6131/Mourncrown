import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { addItem, useItem } from '../src/systems/inventory';
import { buffWant, setPot } from '../src/systems/potions';

describe('🧪 auto buff potions (Hizeds 3 Dec)', () => {
  it('drinks the chosen tonic / elixir only into an empty slot, only from the bag; off = nothing', () => {
    const s = startNewGame(); s.inventory = []; const now = Date.now();
    expect(buffWant(s, now)).toBeNull();
    setPot(s, { bBuff: 'tonic_atk', bElix: 'elix_iron' });
    expect(buffWant(s, now)).toBeNull();   // (none in the bag)
    addItem(s, 'tonic_atk', 2); addItem(s, 'elix_iron', 1);
    expect(buffWant(s, now)!.id).toBe('tonic_atk');
    (s as { buff?: unknown }).buff = { stat: 'atk', pct: 10, until: now + 60000 };   // (the buff slot is busy: a meal, another tonic…)
    expect(buffWant(s, now)!.id).toBe('elix_iron');
    (s as { elixir?: unknown }).elixir = { until: now + 60000 };
    expect(buffWant(s, now)).toBeNull();
    expect(buffWant(s, now + 61000)!.id).toBe('tonic_atk');   // (ran out: again)
    setPot(s, { bBuff: 'hp_potion', bElix: '' }); addItem(s, 'hp_potion', 1);
    expect(buffWant(s, now + 61000)).toBeNull();   // (only tonics / elixirs)
    void useItem;
  });
});

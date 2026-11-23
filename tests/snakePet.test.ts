import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { invSize } from '../src/core/state';
import { activeSnake, activeFox, setSnake, setFox, snakeGift, SNAKE_GIFT_UNTIL, SNAKE_BAG } from '../src/systems/cosmetics';

describe('the OBT gift snake', () => {
  it('given once before the end of 30 Nov, out at once; the bag +5 while it is out', () => {
    const s = startNewGame(), base = invSize(s);
    expect(snakeGift(s, SNAKE_GIFT_UNTIL - 1000)).toBe(true);
    expect(snakeGift(s, SNAKE_GIFT_UNTIL - 1000)).toBe(false);   // (once)
    expect(activeSnake(s)).toBe(true); expect(invSize(s)).toBe(base + SNAKE_BAG);
    setSnake(s, false); expect(invSize(s)).toBe(base);
    expect(snakeGift(startNewGame(), SNAKE_GIFT_UNTIL)).toBe(false);   // (too late)
  });
  it('one pet at the feet: the fox or the snake; not owned = refused', () => {
    const s = startNewGame() as never as { pets: string[] }; s.pets = ['fox'];
    expect(setSnake(s as never, true)).toEqual({ refused: 'owned' });
    snakeGift(s as never, 0); expect(activeFox(s as never)).toBe(true); expect(activeSnake(s as never)).toBe(false);   // (the fox out stays out)
    setSnake(s as never, true); expect(activeSnake(s as never)).toBe(true); expect(activeFox(s as never)).toBe(false);
    setFox(s as never, true); expect(activeFox(s as never)).toBe(true); expect(activeSnake(s as never)).toBe(false);
  });
});

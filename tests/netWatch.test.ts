import { it, expect, vi, beforeEach, afterEach } from 'vitest';

class FakeWS extends EventTarget { static OPEN = 1; static CLOSING = 2; static CLOSED = 3; readyState = 1; sent: string[] = []; closed = 0;
  send(d: string) { this.sent.push(d); } close() { this.closed++; this.readyState = 3; this.dispatchEvent(new Event('close')); } }
beforeEach(() => { vi.useFakeTimers(); (globalThis as unknown as { WebSocket: unknown }).WebSocket = FakeWS; });
afterEach(() => { vi.useRealTimers(); });

it('📶 pings every 15 s and drops a socket that heard nothing for 40 s', async () => {
  const { watchSocket } = await import('../src/net/netWatch');
  const ws = new FakeWS(); let dead = 0;
  watchSocket(ws as unknown as WebSocket, () => dead++);
  vi.advanceTimersByTime(15000); expect(ws.sent).toEqual(['ping']);
  vi.advanceTimersByTime(15000); expect(dead).toBe(0);
  vi.advanceTimersByTime(15000); expect(dead).toBe(1); expect(ws.closed).toBe(1);   // (45 s of silence)
});
it('📶 a socket that keeps hearing back (pong / any message) stays', async () => {
  const { watchSocket } = await import('../src/net/netWatch');
  const ws = new FakeWS(); let dead = 0;
  watchSocket(ws as unknown as WebSocket, () => dead++);
  for (let i = 0; i < 20; i++) { vi.advanceTimersByTime(15000); ws.dispatchEvent(new Event('message')); }
  expect(dead).toBe(0); expect(ws.sent.length).toBe(20);
});
it('📶 reconnect waits: 0.5 → 1 → 2 → 4 → 5 s at most, spread ±25%', async () => {
  const { nextWait, spread } = await import('../src/net/netWatch');
  let w = 500; const seq = [w]; for (let i = 0; i < 5; i++) { w = nextWait(w); seq.push(w); }
  expect(seq).toEqual([500, 1000, 2000, 4000, 5000, 5000]);
  for (let i = 0; i < 50; i++) { const s = spread(4000); expect(s).toBeGreaterThanOrEqual(3000); expect(s).toBeLessThanOrEqual(5000); }
});

// A stand-in for the Thunder slip-check API (https://api.thunder.in.th/v2), for local tests only: the local server
// talks to it when started with THUNDER_BASE=http://127.0.0.1:<port>/v2. Every slip it is sent is "a 99 baht
// transfer into the game's account, a minute ago", with a new transRef each time. Only the key below is accepted
// (type it into the back office's Thunder form, or POST /api/admin/thunder {key}).
//   node tools/web/fakethunder.mjs [port]        (default 8796)
import http from 'node:http';
export const GOOD = '0f1e2d3c-4b5a-4978-8a6b-5c4d3e2f1a0b';
const PORT = Number(process.argv[2] || process.env.FAKE_THUNDER_PORT || 8796);
let n = 0;
http.createServer((req, res) => {
  const key = String(req.headers.authorization || '').replace('Bearer ', '');
  res.setHeader('content-type', 'application/json');
  if (key !== GOOD) { res.statusCode = 401; return res.end(JSON.stringify({ success: false, error: { code: 'INVALID_API_KEY', message: 'bad' } })); }
  if (req.url.endsWith('/verify/bank')) {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      const b = JSON.parse(body);
      n++;
      console.log('verify', n, String(b.base64).slice(0, 30), String(b.base64).length, b.matchAccount, b.checkDuplicate);
      res.end(JSON.stringify({ success: true, message: 'ok', data: { isDuplicate: false, matchedAccount: { bankNumber: '123-4-56789-0' }, amountInSlip: 99,
        rawSlip: { transRef: 'WEBREF' + n + Date.now(), date: new Date(Date.now() - 60e3).toISOString(), amount: { amount: 99 },
          sender: { bank: { short: 'KBANK' }, account: { name: { th: 'นาย ทดสอบ ผู้โอน' } } }, receiver: {} } } }));
    });
    return;
  }
  return res.end(JSON.stringify({ success: true, message: 'ok', data: {
    application: { name: 'Life City', autoRenew: { expired: true, quota: false, createdAt: '2026-12-01T00:00:00Z', expiresAt: '2027-01-14T00:00:00Z' }, quota: { used: 12, max: 3500, remaining: 3488, totalUsed: 40 } },
    branch: { name: 'main', isActive: true, quota: { used: 12, totalUsed: 40 } }, account: { email: 'test@example.com', credit: 0 }, product: { name: 'Basic' } } }));
}).listen(PORT, () => console.log('FAKE THUNDER on ' + PORT));

// The built site with its real headers, on top of a local Solana runtime. For tests only.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { LiteSVM } from 'litesvm';
import { VersionedTransaction } from '@solana/web3.js';
import { readEntry, badge, isAddress, b58, type Entry } from '../lib/spare.js';
const svm = new LiteSVM(), list: Entry[] = [], done = new Map<string, Entry>();
const headers = Object.fromEntries(JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.map((h: any) => [h.key, h.value]));
const type: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', wasm: 'application/wasm', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' };
createServer(async (q, s) => {
  const u = new URL(q.url!, 'http://x'), p = u.pathname, json = (o: unknown, c = 200) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (p === '/__send') {
    const body: Buffer[] = []; for await (const c of q) body.push(c as Buffer);
    const raw = Buffer.concat(body), t = VersionedTransaction.deserialize(raw), m = t.message as any, keys = m.accountKeys.map((k: any) => k.toBase58()) as string[];
    svm.airdrop(keys[0] as any, 1_000_000_000n as any);
    const r: any = svm.sendTransaction({ messageBytes: t.message.serialize(), signatures: { [keys[0]]: t.signatures[0] } } as any);
    if (typeof r.logs !== 'function') return json({ error: String(r.err?.()) }, 400);
    const tx = b58.encode(t.signatures[0]), e = readEntry({ blockTime: Math.floor(Date.now() / 1000), meta: { err: null }, transaction: { signatures: [tx], message: { accountKeys: keys, header: m.header, instructions: m.instructions } } });
    if (e) { list.unshift(e); done.set(tx, e); } return json({ tx });
  }
  if (p === '/__seed') { for (let i = 0; i < 12; i++) { const k = () => b58.encode(crypto.getRandomValues(new Uint8Array(32))); list.push({ wallet: k(), print: k(), proof: k(), tx: k() + k(), time: Math.floor(Date.now() / 1000) - 300 * (i + 1) ** 2 }); } return json({}); }
  if (p === '/api/registry') return json({ total: list.length, unread: 0, entries: list });
  if (p === '/api/check') { const w = u.searchParams.get('wallet')!; return isAddress(w) ? json({ entries: list.filter(e => e.wallet === w) }) : json({ error: 'bad' }, 400); }
  if (p === '/api/blockhash') return json({ blockhash: svm.latestBlockhash() });
  if (p === '/api/status') { const e = done.get(u.searchParams.get('tx')!); return json(e ? { state: 'done', entry: e } : { state: 'waiting' }); }
  if (p === '/api/coin') return json({ creator: list[0]?.wallet ?? '', entries: list.slice(0, 1) });
  if (p === '/api/badge') { s.writeHead(200, { 'content-type': 'image/svg+xml' }); return s.end(badge(list.some(e => e.wallet === u.searchParams.get('wallet')) ? 'ready' : 'none', u.searchParams.get('theme') === 'light')); }
  const f = `dist${p === '/' ? '/index.html' : existsSync(`dist${p}.html`) ? `${p}.html` : p}`;
  if (!existsSync(f)) { s.writeHead(404); return s.end('not found'); }
  s.writeHead(200, { ...headers, 'content-type': type[f.split('.').pop()!] ?? 'application/octet-stream' }); s.end(readFileSync(f));
}).listen(5300, () => console.log('up'));

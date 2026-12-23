import { sparesOf } from '../lib/rpc.js';
import { badge, isAddress } from '../lib/spare.js';
export async function GET(req: Request) {
  const q = new URL(req.url, 'http://x').searchParams, wallet = q.get('wallet') ?? '';
  let state: 'ready' | 'none' | 'unknown' = 'unknown';
  if (isAddress(wallet)) try { const r = await sparesOf(wallet); state = r.entries.length ? 'ready' : r.missed ? 'unknown' : 'none'; } catch { /* shown as unknown */ }
  return new Response(badge(state, q.get('theme') === 'light'), { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': `public, max-age=60, s-maxage=${state === 'unknown' ? 5 : 60}`, 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' } });
}

/** Server only. Reads Solana and never writes. */
import { getCache } from '@vercel/functions';
import { readEntry, REGISTRY, walletTag, readMemo, type Entry } from './spare.js';

const NODES = [process.env.SOLANA_RPC_URL, 'https://api.mainnet-beta.solana.com', 'https://solana-rpc.publicnode.com'].filter((u): u is string => !!u);
export async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  let last: unknown;
  for (const url of NODES) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(7000) });
      if (!r.ok) throw new Error(`${method} ${r.status}`);
      const j = await r.json() as { result?: T; error?: { message: string } };
      if (j.error) throw new Error(`${method} ${j.error.message}`);
      return j.result as T;
    } catch (e) { last = e; }
  }
  console.error('all RPC nodes failed', method, last);
  throw last;
}

const local = new Map<string, Entry | 0>();
/** A finished transaction never changes, so each one is read once and remembered. */
export async function entryOf(tx: string): Promise<Entry | null> {
  if (local.has(tx)) return local.get(tx) || null;
  const cache = getCache({ namespace: 'spare-v1' });
  const kept = await cache.get(tx).catch(() => undefined) as Entry | 0 | undefined;
  if (kept !== undefined && kept !== null) { local.set(tx, kept); return kept || null; }
  const raw = await rpc<Parameters<typeof readEntry>[0]>('getTransaction', [tx, { encoding: 'json', commitment: 'confirmed', maxSupportedTransactionVersion: 0 }]);
  if (!raw) return null;
  const entry = readEntry(raw);
  if (entry && entry.time === null) return entry;
  local.set(tx, entry ?? 0);
  await cache.set(tx, entry ?? 0, { ttl: 60 * 60 * 24 * 30 }).catch(() => {});
  return entry;
}

type Sig = { signature: string; err: unknown; memo: string | null };
const looksRight = (s: Sig) => !s.err && !!s.memo && s.memo.split('; ').some(m => readMemo(m.replace(/^\[\d+\] /, '')));

async function read(address: string, pages: number, budget: number) {
  const sigs: Sig[] = [];
  let before: string | undefined;
  for (let i = 0; i < pages; i++) {
    const page = await rpc<Sig[]>('getSignaturesForAddress', [address, { limit: 1000, commitment: 'confirmed', ...(before && { before }) }]);
    sigs.push(...page.filter(looksRight));
    if (page.length < 1000) break;
    before = page[page.length - 1].signature;
  }
  const entries: Entry[] = []; let missed = 0, fresh = 0;
  const queue = sigs.map((s, i) => [s.signature, i] as const), found: (Entry | null)[] = [];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      if (!local.has(job[0]) && fresh++ >= budget) { missed++; continue; }
      try { found[job[1]] = await entryOf(job[0]); } catch { missed++; }
    }
  }));
  for (const e of found) if (e) entries.push(e);
  return { entries, missed };
}
export const registry = () => read(REGISTRY, 5, 400);
export async function sparesOf(wallet: string) {
  const r = await read(walletTag(wallet), 1, 40);
  return { entries: r.entries.filter(e => e.wallet === wallet), missed: r.missed };
}
export const reply = (body: unknown, seconds = 0, status = 200) => Response.json(body, { status, headers: { 'cache-control': seconds ? `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds * 4}` : 'no-store' } });
export const fail = (e: unknown) => { console.error(e); return reply({ error: 'Solana did not answer. Try again in a moment.' }, 0, 502); };

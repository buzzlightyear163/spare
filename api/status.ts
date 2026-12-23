import { entryOf, fail, reply, rpc } from '../lib/rpc.js';
export async function GET(req: Request) {
  const tx = new URL(req.url, 'http://x').searchParams.get('tx') ?? '';
  if (!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(tx)) return reply({ error: 'That is not a transaction.' }, 0, 400);
  try {
    const s = (await rpc<{ value: ({ err: unknown; confirmationStatus: string } | null)[] }>('getSignatureStatuses', [[tx], { searchTransactionHistory: true }])).value[0];
    if (s?.err) return reply({ state: 'failed' });
    if (!s || s.confirmationStatus === 'processed') return reply({ state: 'waiting' });
    const entry = await entryOf(tx);
    return reply(entry ? { state: 'done', entry } : { state: 'waiting' });
  } catch (e) { return fail(e); }
}

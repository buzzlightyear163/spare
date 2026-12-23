import { fail, registry, reply } from '../lib/rpc.js';
export async function GET() {
  try {
    const { entries, missed } = await registry();
    const seen = new Set<string>(), latest = entries.filter(e => !seen.has(e.wallet) && seen.add(e.wallet));
    return reply({ total: latest.length, unread: missed, entries: latest.slice(0, 100) }, 10);
  } catch (e) { return fail(e); }
}

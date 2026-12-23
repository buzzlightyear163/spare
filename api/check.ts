import { fail, reply, sparesOf } from '../lib/rpc.js';
import { isAddress } from '../lib/spare.js';
export async function GET(req: Request) {
  const wallet = new URL(req.url, 'http://x').searchParams.get('wallet') ?? '';
  if (!isAddress(wallet)) return reply({ error: 'That is not a Solana address.' }, 0, 400);
  try {
    const { entries, missed } = await sparesOf(wallet);
    if (!entries.length && missed) throw new Error('unread entries');
    return reply({ wallet, entries }, 5);
  } catch (e) { return fail(e); }
}

import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { concatBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { fail, reply, rpc, sparesOf } from '../lib/rpc.js';
import { b58, isAddress } from '../lib/spare.js';

const PUMP = b58.decode('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P');
/** The address of a coin's bonding curve account on pump.fun, which names its creator. */
export function curveOf(mint: string) {
  for (let bump = 255; bump >= 0; bump--) {
    const h = sha256(concatBytes(utf8ToBytes('bonding-curve'), b58.decode(mint), Uint8Array.of(bump), PUMP, utf8ToBytes('ProgramDerivedAddress')));
    try { ed25519.Point.fromBytes(h); } catch { return b58.encode(h); }
  }
  throw new Error('no address');
}
export async function GET(req: Request) {
  const mint = new URL(req.url, 'http://x').searchParams.get('mint') ?? '';
  if (!isAddress(mint)) return reply({ error: 'That is not a coin address.' }, 0, 400);
  try {
    const { value } = await rpc<{ value: { data: [string, string]; owner: string } | null }>('getAccountInfo', [curveOf(mint), { encoding: 'base64', commitment: 'confirmed' }]);
    const data = value && value.owner === b58.encode(PUMP) ? Buffer.from(value.data[0], 'base64') : null;
    if (!data || data.length < 81) return reply({ error: 'No pump.fun coin at that address.' }, 0, 404);
    const creator = b58.encode(data.subarray(49, 81));
    return reply({ mint, creator, entries: (await sparesOf(creator)).entries }, 10);
  } catch (e) { return fail(e); }
}

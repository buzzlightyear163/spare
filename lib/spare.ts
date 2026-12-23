/** The Spare format, version 1. Used by the site, the API and the tests. Holds no secrets. */
import { sha256 } from '@noble/hashes/sha2.js';
import { utf8ToBytes, concatBytes } from '@noble/hashes/utils.js';
import { base58 } from '@scure/base';

export const b58 = base58;
export const SYSTEM = '11111111111111111111111111111111';
export const MEMO = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
export const CONTEXT = 'spare/v1';

/** Nobody holds a key for these addresses: each one is a hash. They only make our memos easy to find. */
export const REGISTRY = b58.encode(sha256(utf8ToBytes('spare/v1/registry')));
export const walletTag = (wallet: string) => b58.encode(sha256(concatBytes(utf8ToBytes('spare/v1/wallet/'), b58.decode(wallet))));

export const isAddress = (s: string) => { try { return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s) && b58.decode(s).length === 32; } catch { return false; } };
export const short = (s: string, n = 4) => `${s.slice(0, n)}…${s.slice(-n)}`;
export const fingerprint = (publicKey: Uint8Array) => b58.encode(sha256(publicKey));

export const linkText = (wallet: string, print: string) => [
  'Spare v1',
  '',
  'I link this wallet to my spare key.',
  '',
  `Wallet: ${wallet}`,
  `Spare key (ML-DSA-44): ${print}`,
  '',
  'This is a message, not a transaction. It cannot move funds.',
].join('\n');
/** What the spare key signs: the same text and the wallet's signature on it. */
export const replyText = (wallet: string, print: string, walletSignature: string) => `${linkText(wallet, print)}\n\nWallet signature: ${walletSignature}`;

export const memoText = (print: string, proof: string) => `spare:v1:ml-dsa-44:${print}:${proof}`;
const MEMO_FORM = /^spare:v1:ml-dsa-44:([1-9A-HJ-NP-Za-km-z]{32,44}):([1-9A-HJ-NP-Za-km-z]{32,44})$/;
export const readMemo = (text: string) => { const m = MEMO_FORM.exec(text); return m && isAddress(m[1]) && isAddress(m[2]) ? { print: m[1], proof: m[2] } : null; };

/** An unsigned transaction: a transfer of 0 SOL from the wallet to itself that carries the two tags, and the memo. */
export function anchorTransaction(wallet: string, blockhash: string, memo: string): Uint8Array {
  const text = utf8ToBytes(memo);
  if (text.length > 127 * 2) throw new Error('memo too long');
  const size = text.length < 128 ? [text.length] : [(text.length & 127) | 128, text.length >> 7];
  const keys = [wallet, REGISTRY, walletTag(wallet), SYSTEM, MEMO].map(k => b58.decode(k));
  const message = concatBytes(
    Uint8Array.of(1, 0, 4, keys.length), ...keys, b58.decode(blockhash),
    Uint8Array.of(2, 3, 4, 0, 0, 1, 2, 12, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    Uint8Array.of(4, 1, 0, ...size), text,
  );
  return concatBytes(Uint8Array.of(1), new Uint8Array(64), message);
}

export type Entry = { wallet: string; print: string; proof: string; tx: string; time: number | null };
type RawTx = { blockTime?: number | null; meta?: { err: unknown } | null; transaction: { signatures: string[]; message: { accountKeys: string[]; header: { numRequiredSignatures: number }; instructions: { programIdIndex: number; accounts: number[]; data: string }[] } } };

/** Reads a transaction as an entry, or null. The wallet must have signed the memo itself, so nobody can register for another. */
export function readEntry(raw: RawTx | null): Entry | null {
  if (!raw || !raw.meta || raw.meta.err) return null;
  const { accountKeys: keys, header, instructions } = raw.transaction.message;
  if (!keys.includes(REGISTRY)) return null;
  for (const ix of instructions) {
    if (keys[ix.programIdIndex] !== MEMO || ix.accounts.length !== 1 || ix.accounts[0] >= header.numRequiredSignatures) continue;
    let memo = null;
    try { memo = readMemo(new TextDecoder('utf-8', { fatal: true }).decode(b58.decode(ix.data))); } catch { /* not text */ }
    const wallet = keys[ix.accounts[0]];
    if (memo && keys.includes(walletTag(wallet))) return { wallet, ...memo, tx: raw.transaction.signatures[0], time: raw.blockTime ?? null };
  }
  return null;
}

/** The badge a dev puts on their own site. It is drawn on every request, so it always shows what the chain says. */
export function badge(state: 'ready' | 'none' | 'unknown', light = false) {
  const [title, sub] = { ready: ['Spare-ready', 'Dev wallet has a spare key'], none: ['No spare yet', 'Dev wallet has no spare key'], unknown: ['Spare', 'Could not check right now'] }[state];
  const back = light ? '#ffffff' : '#0b0b0d', ink = light ? '#0b0b0d' : '#ffffff', w = 232, h = 56, on = state === 'ready';
  const step = (i: number) => `M${8 + i} ${i}H${w - 8 - i}V${4 + i}H${w - 4 - i}V${8 + i}H${w - i}V${h - 8 - i}H${w - 4 - i}V${h - 4 - i}H${w - 8 - i}V${h - i}H${8 + i}V${h - 4 - i}H${4 + i}V${h - 8 - i}H${i}V${8 + i}H${4 + i}V${4 + i}H${8 + i}z`;
  const c = on ? ['#ffa800', '#ff1f55', '#00a368', '#1650ff', light ? '#0c0c10' : '#ffffff'] : Array(5).fill('#8b8b93');
  const key = `<g transform="translate(17 10) scale(3)" shape-rendering="crispEdges"><path fill="${c[0]}" d="M2 0h3v1h1v1h1v3H6v1H5v0H2V5H1V2h1V1h0zM3 2v2h1V2z" fill-rule="evenodd"/><path fill="${c[1]}" d="M2 6h3v1H2z"/><path fill="${c[2]}" d="M3 7h1v5H3z"/><path fill="${c[3]}" d="M4 8h2v1H4z"/><path fill="${c[4]}" d="M4 10h3v2H4z"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}. ${sub}."><path fill="${ink}" d="${step(0)}"/><path fill="${back}" d="${step(1.5)}"/>${key}<g fill="${ink}" font-family="'Host Grotesk','Helvetica Neue',Helvetica,Arial,sans-serif"><text x="52" y="26" font-size="16" font-weight="700" letter-spacing="-.3">${title}</text><text x="52" y="42" font-size="11.5" opacity=".7" textLength="${state === 'none' ? 152 : 146}" lengthAdjust="spacingAndGlyphs">${sub}</text></g></svg>`;
}

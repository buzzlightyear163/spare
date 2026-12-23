/** Everything that touches the spare key. It runs in this tab and talks to nothing but our own .wasm file. */
import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { concatBytes, utf8ToBytes, bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { b58, CONTEXT, fingerprint, isAddress, linkText, replyText } from '../lib/spare.js';
import { WASM_SHA256 } from './wasm-hash.js';

type Exports = { memory: WebAssembly.Memory; io_ptr(): number; keygen(): number; sign(c: number, m: number): number; verify(c: number, m: number): number; wipe(): void };
const SIZE = { seed: 32, rnd: 32, pk: 1312, sk: 2560, sig: 2420, ctx: 255, msg: 8192 } as const;
type Field = keyof typeof SIZE;
const AT = {} as Record<Field, number>;
let end = 0;
for (const k of Object.keys(SIZE) as Field[]) { AT[k] = end; end += SIZE[k]; }

export class SpareCode {
  private constructor(private x: Exports) {}
  static async load(bytes: Uint8Array): Promise<SpareCode> {
    if (bytesToHex(sha256(bytes)) !== WASM_SHA256) throw new Error('The key code did not match its checksum. Reload the page.');
    const { instance } = await WebAssembly.instantiate(bytes as BufferSource, {}) as unknown as WebAssembly.WebAssemblyInstantiatedSource;
    return new SpareCode(instance.exports as unknown as Exports);
  }
  private view(k: Field) { return new Uint8Array(this.x.memory.buffer, this.x.io_ptr() + AT[k], SIZE[k]); }
  private put(k: Field, v: Uint8Array) { if (v.length > SIZE[k]) throw new Error(`${k} is too long`); this.view(k).set(v); }

  publicKey(seed: Uint8Array): Uint8Array {
    try { this.put('seed', seed); if (!this.x.keygen()) throw new Error('Key generation failed. Try again.'); return this.view('pk').slice(); } finally { this.x.wipe(); }
  }
  sign(seed: Uint8Array, message: string): Uint8Array {
    const ctx = utf8ToBytes(CONTEXT), msg = utf8ToBytes(message);
    try {
      this.put('seed', seed);
      if (!this.x.keygen()) throw new Error('Key generation failed. Try again.');
      this.put('rnd', crypto.getRandomValues(new Uint8Array(32))); this.put('ctx', ctx); this.put('msg', msg);
      if (!this.x.sign(ctx.length, msg.length)) throw new Error('The spare key could not sign. Try again.');
      return this.view('sig').slice();
    } finally { this.x.wipe(); }
  }
  verify(publicKey: Uint8Array, message: string, signature: Uint8Array): boolean {
    if (publicKey.length !== SIZE.pk || signature.length !== SIZE.sig) return false;
    const ctx = utf8ToBytes(CONTEXT), msg = utf8ToBytes(message);
    this.put('pk', publicKey); this.put('sig', signature); this.put('ctx', ctx); this.put('msg', msg);
    return this.x.verify(ctx.length, msg.length) === 1;
  }
}

let loading: Promise<SpareCode> | undefined;
export const spareCode = () => (loading ??= fetch('/wasm/spare-key.wasm').then(async r => {
  if (!r.ok) throw new Error('The key code did not load. Check your connection and reload.');
  return SpareCode.load(new Uint8Array(await r.arrayBuffer()));
}).catch(e => { loading = undefined; throw e; }));

// Backup code: "spare1" + base58(salt 16, iv 12, AES-256-GCM of the 32-byte seed with its tag 48).
const ROUNDS = 600_000;
async function lock(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', utf8ToBytes(password.normalize('NFKC')) as BufferSource, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ROUNDS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const aad = utf8ToBytes('spare/v1/backup') as BufferSource;
export async function sealSeed(seed: Uint8Array, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, await lock(password, salt), seed as BufferSource);
  return 'spare1' + b58.encode(concatBytes(salt, iv, new Uint8Array(box)));
}
export async function openSeed(code: string, password: string): Promise<Uint8Array> {
  const clean = code.replace(/\s+/g, '');
  let raw: Uint8Array;
  try { raw = b58.decode(clean.replace(/^spare1/, '')); } catch { throw new Error('That is not a Spare backup code.'); }
  if (!clean.startsWith('spare1') || raw.length !== 76) throw new Error('That is not a complete Spare backup code.');
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(16, 28) as BufferSource, additionalData: aad }, await lock(password, raw.slice(0, 16)), raw.slice(28) as BufferSource));
  } catch { throw new Error('Wrong password, or the backup is damaged.'); }
}

export type Backup = { format: 'spare-backup'; version: 1; wallet: string; algorithm: 'ML-DSA-44'; fingerprint: string; code: string; encryption: string; note: string };
export const backupFile = (wallet: string, print: string, code: string): Backup => ({
  format: 'spare-backup', version: 1, wallet, algorithm: 'ML-DSA-44', fingerprint: print, code,
  encryption: `PBKDF2-SHA256, ${ROUNDS} rounds, AES-256-GCM. code = "spare1" + base58(salt 16 | iv 12 | sealed seed 48), additional data "spare/v1/backup".`,
  note: 'This file and your password together are your spare key. Nobody can reset the password.',
});

export type Proof = { format: 'spare-proof'; version: 1; wallet: string; algorithm: 'ML-DSA-44'; publicKey: string; walletSignature: string; spareSignature: string; transaction?: string };
export const proofHash = (spareSignature: Uint8Array) => b58.encode(sha256(spareSignature));

/** Checks both signatures of a proof file. Returns the fingerprint and proof hash that must be on chain. */
export function checkProof(code: SpareCode, p: Proof): { print: string; proof: string } {
  if (p?.format !== 'spare-proof' || p.version !== 1 || !isAddress(p.wallet)) throw new Error('That is not a Spare proof file.');
  const pk = hexToBytes(p.publicKey), reply = hexToBytes(p.spareSignature), print = fingerprint(pk);
  if (!ed25519.verify(b58.decode(p.walletSignature), utf8ToBytes(linkText(p.wallet, print)), b58.decode(p.wallet))) throw new Error('The wallet signature does not match.');
  if (!code.verify(pk, replyText(p.wallet, print, p.walletSignature), reply)) throw new Error('The spare key signature does not match.');
  return { print, proof: proofHash(reply) };
}
export const walletSigned = (wallet: string, print: string, sig: Uint8Array) => { try { return ed25519.verify(sig, utf8ToBytes(linkText(wallet, print)), b58.decode(wallet)); } catch { return false; } };
export { bytesToHex, hexToBytes };

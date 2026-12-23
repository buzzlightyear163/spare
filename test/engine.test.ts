// The whole flow without a browser: key, backup, both signatures, and the transaction in a local copy of Solana's runtime.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Keypair, Transaction, VersionedTransaction } from '@solana/web3.js';
import { LiteSVM } from 'litesvm';
import { ed25519 } from '@noble/curves/ed25519.js';
import * as S from '../lib/spare.js';
import * as C from '../src/crypto.js';
const code = await C.SpareCode.load(readFileSync('public/wasm/spare-key.wasm'));
const enc = new TextEncoder();
const kp = Keypair.generate(), wallet = kp.publicKey.toBase58(), secret = kp.secretKey.slice(0, 32);
const seed = crypto.getRandomValues(new Uint8Array(32)), pk = code.publicKey(seed), print = S.fingerprint(pk);

const sealed = await C.sealSeed(seed, 'correct horse battery');
assert.deepEqual(await C.openSeed(sealed, 'correct horse battery'), seed);
await assert.rejects(C.openSeed(sealed, 'wrong horse battery'), /Wrong password/);
await assert.rejects(C.openSeed(sealed.slice(0, -3), 'correct horse battery'), /complete/);
assert(!sealed.includes(S.b58.encode(seed)));

const ws = ed25519.sign(enc.encode(S.linkText(wallet, print)), secret);
assert(C.walletSigned(wallet, print, ws));
const reply = code.sign(seed, S.replyText(wallet, print, S.b58.encode(ws)));
const proof: C.Proof = { format: 'spare-proof', version: 1, wallet, algorithm: 'ML-DSA-44', publicKey: C.bytesToHex(pk), walletSignature: S.b58.encode(ws), spareSignature: C.bytesToHex(reply) };
const ok = C.checkProof(code, proof);
assert.equal(ok.print, print);
const other = Keypair.generate().publicKey.toBase58();
assert.throws(() => C.checkProof(code, { ...proof, wallet: other }), /wallet signature/);
reply[100] ^= 1; assert.throws(() => C.checkProof(code, { ...proof, spareSignature: C.bytesToHex(reply) }), /spare key signature/);

const svm = new LiteSVM(); 
svm.airdrop(wallet as any, 1_000_000_000n as any);
const before = svm.getBalance(wallet as any);
const bytes = S.anchorTransaction(wallet, svm.latestBlockhash(), S.memoText(print, ok.proof));
const tx = Transaction.from(bytes); tx.partialSign(kp);
const res: any = svm.sendTransaction({ messageBytes: tx.serializeMessage(), signatures: { [wallet]: new Uint8Array(tx.signature!) } } as any);
assert(typeof res.logs === 'function', 'refused: ' + String(res.err?.()));
console.log(res.logs().join('\n'));
const cost = Number(before! - svm.getBalance(wallet as any)!);
assert.equal(cost, 5000, 'costs the network fee and nothing else, was ' + cost);

const msg = VersionedTransaction.deserialize(tx.serialize()).message as any;
const raw = (keys = msg.accountKeys.map((k: any) => k.toBase58()), err: unknown = null) => ({ blockTime: 1, meta: { err }, transaction: { signatures: ['sig'], message: { accountKeys: keys, header: msg.header, instructions: msg.instructions } } });
const entry = S.readEntry(raw());
assert.deepEqual(entry, { wallet, print, proof: ok.proof, tx: 'sig', time: 1 });
assert.equal(S.readEntry(raw(undefined, { x: 1 })), null);
const forged = msg.accountKeys.map((k: any) => k.toBase58()); forged[2] = S.walletTag(other);
assert.equal(S.readEntry(raw(forged)), null, 'nobody can register for another wallet');
console.log('engine ok. memo', S.memoText(print, ok.proof).length, 'bytes, tx', bytes.length, 'bytes, cost', cost, 'lamports, registry', S.REGISTRY);

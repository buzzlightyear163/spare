// Tests the exact .wasm file the site serves: NIST/Wycheproof cases from crypto-notes, then an independent library.
import { readFileSync } from 'node:fs';
import { webcrypto as wc, createHash } from 'node:crypto';
const bytes = readFileSync(new URL('../../public/wasm/spare-key.wasm', import.meta.url));
const { instance, module } = await WebAssembly.instantiate(bytes);
if (WebAssembly.Module.imports(module).length) throw Error('the module must import nothing');
const x = instance.exports, base = x.io_ptr();
const L = { seed: 32, rnd: 32, pk: 1312, sk: 2560, sig: 2420, ctx: 255, msg: 8192 }, O = {};
let o = 0; for (const k in L) { O[k] = o; o += L[k]; }
const set = (k, v) => new Uint8Array(x.memory.buffer, base + O[k], L[k]).set(v);
const get = k => new Uint8Array(x.memory.buffer, base + O[k], L[k]).slice();
const hex = b => Buffer.from(b).toString('hex');
const keys = {}, n = { pass: 0, fail: 0, skip: 0 };
const val = s => { // the abbreviations of the case file, see its README in crypto-notes
  if (s === '' || s === '-') return Buffer.alloc(0);
  if (s.startsWith('s:')) { set('seed', val(s.slice(2))); x.keygen(); return Buffer.from(get('sk')); }
  if (s[0] === '@') { if (!keys[s.slice(1)]) throw Error('no ' + s); return keys[s.slice(1)]; }
  if (!/^([0-9a-f]{2})+$/.test(s)) throw Error('field ' + s.slice(0, 20));
  return Buffer.from(s, 'hex');
};
const is = (got, want) => want === '*' || (want[0] === '#' ? createHash('sha3-256').update(got).digest('hex') === want.slice(1) : hex(got) === hex(val(want)));
const counts = {};
for (const line of readFileSync(new URL('./cases.txt', import.meta.url), 'utf8').split('\n')) {
  const f = line.split(' ');
  if (f[0] === 'key') { keys[f[1]] = val(f[2]); continue; }
  if (f[1] !== '44' || !['keygen', 'sign', 'verify'].includes(f[0])) continue;
  const a = f.slice(3); let ok;
  if (f[0] === 'keygen') { set('seed', val(a[0])); ok = x.keygen() === 1 && is(get('pk'), a[1]) && is(get('sk'), a[2]); }
  else {
    const [k, ctx, msg] = a.slice(0, 3).map(val);
    if (k.length !== (f[0] === 'sign' ? 2560 : 1312) || msg.length > L.msg || ctx.length > 255) { n.skip++; continue; }
    set('ctx', ctx); set('msg', msg);
    if (f[0] === 'sign') { set('sk', k); set('rnd', a[3] === '-' || !a[3] ? new Uint8Array(32) : val(a[3])); const r = x.sign(ctx.length, msg.length); ok = a[4] === '!' ? r === 0 : r === 1 && is(get('sig'), a[4]); }
    else { const s = val(a[3]); const want = a[4] === '1'; if (s.length !== 2420) { ok = !want; n[ok ? 'pass' : 'fail']++; continue; } set('pk', k); set('sig', s); ok = (x.verify(ctx.length, msg.length) === 1) === want; }
  }
  counts[f[0]] = (counts[f[0]] || 0) + (ok ? 1 : 0); n[ok ? 'pass' : 'fail']++; if (!ok) console.log('FAIL', line.slice(0, 120), '...', line.slice(-40));
}
console.log('published cases', n, counts);
const { ml_dsa44 } = await import('@noble/post-quantum/ml-dsa.js');
const enc = new TextEncoder(); let agree = 0, t = 0;
for (let i = 0; i < 40; i++) {
  const seed = wc.getRandomValues(new Uint8Array(32)), msg = enc.encode('spare test ' + i), ctx = enc.encode('spare/v1');
  set('seed', seed); set('rnd', wc.getRandomValues(new Uint8Array(32))); set('ctx', ctx); set('msg', msg);
  const t0 = performance.now(); x.keygen(); x.sign(ctx.length, msg.length); t += performance.now() - t0;
  const pk = get('pk'), sig = get('sig'), nk = ml_dsa44.keygen(seed);
  const same = hex(nk.publicKey) === hex(pk) && ml_dsa44.verify(sig, msg, pk, { context: ctx }) && x.verify(ctx.length, msg.length) === 1;
  set('sig', ml_dsa44.sign(msg, nk.secretKey, { context: ctx })); const back = x.verify(ctx.length, msg.length) === 1;
  set('msg', enc.encode('spare tesT ' + i)); const forged = x.verify(ctx.length, msg.length) === 1;
  if (same && back && !forged) agree++;
}
x.wipe(); const clean = [...get('sk'), ...get('seed')].every(b => b === 0);
console.log(`agrees with @noble/post-quantum: ${agree}/40, keygen+sign ${(t / 40).toFixed(1)} ms, wiped: ${clean}, sha256 ${createHash('sha256').update(bytes).digest('hex')}`);
if (n.fail || !n.pass || agree !== 40 || !clean) process.exit(1);

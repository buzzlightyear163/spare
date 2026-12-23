import { $, copy, el, get, save, scan, when } from '../shell';
import { address, onWallet, openWallets, plain, sendTransaction, signText } from '../wallet';
import { anchorTransaction, b58, fingerprint, linkText, memoText, replyText, short, type Entry } from '../../lib/spare.js';
import { backupFile, bytesToHex, checkProof, openSeed, sealSeed, spareCode, walletSigned, type Proof } from '../crypto';
import { mountKey } from '../voxel';
import QR from 'qrcode';

const toy = mountKey($<HTMLCanvasElement>('#key'), { waits: true });
// The seed lives in this one variable, in this tab, until the page is done or closed.
let seed: Uint8Array | null = null;
let publicKey: Uint8Array | null = null, wallet = '', print = '', sealed = '', proof: Proof | null = null, hash = '', tx = '', step = 0, saved = false;
const steps = [...document.querySelectorAll<HTMLElement>('.step')];
const note = (i: number, text = '', bad = false) => { const n = steps[i].querySelector<HTMLElement>('.note')!; n.textContent = text; n.className = `note${bad ? ' bad' : ''}`; };
function go(i: number) {
  step = i;
  steps.forEach((s, k) => { s.dataset.state = k < i ? 'done' : k === i ? 'now' : 'later'; s.querySelector<HTMLElement>('.in')!.inert = k !== i; });
  if (i > 0 && i < steps.length) steps[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
const forget = () => { seed?.fill(0); seed = null; };
function restart() { forget(); publicKey = proof = null; print = sealed = hash = tx = ''; saved = false; $('#stay').hidden = true; $('#finish').hidden = true; $<HTMLFormElement>('#lock').reset(); $('#lock').hidden = false; $('#kept').hidden = true; for (let i = 1; i < 5; i++) note(i); toy.reset(); }
async function busy(b: HTMLButtonElement, i: number, work: () => Promise<void>) {
  if (b.disabled) return; b.disabled = true; note(i);
  try { await work(); } catch (e) { note(i, plain(e), true); } finally { b.disabled = false; }
}

onWallet(() => {
  const now = address() ?? '';
  if (now === wallet) return;
  const had = wallet; if (had) restart();
  wallet = now; note(0);
  if (!wallet) { go(0); return; }
  $('#who').textContent = short(wallet, 8); go(1);
  if (had) note(1, 'You changed wallet, so we started over.');
  const asked = wallet;
  get<{ entries: Entry[] }>(`/api/check?wallet=${wallet}`).then(r => { if (r.entries.length && asked === wallet) note(0, `This wallet already has a spare from ${when(r.entries[0].time)}. You can add a new one. The old one stays on the list.`); }).catch(() => {});
});
$('#b-connect').addEventListener('click', openWallets);

$('#b-key').addEventListener('click', e => busy(e.currentTarget as HTMLButtonElement, 1, async () => {
  const code = await spareCode();
  seed = crypto.getRandomValues(new Uint8Array(32)); publicKey = code.publicKey(seed); print = fingerprint(publicKey);
  $('#print').textContent = print; toy.assemble(0); go(2);
}));

const a = $<HTMLInputElement>('#pw'), b = $<HTMLInputElement>('#pw2');
$('#suggest').addEventListener('click', () => {
  const set = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(64)); let s = '';
  for (const n of r) if (n < 248 && s.replace(/-/g, '').length < 20) s += (s.replace(/-/g, '').length % 5 === 0 && s ? '-' : '') + set[n % 31];
  a.type = b.type = 'text'; a.value = b.value = s; note(2, 'Write this password down somewhere other than the file.');
});
$('#lock').addEventListener('submit', e => {
  e.preventDefault();
  void busy($<HTMLButtonElement>('#b-lock'), 2, async () => {
    if (a.value.length < 12) throw new Error('Use at least 12 characters.');
    if (a.value !== b.value) throw new Error('The two passwords are not the same.');
    note(2, 'Locking and testing the backup…');
    sealed = await sealSeed(seed!, a.value);
    const test = await openSeed(sealed, a.value), same = fingerprint((await spareCode()).publicKey(test)) === print; test.fill(0);
    if (!same) throw new Error('The backup failed its test. Try again.');
    $('#lock').hidden = true; $('#kept').hidden = false; $('#code').textContent = sealed; note(2, 'We opened the backup again with your password, and it works.');
  });
});
const download = () => { save(`spare-backup-${wallet.slice(0, 6)}.json`, JSON.stringify(backupFile(wallet, print, sealed), null, 2)); saved = true; };
$('#b-save').addEventListener('click', download);
$('#b-copy').addEventListener('click', async e => { await copy(sealed, (e.currentTarget as HTMLElement).querySelector('span')!); saved = true; });
$('#b-print').addEventListener('click', async () => {
  $('#paper-wallet').textContent = wallet; $('#paper-print').textContent = print; $('#paper-code').textContent = sealed;
  $<HTMLImageElement>('#paper-qr').src = await QR.toDataURL(sealed, { margin: 0, width: 520, errorCorrectionLevel: 'M' }); await $<HTMLImageElement>('#paper-qr').decode();
  window.print(); saved = true;
});
$('#b-kept').addEventListener('click', () => {
  if (!saved) return note(2, 'Download, print or copy the backup first.', true);
  if (!$<HTMLInputElement>('#sure').checked) return note(2, 'Tick the box when the backup and the password are both safe.', true);
  a.value = b.value = ''; a.type = b.type = 'password'; note(2); toy.assemble(3); go(3);
});

$('#b-seal').addEventListener('click', e => busy(e.currentTarget as HTMLButtonElement, 3, async () => {
  note(3, 'Look in your wallet.');
  const signature = await signText(linkText(wallet, print));
  if (!walletSigned(wallet, print, signature)) throw new Error('This wallet signs messages in a way we cannot check. A hardware wallet can cause that. Try another wallet.');
  const code = await spareCode(), ws = b58.encode(signature), answer = code.sign(seed!, replyText(wallet, print, ws));
  proof = { format: 'spare-proof', version: 1, wallet, algorithm: 'ML-DSA-44', publicKey: bytesToHex(publicKey!), walletSignature: ws, spareSignature: bytesToHex(answer) };
  hash = checkProof(code, proof).proof; forget(); toy.assemble(1); note(3); go(4);
}));

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
async function settle(): Promise<boolean> {
  for (let i = 0; i < 40; i++) {
    const s = await get<{ state: string; entry?: Entry }>(`/api/status?tx=${tx}`).catch(() => ({ state: 'waiting' }) as { state: string; entry?: Entry });
    if (s.state === 'failed') { tx = ''; throw new Error('Solana refused the transaction. Nothing was registered. Try again.'); }
    if (s.state === 'done') return true;
    await sleep(2000);
  }
  return false;
}
$('#b-anchor').addEventListener('click', e => busy(e.currentTarget as HTMLButtonElement, 4, async () => {
  if (!tx) {
    note(4, 'Look in your wallet.');
    const { blockhash } = await get<{ blockhash: string }>('/api/blockhash');
    tx = await sendTransaction(anchorTransaction(wallet, blockhash, memoText(print, hash)));
  }
  note(4, 'Sent. Waiting for Solana…');
  if (!await settle()) {
    const gone = tx; tx = '';
    steps[4].querySelector('.note')!.replaceChildren('Solana has not confirmed it yet. ', el('a', { href: scan(gone), target: '_blank', rel: 'noopener' }, 'Look on Solscan'), ' before you send again.'); return;
  }
  proof!.transaction = tx; toy.assemble(2); setTimeout(() => toy.assemble(4), 500); note(4); go(5);
  $('#stay').hidden = true; $('#finish').hidden = false; $<HTMLAnchorElement>('#f-tx').href = scan(tx); $<HTMLAnchorElement>('#f-check').href = `/check?wallet=${wallet}`;
  $<HTMLAnchorElement>('#f-post').href = `https://x.com/intent/post?${new URLSearchParams({ text: 'I just gave my Solana wallet a spare key.\n\nMade in the browser with ML-DSA, linked on-chain.', url: location.origin })}`;
  $('#finish h2').focus();
}));
$('#f-proof').addEventListener('click', () => save(`spare-proof-${wallet.slice(0, 6)}.json`, JSON.stringify(proof, null, 2)));
$('#f-backup').addEventListener('click', download);
addEventListener('beforeunload', e => { if (print && step < 5) e.preventDefault(); });
addEventListener('pagehide', e => { if (!e.persisted) forget(); });
if (!address()) go(0);

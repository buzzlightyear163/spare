import { $, el, get, scan, when } from '../shell';
import { isAddress, short, fingerprint, type Entry } from '../../lib/spare.js';
import { checkProof, openSeed, spareCode, type Backup, type Proof } from '../crypto';
const form = $<HTMLFormElement>('#ask'), box = $<HTMLInputElement>('#wallet'), out = $('#answer');
const card = (state: string, title: string, text: string, ...more: Node[]) => out.replaceChildren(el('div', { className: `card ${state}` }, el('h2', {}, title), el('p', {}, text), ...more));
let asked = 0;
async function check(wallet: string) {
  const me = ++asked;
  if (!isAddress(wallet)) return card('no', 'That is not a Solana address', 'Paste the whole address. It is 32 to 44 letters and numbers.');
  history.replaceState(null, '', `/check?wallet=${wallet}`); card('', 'Looking…', 'Reading Solana.');
  try {
    const { entries } = await get<{ entries: Entry[] }>(`/api/check?wallet=${wallet}`);
    if (me !== asked) return;
    if (!entries.length) return card('no', 'No spare yet', `${short(wallet, 6)} has not registered a spare key.`, el('a', { href: '/make', className: 'more' }, 'Make one for your wallet'));
    const e = entries[0], first = entries[entries.length - 1];
    card('yes', 'This wallet has a spare', `${short(wallet, 6)} registered a spare key.`, el('dl', {},
      el('dt', {}, 'Registered'), el('dd', {}, when(e.time)), el('dt', {}, 'Key type'), el('dd', {}, 'ML-DSA-44'), el('dt', {}, 'Fingerprint'), el('dd', {}, e.print),
      ...(entries.length > 1 ? [el('dt', {}, 'Earlier spares'), el('dd', {}, `${entries.length - 1}, the first on ${when(first.time)}`)] : [])), el('a', { href: scan(e.tx), target: '_blank', rel: 'noopener', className: 'more' }, 'See it on Solscan'));
  } catch (x) { if (me === asked) card('no', 'Could not check', (x as Error).message); }
}
form.addEventListener('submit', e => { e.preventDefault(); void check(box.value.trim()); });
const q = new URLSearchParams(location.search).get('wallet'); if (q) { box.value = q; void check(q); }

const file = $<HTMLInputElement>('#file'), pass = $<HTMLFormElement>('#open'), told = $('#told');
let backup: Pick<Backup, 'code'> & { fingerprint?: string } | null = null;
const tell = (good: boolean, text: string) => { told.className = good ? 'good' : 'bad'; told.textContent = text; };
file.addEventListener('change', async () => {
  const f = file.files?.[0]; pass.hidden = true; backup = null; if (!f) return;
  try {
    if (f.size > 100_000) throw new Error('That is not a Spare file.');
    let j; try { j = JSON.parse(await f.text()); } catch { throw new Error('That is not a Spare file.'); }
    if (j?.format === 'spare-backup') { backup = j; pass.hidden = false; told.className = ''; told.textContent = 'This is a backup. Type its password to test that it opens.'; pass.querySelector('input')!.focus(); return; }
    if (j?.format !== 'spare-proof') throw new Error('That is not a Spare file.');
    const p = j as Proof; let ok; try { ok = checkProof(await spareCode(), p); } catch (e) { throw new Error((e as Error).message || 'The proof is damaged.'); }
    tell(true, 'Both signatures are right. Looking for it on Solana…');
    const { entries } = await get<{ entries: Entry[] }>(`/api/check?wallet=${p.wallet}`), e = entries.find(x => x.print === ok.print && x.proof === ok.proof);
    tell(!!e, e ? `The proof is good. ${short(p.wallet, 6)} and this spare key signed for each other, and it has been on Solana since ${when(e.time)}.` : 'Both signatures are right, but this link is not on Solana.');
  } catch (e) { tell(false, (e as Error).message); }
});
$<HTMLInputElement>('#pasted').addEventListener('input', e => {
  const code = (e.currentTarget as HTMLInputElement).value.trim(); file.value = ''; backup = code ? { code } : null; pass.hidden = !code; told.className = ''; told.textContent = code ? 'Type the password to test that the code opens.' : '';
});
pass.addEventListener('submit', async e => {
  e.preventDefault(); const field = pass.querySelector('input')!; if (!backup) return;
  told.className = ''; told.textContent = 'Opening…';
  try {
    const seed = await openSeed(String(backup.code), field.value), print = fingerprint((await spareCode()).publicKey(seed)); seed.fill(0);
    if (backup.fingerprint && print !== backup.fingerprint) throw new Error('The backup opens, but its label names another key.');
    tell(true, `Your backup works. It holds the spare key ${short(print, 6)}.`);
  } catch (x) { tell(false, (x as Error).message); } finally { field.value = ''; }
});

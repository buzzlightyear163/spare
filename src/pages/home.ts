import { $, copy, get, el, ago } from '../shell';
import { CA } from '../config';
import { mountCards, mountKey, paperModel, splitModel, vaultModel } from '../voxel';
import { short, type Entry } from '../../lib/spare.js';
if (CA) { $('#ca').hidden = false; $('#ca i').textContent = `${CA.slice(0, 6)}…${CA.slice(-8)}`; $('#ca').addEventListener('click', () => copy(CA, $('#ca em'))); }
const key = mountKey($<HTMLCanvasElement>('#key'));
document.querySelectorAll<HTMLElement>('.parts a').forEach((b, i) => {
  for (const n of ['pointerenter', 'focus']) b.addEventListener(n, () => key.lift(i, true));
  for (const n of ['pointerleave', 'blur']) b.addEventListener(n, () => key.lift(i, false));
});
mountCards([[$('#paper'), paperModel()], [$('#split'), splitModel()], [$('#vault'), vaultModel()]].map(([canvas, model]) => ({ canvas, model }) as Parameters<typeof mountCards>[0][number]));
get<{ total: number; entries: Entry[] }>('/api/registry').then(r => {
  $('#count').textContent = r.total ? `${r.total.toLocaleString('en-US')} ${r.total === 1 ? 'wallet has' : 'wallets have'} a spare.` : 'The first spare is still up for grabs.';
  $('#latest').replaceChildren(...r.entries.slice(0, 5).map(e => el('li', {}, el('a', { href: `/check?wallet=${e.wallet}` }, short(e.wallet, 6)), el('span', {}, ago(e.time)))));
}).catch(() => { $('#count').textContent = 'An open list of every wallet with a spare.'; });

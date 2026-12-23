import { $, ago, el, get, scan, when } from '../shell';
import { short, type Entry } from '../../lib/spare.js';
let shown = -1;
function count(to: number) {
  const n = $('#total'), from = Math.max(0, shown), t0 = performance.now(); shown = to;
  const quick = matchMedia('(prefers-reduced-motion: reduce)').matches || from === to;
  const step = (t: number) => { const k = quick ? 1 : Math.min(1, (t - t0) / 900); n.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString('en-US'); if (k < 1 && shown === to) requestAnimationFrame(step); };
  step(t0); $('#noun').textContent = to === 1 ? 'wallet has a spare' : 'wallets have a spare';
}
async function load() {
  try {
    const r = await get<{ total: number; unread: number; entries: Entry[] }>('/api/registry');
    count(r.total);
    $('#note').textContent = r.unread ? `${r.unread} more are still being read from Solana.` : r.total ? '' : 'Nobody is on the list yet. Yours can be the first.';
    $('#table').hidden = !r.entries.length;
    $('#rows').replaceChildren(...r.entries.map(e => el('tr', {},
      el('td', {}, el('a', { href: `/check?wallet=${e.wallet}` }, short(e.wallet, 6))), el('td', {}, short(e.print, 6)),
      el('td', { title: when(e.time) }, ago(e.time)), el('td', {}, el('a', { href: scan(e.tx), target: '_blank', rel: 'noopener', ariaLabel: 'Open the transaction on Solscan' }, 'View tx')))));
  } catch (e) { if (shown < 0) $('#total').textContent = '–'; $('#note').textContent = (e as Error).message; }
}
void load(); setInterval(() => { if (!document.hidden) void load(); }, 20_000);

import { $, copy, el, get } from '../shell';
import { isAddress, short, type Entry } from '../../lib/spare.js';
import { address, onWallet } from '../wallet';
const form = $<HTMLFormElement>('#ask'), box = $<HTMLInputElement>('#mint'), out = $('#answer');
const say = (t: string, ...more: Node[]) => out.replaceChildren(el('div', { className: 'card' }, el('p', {}, t), ...more));
function show(wallet: string, lead: string, ready: boolean) {
  const link = `${location.origin}/check?wallet=${wallet}`, img = `${location.origin}/api/badge?wallet=${wallet}`;
  const pair = (light: string) => `<a href="${link}"><img src="${img}${light}" alt="Spare status of the dev wallet" width="232" height="56"></a>`;
  const make = (name: string, light: string) => { const b = el('button', { type: 'button', className: 'px small' }, el('span', {}, `Copy ${name} badge`)); b.onclick = () => copy(pair(light), b.querySelector('span')!); return el('div', { className: 'badge' }, el('img', { src: `/api/badge?wallet=${wallet}${light}`, alt: 'Badge preview', width: 232, height: 56 }), b); };
  out.replaceChildren(el('div', { className: `card ${ready ? 'yes' : 'no'}` }, el('h2', {}, ready ? 'Spare-ready' : 'No spare yet'), el('p', {}, lead),
    ...(ready ? [] : [el('a', { href: '/make', className: 'more' }, 'Make a spare with the dev wallet')]), el('div', { className: 'badges' }, make('dark', ''), make('light', '&theme=light')),
    el('p', { className: 'small' }, 'Paste the code into your site. The badge reads Solana each time it loads, so it changes by itself.')));
}
form.addEventListener('submit', async e => {
  e.preventDefault(); const mint = box.value.trim(); if (!isAddress(mint)) return say('Paste the whole coin address.');
  say('Looking up the coin on pump.fun…');
  try { const r = await get<{ creator: string; entries: Entry[] }>(`/api/coin?mint=${mint}`); show(r.creator, `The creator wallet of this coin on pump.fun is ${short(r.creator, 6)}. ${r.entries.length ? 'It has a spare key.' : 'It has not registered a spare key.'}`, r.entries.length > 0); } catch (x) { say((x as Error).message); }
});
$('#mine').addEventListener('click', async () => {
  const w = address(); if (!w) return $('#connect').click();
  say('Reading Solana…'); try { const r = await get<{ entries: Entry[] }>(`/api/check?wallet=${w}`); show(w, `Your wallet ${short(w, 6)} ${r.entries.length ? 'has' : 'does not have'} a spare key.`, r.entries.length > 0); } catch (x) { say((x as Error).message); }
});
onWallet(() => { $('#mine span').textContent = address() ? 'Use my wallet' : 'Connect dev wallet'; });

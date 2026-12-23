import './style.css';
import { CA, X_URL } from './config';
import { address, onWallet, openWallets } from './wallet';
import { short } from '../lib/spare.js';
export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
/** Makes an element. Text always goes in as text, never as markup. */
export function el(tag: string, props: Record<string, unknown> = {}, ...kids: (Node | string)[]) { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n as HTMLElement; }
export async function get<T>(url: string): Promise<T> {
  let r: Response; try { r = await fetch(url); } catch { throw new Error('No connection. Check your internet and try again.'); }
  const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error ?? 'Solana did not answer. Try again in a moment.'); return j as T;
}
export async function copy(text: string, label: HTMLElement) { const was = label.dataset.was ??= label.textContent!; try { await navigator.clipboard.writeText(text); label.textContent = 'Copied'; } catch { label.textContent = 'Copy failed'; } setTimeout(() => (label.textContent = was), 1400); }
export const when = (t: number | null) => t ? new Date(t * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Just now';
export function ago(t: number | null) { if (!t) return 'just now'; const s = Date.now() / 1000 - t; for (const [n, u] of [[86400, 'day'], [3600, 'hour'], [60, 'minute']] as const) if (s >= n) { const k = Math.floor(s / n); return `${k} ${u}${k > 1 ? 's' : ''} ago`; } return 'just now'; }
export const scan = (tx: string) => `https://solscan.io/tx/${tx}`;
export function save(name: string, text: string) { const a = el('a', { download: name, href: URL.createObjectURL(new Blob([text], { type: 'application/json' })) }) as HTMLAnchorElement; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000); }

const c = $('#connect'), t = c.querySelector('span')!;
onWallet(() => { t.textContent = address() ? short(address()!) : 'Connect'; }); c.addEventListener('click', openWallets);
for (const a of document.querySelectorAll('nav a')) if (a.getAttribute('href') === location.pathname.replace(/\.html$/, '')) a.setAttribute('aria-current', 'page');
if (X_URL) $('#x-link').append(el('a', { href: X_URL, target: '_blank', rel: 'noopener' }, 'X'));
if (CA) $('#foot-ca').textContent = `CA ${CA}`;

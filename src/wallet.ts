/** Connects to any wallet that follows the Wallet Standard (Phantom, Solflare, Backpack and others). */
import { getWallets } from '@wallet-standard/app';
import type { Wallet, WalletAccount } from '@wallet-standard/base';
import { b58, short } from '../lib/spare.js';

const LAST = 'spare-wallet';
let wallet: Wallet | null = null, account: WalletAccount | null = null;
const heard = new Set<() => void>();
const say = () => heard.forEach(f => f());
export const onWallet = (f: () => void) => { heard.add(f); f(); };
export const address = () => account?.address ?? null;
const store = (v: string | null) => { try { v ? localStorage.setItem(LAST, v) : localStorage.removeItem(LAST); } catch { /* private mode */ } };
const usable = (w: Wallet) => w.chains.some(c => c.startsWith('solana:')) && 'standard:connect' in w.features && 'solana:signMessage' in w.features && 'solana:signAndSendTransaction' in w.features;
const feature = <T,>(name: string) => (wallet!.features as Record<string, unknown>)[name] as T;

async function join(w: Wallet, silent: boolean) {
  const connect = (w.features as any)['standard:connect'].connect as (o?: { silent?: boolean }) => Promise<{ accounts: readonly WalletAccount[] }>;
  const { accounts } = await connect(silent ? { silent: true } : undefined);
  const a = accounts.find(x => x.chains.some(c => c.startsWith('solana:')));
  if (!a) { if (silent) return; throw new Error('That wallet did not share a Solana account.'); }
  wallet = w; account = a; store(w.name); say();
  (w.features as any)['standard:events']?.on('change', (c: { accounts?: readonly WalletAccount[] }) => {
    if (wallet !== w || !c.accounts) return;
    account = c.accounts.find(x => x.chains.some(q => q.startsWith('solana:'))) ?? null; if (!account) wallet = null; say();
  });
}
export async function disconnect() { const w = wallet as any; wallet = null; account = null; store(null); say(); await w?.features['standard:disconnect']?.disconnect().catch(() => {}); }

export async function signText(text: string): Promise<Uint8Array> {
  if (!wallet || !account) throw new Error('Connect a wallet first.');
  const [r] = await feature<{ signMessage(i: { account: WalletAccount; message: Uint8Array }): Promise<{ signature: Uint8Array }[]> }>('solana:signMessage').signMessage({ account, message: new TextEncoder().encode(text) });
  return r.signature;
}
export async function sendTransaction(transaction: Uint8Array): Promise<string> {
  if (!wallet || !account) throw new Error('Connect a wallet first.');
  const [r] = await feature<{ signAndSendTransaction(i: { account: WalletAccount; transaction: Uint8Array; chain: string }): Promise<{ signature: Uint8Array }[]> }>('solana:signAndSendTransaction').signAndSendTransaction({ account, transaction, chain: 'solana:mainnet' });
  return b58.encode(r.signature);
}
/** Turns a wallet's error into one plain sentence. */
export const plain = (e: unknown) => {
  const m = (e as Error)?.message || String(e);
  return /reject|denied|declin|cancel/i.test(m) ? 'You closed the request in your wallet. Nothing was signed.' : m;
};

let box: HTMLDialogElement | null = null;
export function openWallets() {
  box ??= document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'wallets' }));
  const draw = (note = '') => {
    const list = getWallets().get().filter(usable), b = box!;
    b.replaceChildren();
    const h = document.createElement('h2'); h.textContent = account ? 'Your wallet' : 'Connect a wallet'; b.append(h);
    if (account) {
      const p = document.createElement('p'); p.textContent = short(account.address, 8); b.append(p);
      const see = Object.assign(document.createElement('a'), { className: 'row', href: `/check?wallet=${account.address}`, textContent: 'See its spare' });
      const out = Object.assign(document.createElement('button'), { className: 'row', type: 'button', textContent: 'Disconnect' }); out.onclick = () => { void disconnect(); b.close(); }; b.append(see, out);
    } else if (list.length) for (const w of list) {
      const x = Object.assign(document.createElement('button'), { className: 'row', type: 'button' }), i = Object.assign(document.createElement('img'), { alt: '', width: 28, height: 28 });
      if (w.icon.startsWith('data:image/')) i.src = w.icon;
      x.append(i, w.name);
      x.onclick = async () => { x.disabled = true; try { await join(w, false); b.close(); } catch (e) { draw(plain(e)); } };
      b.append(x);
    } else {
      const p = document.createElement('p'); p.textContent = 'No Solana wallet found in this browser. On a phone, open Spare inside your wallet app.'; b.append(p);
      const here = encodeURIComponent(location.href), from = encodeURIComponent(location.origin);
      for (const [name, url] of [['Open in Phantom', `https://phantom.app/ul/browse/${here}?ref=${from}`], ['Open in Solflare', `https://solflare.com/ul/v1/browse/${here}?ref=${from}`]]) b.append(Object.assign(document.createElement('a'), { className: 'row', href: url, textContent: name }));
    }
    if (note) { const p = Object.assign(document.createElement('p'), { className: 'bad', textContent: note }); p.setAttribute('role', 'alert'); b.append(p); }
    const x = Object.assign(document.createElement('button'), { className: 'close', type: 'button', textContent: 'Close' }); x.onclick = () => b.close(); b.append(x);
  };
  draw(); box.onclick = e => { if (e.target === box) box!.close(); };
  if (!box.open) box.showModal();
}

const api = getWallets(); let name: string | null = null; try { name = localStorage.getItem(LAST); } catch { /* private mode */ }
const back = () => { const w = !account && name && api.get().find(x => x.name === name && usable(x)); if (w) { name = null; join(w, true).catch(() => {}); } };
back(); api.on('register', back);

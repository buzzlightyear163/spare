import json,sys,time
from playwright.sync_api import sync_playwright
WALLET='''
(()=>{const A='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';const enc=b=>{let n=0n,s='';for(const x of b)n=n*256n+BigInt(x);while(n){s=A[Number(n%58n)]+s;n/=58n}for(const x of b){if(x)break;s='1'+s}return s};
let key,acc,refuse=1;const accs=[];const w={version:'1.0.0',name:'Testwallet',icon:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',chains:['solana:mainnet'],get accounts(){return accs},features:{
'standard:connect':{version:'1.0.0',connect:async(o)=>{if(!key){if(o?.silent)return{accounts:[]};key=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);const pk=new Uint8Array(await crypto.subtle.exportKey('raw',key.publicKey));acc={address:enc(pk),publicKey:pk,chains:['solana:mainnet'],features:['solana:signMessage','solana:signAndSendTransaction']};accs.push(acc)}return{accounts:accs}}},
'standard:events':{version:'1.0.0',on:()=>()=>{}},
'solana:signMessage':{version:'1.0.0',signMessage:async(i)=>{if(refuse-->0)throw new Error('User rejected the request.');window.__msg=new TextDecoder().decode(i.message);return[{signedMessage:i.message,signature:new Uint8Array(await crypto.subtle.sign('Ed25519',key.privateKey,i.message))}]}},
'solana:signAndSendTransaction':{version:'1.0.0',supportedTransactionVersions:['legacy',0],signAndSendTransaction:async(i)=>{const t=new Uint8Array(i.transaction);const sig=new Uint8Array(await crypto.subtle.sign('Ed25519',key.privateKey,t.slice(65)));t.set(sig,1);const r=await fetch('/__send',{method:'POST',body:t});if(!r.ok)throw new Error(await r.text());return[{signature:sig}]}}}};
const reg=api=>api.register(w);window.addEventListener('wallet-standard:app-ready',e=>reg(e.detail));window.dispatchEvent(new CustomEvent('wallet-standard:register-wallet',{detail:reg}))})()'''
B='http://localhost:5300'
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    bad=[]
    def home(pg,f):
        pg.goto(B+'/'); pg.wait_for_timeout(2500)
        for q in ['#paper','#vault','#split']: pg.evaluate(f"document.querySelector('{q}').scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(2500)
        pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(1200); pg.screenshot(path=f,full_page=True)
    for n,w,h in (('home',1440,900),('home-m',390,844)):
        g=b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce').new_page(); g.on('pageerror',lambda e:bad.append(str(e))); g.on('console',lambda m:bad.append(m.text) if m.type=='error' else None); g.request.get(B+'/__seed'); home(g,f'/tmp/{n}.png'); print(n,flush=True)
    for n in ['','make','registry','check','badge','docs']:
        g.goto(f'{B}/{n}'); g.wait_for_timeout(900); print(n or 'home',g.evaluate('document.documentElement.scrollWidth'),end=' ',flush=True)
        if n in('make','registry'): g.screenshot(path=f'/tmp/{n}-m.png',full_page=True)
    print('\nERRORS',bad); b.close()

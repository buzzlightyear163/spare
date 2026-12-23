import json,sys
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
    c=b.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce',accept_downloads=True); g=c.new_page(); g.add_init_script(WALLET); bad=[]; urls=[]
    g.on('pageerror',lambda e:bad.append(str(e))); g.on('console',lambda m:bad.append(m.text) if m.type=='error' else None); g.on('request',lambda r:urls.append((r.url,r.post_data_buffer)))
    g.goto(B+'/make'); g.wait_for_timeout(1500); g.screenshot(path='/tmp/m0.png')
    g.click('#b-connect'); g.screenshot(path='/tmp/mw.png'); g.click('text=Testwallet'); g.click('#b-key'); g.wait_for_selector('.step:nth-child(3)[data-state=now]')
    g.fill('#pw','short'); g.fill('#pw2','short'); g.evaluate("document.querySelector('#lock').noValidate=true"); g.click('#b-lock'); assert '12 char' in g.inner_text('.step:nth-child(3) .note')
    g.click('#suggest'); pw=g.input_value('#pw'); print('suggested',pw); assert len(pw)==23
    g.click('#b-lock'); g.wait_for_selector('#kept:not([hidden])',timeout=30000)
    g.click('#b-kept'); assert 'first' in g.inner_text('.step:nth-child(3) .note')
    with g.expect_download() as d: g.click('#b-save')
    d.value.save_as('/tmp/backup.json'); g.wait_for_timeout(500); g.screenshot(path='/tmp/m1.png')
    g.evaluate("window.print=()=>{window.__p=1}"); g.click('#b-print'); g.wait_for_function('window.__p'); g.emulate_media(media='print'); g.screenshot(path='/tmp/print.png'); g.emulate_media(media='screen')
    g.check('#sure'); g.click('#b-kept'); g.click('#b-seal'); g.wait_for_selector('.step:nth-child(4) .note.bad'); print('refusal:',g.inner_text('.step:nth-child(4) .note'))
    g.click('#b-seal'); g.wait_for_selector('.step:nth-child(5)[data-state=now]'); print(g.evaluate('window.__msg'))
    g.click('#b-anchor'); g.wait_for_selector('#finish:not([hidden])',timeout=20000)
    with g.expect_download() as d: g.click('#f-proof')
    d.value.save_as('/tmp/proof.json'); g.wait_for_timeout(1500); g.screenshot(path='/tmp/m2.png',full_page=True)
    w=json.load(open('/tmp/proof.json'))['wallet']; g.request.get(B+'/__seed')
    ext=[u for u,_ in urls if not u.startswith((B,'data:','blob:'))]; posts=[u for u,x in urls if x]; print('outside requests',ext,'| posts',posts)
    g.goto(B+'/check?wallet='+w); g.wait_for_selector('.card.yes'); g.set_input_files('#file','/tmp/proof.json'); g.wait_for_selector('#told.good'); print(g.inner_text('#told'))
    g.set_input_files('#file','/tmp/backup.json'); g.wait_for_selector('#open:not([hidden])'); g.fill('#open input','wrongwrong12'); g.click('#open button'); g.wait_for_selector('#told.bad'); print(g.inner_text('#told')); g.fill('#open input',pw); g.click('#open button'); g.wait_for_selector('#told.good'); print(g.inner_text('#told')); g.screenshot(path='/tmp/check.png',full_page=True)
    g.goto(B+'/check'); g.fill('#wallet',B[:4]+'nope'); g.click('#ask button'); g.wait_for_selector('.card.no')
    g.goto(B+'/registry'); g.wait_for_selector('#rows tr'); g.wait_for_timeout(400); g.screenshot(path='/tmp/registry.png',full_page=True)
    g.goto(B+'/badge'); g.fill('#mint',w); g.click('#ask button'); g.wait_for_selector('.badge img'); g.wait_for_timeout(500); g.screenshot(path='/tmp/badge.png',full_page=True)
    g.goto(B+'/docs'); g.screenshot(path='/tmp/docs.png',full_page=True)
    print('ERRORS',bad); b.close()

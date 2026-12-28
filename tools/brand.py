
import base64,io
from PIL import Image
from playwright.sync_api import sync_playwright
F="<!DOCTYPE html><meta charset=utf-8><link rel=stylesheet href=/node_modules/@fontsource-variable/host-grotesk/wght.css><link rel=stylesheet href=/node_modules/@fontsource-variable/host-grotesk/wght-italic.css><style>*{margin:0}body{background:#fff;color:#0b0b0d;font-family:'Host Grotesk Variable';position:relative;overflow:hidden}div,img{position:absolute}.h{font-weight:640;letter-spacing:-.045em;line-height:1}</style>"
png=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); g=b.new_page(); g.goto('http://localhost:5199/tools/render.html'); g.wait_for_function('window.ready')
    k=png(g.evaluate('whole(2000,2000,null,{tilt:-.62,yaw:-.42,height:60})')); k=k.crop(k.getbbox())
    for n,c in (('a-white','#ffffff'),('b-blue','#1650ff'),('c-black','#0c0c10')):
        s=Image.new('RGBA',(1000,1000),c); q=k.copy(); q.thumbnail((810,810),Image.LANCZOS)
        if n!='a-white':
            px=q.load(); T=(255,255,255)
            for y in range(q.height):
                for x in range(q.width):
                    r0,g0,b0,a=px[x,y]
                    hit=(b0>r0+45 and b0>g0+25) if n=='b-blue' else max(r0,g0,b0)<95 and max(r0,g0,b0)-min(r0,g0,b0)<14
                    if a and hit: l=min(255,int(150+(r0*.3+g0*.6+b0*.1)*1.15)) if n=='b-blue' else min(255,int(205+max(r0,g0,b0)*.9)); px[x,y]=(l,l,min(255,l+4),a)
        s.alpha_composite(q,((1000-q.width)//2,(1000-q.height)//2)); s.convert('RGB').save(f'brand/x/pfp-{n}.png')
    v=g.evaluate('vault(1100,1000)'); d=g.evaluate('dust(3000,1000)'); key=g.evaluate('whole(1200,1500,null,{shadow:true,height:58})')
    def shot(html,w,h,f,scale=2):
        q=b.new_page(viewport={'width':w,'height':h},device_scale_factor=scale); q.goto('http://localhost:5199/tools/og.html'); q.set_content(F+html); q.wait_for_timeout(1200); q.screenshot(path=f); q.close()
    shot(f"<body style='width:1500px;height:600px'><img src='{d}' style='left:0;top:20px;width:1500px;-webkit-mask-image:linear-gradient(90deg,transparent 60%,#000 78%)'><div class=h style='left:440px;top:190px;font-size:96px'>Give your wallet<br>a <i>spare</i> key.</div><div style='left:444px;top:412px;font-size:24px;color:#5f5f66;font-weight:500'>Made in your browser. Signed by your wallet. Dated on Solana.</div><img src='{v}' style='right:0;top:135px;width:380px'></body>",1500,600,'brand/x/banner.png')
    rows=''.join(f"<div style='left:{70+i*292}px;top:690px;width:270px;font-size:24px;line-height:1.3;color:#5f5f66;border-top:2px solid #0b0b0d;padding-top:16px'><b style='color:#0b0b0d;font-size:28px;font-weight:600'>{t}</b><br>{s}</div>" for i,(t,s) in enumerate([('Make it','ML-DSA key, in your browser'),('Seal it','Both keys sign'),('Anchor it','A dated memo on Solana')]))
    shot(f"<body style='width:1600px;height:900px'><img src='{key}' style='right:-10px;top:-20px;height:920px'><div class=h style='left:66px;top:150px;font-size:138px'>Give your<br>wallet a<br><i>spare</i> key.</div><div style='left:72px;top:596px;font-size:36px;font-weight:600'>A spare key Q-day can’t break.</div>{rows}</body>",1600,900,'brand/x/launch.png',1)
    b.close()

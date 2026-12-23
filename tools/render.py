import base64,io
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
import os
os.makedirs('public/parts',exist_ok=True)
png=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); g=b.new_page(); g.on('pageerror',lambda e:print(e))
    g.goto('http://localhost:5199/tools/render.html'); g.wait_for_function('window.ready')
    for i in range(5):
        im=png(g.evaluate(f'part({i})')).convert('RGBA'); im=im.crop(im.getbbox()); im.thumbnail((352,248)); c=Image.new('RGBA',(352,248)); c.alpha_composite(im,(0,(248-im.height)//2)); c.save(f'public/parts/{i}.webp',quality=92); print(i,im.size)
    png(g.evaluate('whole(1024,1024,"#ffffff",{height:56})')).convert('RGB').resize((512,512)).save('public/icon.png')
    b.close()

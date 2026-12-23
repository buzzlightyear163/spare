from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); g=b.new_page(viewport={'width':1200,'height':630})
    g.goto('http://localhost:5199/tools/render.html'); g.wait_for_function('window.ready'); u=g.evaluate('whole(1000,1260,null,{shadow:true,height:58})')
    g.goto('http://localhost:5199/tools/og.html'); g.evaluate("u=>{document.querySelector('#k').src=u}",u); g.wait_for_timeout(1200); g.screenshot(path='public/og.png'); b.close()

from pathlib import Path
from playwright.sync_api import sync_playwright
import re,sys
root=Path(__file__).resolve().parents[1]
# Test actual delivered source in a virtual HTTPS origin, without a local server.
# Browser policy may block navigation; report that separately.
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(1440,900),(390,844),(844,390)]:
        c=b.new_context(viewport={'width':w,'height':h},has_touch=w<1000,is_mobile=w<1000,accept_downloads=True,service_workers='block')
        page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        def serve(route):
            from urllib.parse import urlparse,unquote
            path=unquote(urlparse(route.request.url).path).lstrip('/') or 'index.html'
            f=root/path
            if f.is_file() and root in f.resolve().parents:
                mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}.get(f.suffix,'application/octet-stream')
                route.fulfill(status=200,body=f.read_bytes(),content_type=mime)
            else:route.fulfill(status=404,body='Not found')
        page.route('https://emotion.test/**',serve)
        try:
            page.goto('https://emotion.test/lcd.html',wait_until='domcontentloaded',timeout=10000)
            mode='HTTPS interceptado'
        except Exception:
            mode='HTML em memória; armazenamento simulado'
            page.close();page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
            html=(root/'lcd.html').read_text()
            html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
            html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html)
            html=html.replace('<body>','<body><script>Object.defineProperty(window,"localStorage",{value:{getItem:k=>window.__testStorage?.[k]??null,setItem:(k,v)=>(window.__testStorage??={})[k]=v}})</script>',1)
            page.set_content(html)
        page.wait_for_selector('#tutorial[open]');page.locator('#nextLesson').click();assert 'Passo 2' in page.locator('#lessonCount').inner_text();page.locator('#prevLesson').click();assert 'Passo 1' in page.locator('#lessonCount').inner_text();page.locator('#skipLesson').click()
        assert page.locator('#personas option').count()==120
        page.locator('#personas').select_option('PER-12-10');page.locator('[data-event="novidade"]').click();assert 'PER-12-10' in page.locator('#identifier').inner_text()
        page.locator('#shape').select_option('triangular');assert 'triangular' in page.locator('#identifier').inner_text()
        page.locator('#shape').select_option('personalizada');page.locator('#points').fill('[[50,0],[100,50],[50,100],[0,50]]');page.locator('#applyPoints').click();assert 'aplicado' in page.locator('#message').inner_text()
        page.locator('#resolution').select_option('128x64');assert '128 × 64' in page.locator('#identifier').inner_text()
        page.locator('#family').select_option('carinho');page.locator('#variant').select_option('3');page.locator('#loadRecipe').click();page.locator('#identify').click();assert 'LCD-CARINHO-04' in page.locator('#matches').inner_text()
        page.locator('#recipeName').fill('Teste LCD');page.locator('#saveRecipe').click();page.locator('#rate').click();assert '1 avaliações' in page.locator('#stats').inner_text()
        with page.expect_download() as d:page.locator('#exportSvg').click()
        assert d.value.suggested_filename.endswith('.svg')
        if mode.startswith('HTTPS'):
            page.reload();assert page.locator('#saved option').count()==1;assert not page.locator('#tutorial').is_visible()
        else:
            assert page.evaluate("JSON.parse(localStorage.getItem('emotion-lcd-v2')).saved.length") == 1
        page.locator('#shape').select_option('redonda');page.locator('#resolution').select_option('240x240');page.locator('#rest').click()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'),(w,h)
        page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(root/'docs'/f'LCD_{w}x{h}.png'),full_page=False)
        assert not errors,errors
        print(f'PASS {w}x{h} ({mode}): 120 perfis, aula anterior/próxima/pular, situações, formatos, resolução, identificação, salvar, avaliação, exportação, persistência, sem overflow/erros JS',flush=True)
        c.close()
    b.close()

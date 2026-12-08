from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
html=(root/'vision.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(html);page.click('#demo');assert 'sorriso' in page.locator('#patterns').inner_text();page.click('#socialApply');assert 'Contexto manual' in page.locator('#status').inner_text();page.click('#camera');assert 'Autorize' in page.locator('#status').inner_text();page.click('#demo');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not errs,errs;page.screenshot(path=str(root/'docs'/f'VISAO_{w}x{h}.png'));print('PASS',w,h,'HTML em memória; sem teste do modelo remoto');page.close()
 b.close()

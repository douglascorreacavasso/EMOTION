from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
html=(root/'vector.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(html);page.click('#demo');assert page.locator('#preview path').count()==3;assert page.locator('#labels select').count()==3;page.locator('#labels select').first.select_option('efeito');page.locator('summary').click();page.click('#next');assert '2/5' in page.locator('#lesson').inner_text();page.click('#back');page.click('#skip');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not errs,errs;page.screenshot(path=str(root/'docs'/f'V5_{w}x{h}.png'),full_page=True);print('PASS',w,h);page.close()
 b.close()

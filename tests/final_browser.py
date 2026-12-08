from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
html=(root/'evolution.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(html);page.click('#demo');assert page.locator('#geometry path').count()==4;page.locator('#mouth').evaluate('(e)=>{e.value=1;e.dispatchEvent(new Event("input"))}');page.click('#learn');assert '1 correções' in page.locator('#learningStatus').inner_text();page.click('#undo');assert '0 correções' in page.locator('#learningStatus').inner_text();page.click('#play');page.wait_for_timeout(100);page.click('#stop');page.locator('summary').click();page.click('#next');assert '2/6' in page.locator('#lesson').inner_text();page.click('#prev');page.click('#skip');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not errs,errs;page.screenshot(path=str(root/'docs'/'screenshots'/f'FINAL_{w}x{h}.png'),full_page=True);print('PASS',w,h);page.close()
 b.close()

from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
html=(root/'integration.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html);page.wait_for_selector('#preview svg');page.select_option('#shape','triangular');page.wait_for_selector('#preview svg');assert 'polygon' in page.locator('#preview svg').get_attribute('style');page.locator('#width').fill('5000');page.locator('#width').dispatch_event('change');assert 'inválida' in page.locator('#status').inner_text();page.locator('#width').fill('320');page.locator('#width').dispatch_event('change');page.locator('summary').click();page.click('#next');assert '2/6' in page.locator('#lesson').inner_text();page.click('#prev');page.click('#skip');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not errors,errors;page.screenshot(path=str(root/'docs'/f'V9_{w}x{h}.png'),full_page=True);print('PASS interface em memória',w,h);page.close()
 b.close()

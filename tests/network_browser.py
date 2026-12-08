from pathlib import Path
from playwright.sync_api import sync_playwright
import re
root=Path(__file__).resolve().parents[1]
html=(root/'network.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html)
# Explicit UI test double; HTTP relay tested separately with server_test.py.
mock='''<script>let mock={revision:0,message:null};window.fetch=async (u,o)=>{if(o.headers.Authorization!=='Bearer '+'a'.repeat(32))return new Response('{}',{status:401});if(o.method==='POST'){mock.message=JSON.parse(o.body);mock.revision++;return new Response('{"ok":true}')}return new Response(JSON.stringify(mock))}</script>'''
html=html.replace('<body>','<body>'+mock,1)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=b.new_page(viewport={'width':w,'height':h});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(html);page.fill('#token','a'*32);page.click('#connect');page.click('#send');page.wait_for_selector('#preview svg');page.click('#stop');page.wait_for_function('!document.querySelector("#preview svg")');page.click('#disconnect');page.locator('summary').click();page.click('#next');assert '2/5' in page.locator('#lesson').inner_text();page.click('#prev');page.click('#skip');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not errs,errs;page.screenshot(path=str(root/'docs'/f'REDE_{w}x{h}.png'),full_page=True);print('PASS interface de rede com API simulada',w,h);page.close()
 b.close()

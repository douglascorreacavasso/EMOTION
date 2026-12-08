from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import threading
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for w,h in [(1440,900),(390,844),(844,390)]:
   c=b.new_context(viewport={'width':w,'height':h});page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url+'integration.html',timeout=6000);page.wait_for_selector('#preview svg');page.select_option('#shape','triangular');page.wait_for_selector('#preview svg');receiver=c.new_page();receiver.on('pageerror',lambda e:errors.append(str(e)));receiver.goto(url+page.locator('#receiver').get_attribute('href'));page.click('#send');receiver.wait_for_selector('#preview svg',timeout=3000);page.click('#stop');receiver.wait_for_function("document.querySelector('#status').textContent==='Parado'");page.locator('summary').click();page.click('#next');assert '2/6' in page.locator('#lesson').inner_text();page.click('#prev');page.click('#skip');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not errors,errors;page.screenshot(path=str(root/'docs'/f'V9_{w}x{h}.png'),full_page=True);print('PASS interface e comunicação',w,h,flush=True)
   if w==1440:
    page.evaluate('navigator.serviceWorker.ready');page.reload();page.wait_for_function('navigator.serviceWorker.controller!==null');c.set_offline(True);page.reload();page.wait_for_selector('#preview svg');print('PASS cache offline real Chromium',flush=True);c.set_offline(False)
   c.close()
  b.close()
finally: server.shutdown()

from playwright.sync_api import sync_playwright
import sys
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  c=b.new_context(viewport={'width':w,'height':h},has_touch=w<1000,is_mobile=w<1000,accept_downloads=True); page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e))); page.goto(url);page.wait_for_selector('h1')
  tabs=page.locator('#nav button').all_text_contents(); assert len(tabs)==15
  for t in tabs:
   page.locator('#nav button').get_by_text(t,exact=True).click();assert page.locator('h1').inner_text()==t;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'),(w,t)
  page.locator('#nav button').get_by_text('Ao vivo',exact=True).click();page.locator('[data-action="event:elogio"]').click();page.locator('[data-action="rate:gostei"]').click();assert page.locator('table').inner_text().find('gostei')>=0
  page.locator('#nav button').get_by_text('Estúdio',exact=True).click();page.locator('#recipeName').fill('Teste local');page.locator('[data-action="saveRecipe"]').click();assert page.locator('h1').inner_text()=='Biblioteca';assert page.locator('#library').inner_text().find('Teste local')>=0
  page.reload();page.locator('#nav button').get_by_text('Biblioteca',exact=True).click();assert page.locator('#library').inner_text().find('Teste local')>=0
  page.locator('#nav button').get_by_text('Placa',exact=True).click();page.locator('[data-action="frame"]').click();assert 'POSE' in page.locator('#frame').inner_text()
  page.locator('#nav button').get_by_text('Teste cego',exact=True).click();page.locator('[data-action="blind"]').click();page.locator('[data-action="guess:neutro"]').click();assert 'de 1' in page.locator('main').inner_text()
  page.locator('#nav button').get_by_text('Aprendizado',exact=True).click();with_download=page.expect_download();
  with with_download as d: page.locator('[data-action="exportGraph"]').click()
  assert d.value.suggested_filename=='emotion-graph.json'
  assert not errors,errors;print(f'PASS {w}x{h}: 15 telas, sem overflow, avaliação, criação, persistência, protocolo, teste cego, download, sem erros JS',flush=True);c.close()
 b.close()

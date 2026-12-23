from playwright.sync_api import sync_playwright
import subprocess, time, tempfile, pathlib
root=pathlib.Path(__file__).resolve().parents[1]
output=root/'evidence'/'emotion35-r1';output.mkdir(parents=True,exist_ok=True)
server=subprocess.Popen(['python','-m','http.server','18793','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(1)
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True); page=b.new_page(viewport={'width':1344,'height':756});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto('http://127.0.0.1:18793/emotion35.html')
  for i in range(1,36):
   page.locator('#routes button[data-route="'+str(i)+'"]').click()
   assert page.locator('#stage').inner_text().strip() or i==25
   assert page.url.endswith('#'+str(i))
   assert page.locator('#stage').bounding_box()['width']>=1300
   page.screenshot(path=str(output/f'{i:02}.png'),full_page=True)
  page.locator('#routes button[data-route="2"]').click()
  before=page.locator('[data-preview]').inner_html()
  page.locator('input[data-param="eye"]').fill('0.22')
  assert before!=page.locator('[data-preview]').inner_html()
  page.locator('#routes button[data-route="20"]').click()
  page.locator('[data-act="nextstep"]').click()
  assert 'etapa 2' in page.locator('#stage').inner_text().lower()
  page.locator('[data-act="approve"]').click()
  assert 'Avaliação registrada' in page.locator('#status').inner_text()
  page.locator('[data-act="roi-test"]').click()
  assert '3/3' in page.locator('#stage').inner_text()
  page.locator('[data-act="roi-abstain"]').click()
  assert '2/3' in page.locator('#stage').inner_text()
  page.locator('#rip-evidence').set_input_files(str(root/'evidence'/'emotion35-r2'/'rip-fixture-analysis.json'))
  page.get_by_text('Evidência RIP importada',exact=True).wait_for()
  page.screenshot(path=str(output/'20-evidence.png'),full_page=True)
  assert not errs, errs
  b.close()
 print('35/35 rotas abertas; ajuste da abertura dos olhos, navegação scanner e avaliação aprovados')
finally:
 server.terminate();server.wait()

import argparse, functools, http.server, json, pathlib, threading
from playwright.sync_api import sync_playwright, expect
ap=argparse.ArgumentParser();ap.add_argument('--chrome',required=True);ap.add_argument('--source',default='.');ap.add_argument('--output',required=True);a=ap.parse_args()
P=pathlib.Path; root=P(a.source).resolve(); out=P(a.output).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}'
proof=root/'evidence/bimo-optics-v11/observacoes-bimo.json'
bad=proof.read_bytes().replace(b'bimo-optica-sintetica-2300',b'bimo-optica-sintetica-2301',1)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(P(a.chrome).resolve()),args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
 c=b.new_context(viewport={'width':1440,'height':960},accept_downloads=True,service_workers='block')
 errors=[];outside=[]
 def route(r):
  if r.request.url.startswith(('http:','https:')) and not r.request.url.startswith(base+'/'):
   outside.append(r.request.url);return r.abort()
  r.continue_()
 c.route('**/*',route)
 q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.on('dialog',lambda d:d.accept())
 assert q.goto(base+'/persona.html').status==200
 expect(q.locator('#p-nav button')).to_have_count(13)
 def desk(i):q.locator('#p-nav button').nth(i).click()
 q.locator('#source-label').fill('Prova óptica sintética autorizada')
 q.locator('#source-text').fill('Marcação manual de olho LCD e braço geométrico do avatar fictício.')
 q.locator('#source-display').check();q.locator('#source-export').check();q.locator('#p-add-source button').click()
 expect(q.locator('#p-sources')).to_contain_text('Prova óptica sintética')
 desk(12)
 def attach(f):
  q.locator('#op-source').select_option(label='Prova óptica sintética autorizada')
  q.locator('#op-file').set_input_files(f);q.locator('#op-authorized').check();q.locator('#op-import').click()
 attach({'name':'prova-adulterada.json','mimeType':'application/json','buffer':bad})
 expect(q.locator('#p-notice')).to_contain_text('optical-hash-mismatch')
 attach(proof);expect(q.locator('#op-proof-label')).to_contain_text('Fixture Bimo conhecida')
 expect(q.locator('#op-stats')).to_contain_text('36 observações · 24 aceitas · 12 abstenções')
 expect(q.locator('#op-details')).to_contain_text('relative-mono')
 attach(proof);expect(q.locator('#p-notice')).to_contain_text('Relatório conferido');expect(q.locator('#op-library option')).to_have_count(2)
 def draft():
  q.locator('#op-neutral').select_option('15');q.locator('#op-target').select_option('8');q.locator('#op-review').click()
  expect(q.locator('#op-overlay')).to_contain_text('"aplicado": false');expect(q.locator('#op-apply')).to_be_disabled()
 def apply():
  q.locator('#op-keep').check();q.locator('#op-apply').click();expect(q.locator('#p-notice')).to_contain_text('confirmado')
 draft();q.screenshot(path=out/'EMOTION_V11_Optica_Revisao.png',full_page=True)
 apply();desk(11);q.locator('#rig-channel').select_option('blinkL')
 assert float(q.locator('#rig-raw').input_value())>0
 q.screenshot(path=out/'EMOTION_V11_Rig_Variacao_Optica.png',full_page=True)
 desk(12)
 with q.expect_download() as d:q.locator('#op-export').click()
 assert json.loads(P(d.value.path()).read_text())['sha256']=='fde04b75be9d1fcd76291b58fe4efcfc74a8f5750356df5b9a7a1e3a9dc7ed41'
 q.reload();expect(q.locator('#p-project option').first).to_be_attached();desk(12)
 expect(q.locator('#op-proof-label')).to_contain_text('Fixture Bimo conhecida')
 q.locator('#op-undo').click();expect(q.locator('#p-notice')).to_contain_text('desfeito')
 desk(11);q.locator('#rig-channel').select_option('blinkL');assert float(q.locator('#rig-raw').input_value())==0
 desk(12);draft();apply();desk(0)
 q.locator('#p-sources article').filter(has_text='Prova óptica sintética autorizada').get_by_role('button',name='Remover fonte').click()
 expect(q.locator('#p-notice')).to_contain_text('Fonte removida');desk(12)
 expect(q.locator('#op-library option')).to_have_count(1)
 q.locator('#op-manual').click();expect(q.locator('#p-title')).to_contain_text('Rig Facial')
 q.locator('#rig-channel').select_option('blinkL');assert float(q.locator('#rig-raw').input_value())==0
 m=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);m.goto(base+'/persona.html');m.locator('#p-menu').click();m.locator('#p-nav button').nth(12).click()
 assert m.locator('html').evaluate('(el)=>el.scrollWidth')<=390
 assert not errors and not outside,(errors,outside)
 result={'browser':b.version,'checks':['13 bancadas','fonte autorizada','hash adulterado recusado','prova oficial verificada','dedupe','prévia sem aplicação automática','rig virtual aplicado','exportação íntegra','persistência IndexedDB','rollback','revogação remove relatório e ajuste','fallback manual','mobile sem overflow'],'javascript_errors':errors,'external_requests':outside,'video_uploaded':False,'native_engines_run_in_browser':False}
 (out/'resultado-browser-optica.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(result,ensure_ascii=False));b.close()
srv.shutdown()


import argparse, pathlib, threading, http.server, json, functools, re
from playwright.sync_api import sync_playwright, expect
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
cli=argparse.ArgumentParser()
cli.add_argument('--source',default='.')
cli.add_argument('--chrome',required=True)
cli.add_argument('--output',required=True)
args=cli.parse_args()
root=pathlib.Path(args.source).resolve(); out=pathlib.Path(args.output).resolve(); out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root));threading.Thread(target=server.serve_forever,daemon=True).start()
home=f'http://127.0.0.1:{server.server_port}/persona.html'; evidence=pathlib.Path(__file__).resolve().parent
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=str(pathlib.Path(args.chrome).resolve()),args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer']); p=browser.new_page(viewport={'width':1420,'height':980},accept_downloads=True);errors=[]; external=[]
 p.on('pageerror',lambda e:errors.append(str(e))); p.on('request',lambda r:external.append(r.url) if r.url.startswith(('http:','https:')) and not r.url.startswith(f'http://127.0.0.1:{server.server_port}/') else None)
 p.goto(home);p.locator('#p-project option').first.wait_for(state='attached')
 desk=lambda i:p.locator('#p-nav button').nth(i).click()
 desk(1);p.locator('#m-file').set_input_files(evidence/'bimo-geometrico-sintetico.webm');p.locator('#m-authorized').check();p.locator('#m-open button').click();expect(p.locator('#m-status')).to_contain_text('Clipe local'); assert p.locator('#m-player').evaluate('(v)=>v.src.startsWith("blob:")')
 for name,kind,n,start,end in [('Bimo A','gesto','Braço geométrico visível.',1000,2000),('Bimo B','olhos','Olhos do avatar continuam abertos.',0,900)]:
  p.locator('#m-track-label').fill(name);p.locator('#m-track-kind').select_option(kind);p.locator('#m-tracks button').click();p.locator('#obs-start').fill(str(start));p.locator('#obs-end').fill(str(end));p.locator('#obs-note').fill(n);p.locator('#p-obs-save').click();expect(p.locator('#m-timeline')).to_contain_text(n)
 assert p.locator('#p-obs-list').inner_text().startswith('Nenhuma')
 p.locator('#m-timeline').get_by_text('Ir para início 1000 ms').click();p.wait_for_function('document.querySelector("#m-player").currentTime>=1');p.screenshot(path=out/'01-video-trilhas-desktop.png',full_page=True)
 p.locator('#m-keep').check();p.locator('#obs-note').fill('Abertura digital constante.');p.locator('#p-obs-save').click();expect(p.locator('#p-obs-list')).to_contain_text('olhos: Abertura digital constante.')
 active_url=p.locator('#m-player').evaluate('(v)=>v.src')
 probe="url=>new Promise(done=>{const v=document.createElement('video');const stop=setTimeout(()=>done(false),3000);v.onloadedmetadata=()=>{clearTimeout(stop);done(true)};v.onerror=()=>{clearTimeout(stop);done(false)};v.src=url;v.load()})"
 assert p.evaluate(probe,active_url), 'O teste precisa abrir o Blob antes de revogá-lo.'
 p.locator('#m-close').click()
 assert p.locator('#m-player').evaluate('(v)=>!v.hasAttribute("src")')
 assert not p.evaluate(probe,active_url), 'O Blob já revogado não pode carregar o mesmo vídeo.'
 desk(2);p.locator('#ed-story').fill('Robô-guia fictício que ensaia uma apresentação curta.');p.locator('#ed-traits').fill('acena no início\nfala curto');p.locator('#ed-type').select_option('INFP');p.locator('#ed-enea').select_option('4');p.locator('#ed-sun').select_option('Leão');p.locator('#ed-moon').select_option('Touro');p.locator('#ed-asc').select_option('Áries');p.locator('#ed-mc').select_option('Peixes');p.locator('#ed-type-weight').fill('75');p.locator('#ed-expr-trait').select_option('acena no início');p.locator('#ed-expr').select_option('sorriso');p.locator('#ed-fiction').check();p.locator('#ed-prepare').click();expect(p.locator('#ed-new')).to_contain_text('acena no início');expect(p.locator('#ed-avatar svg')).to_have_count(1);assert not p.locator('#ed-commit').is_enabled();p.screenshot(path=out/'02-ficha-editorial-desktop.png',full_page=True)
 p.locator('#ed-confirm').check();p.locator('#ed-commit').click();expect(p.locator('#p-notice')).to_contain_text('salva como nova versão');p.reload();desk(2);expect(p.locator('#p-profile')).to_contain_text('Robô-guia fictício que ensaia');assert p.locator('#ed-type').input_value()=='INFP';p.locator('#ed-traits').fill('novo traço editorial');p.locator('#ed-fiction').check();p.locator('#ed-prepare').click();expect(p.locator('#ed-new')).not_to_contain_text('fala curto');p.locator('#ed-cancel').click();expect(p.locator('#p-notice')).to_contain_text('descartada');desk(10);p.on('dialog',lambda d:d.accept());p.get_by_role('button',name='Voltar para',exact=False).first.click();expect(p.locator('#p-notice')).to_contain_text('restaurada')
 desk(4);expect(p.get_by_text('Expressões faciais e contexto',exact=True)).to_be_visible();p.screenshot(path=out/'03-referencias-desktop.png',full_page=True)
 desk(8);p.locator('#p-check-export').click();expect(p.locator('#p-export-json')).to_contain_text('producer_id');p.locator('#p-approve-export').check()
 with p.expect_download() as d:p.locator('#p-download').click()
 assert d.value.suggested_filename.endswith('.json')
 desk(9);p.locator('#w-plan button').first.click();expect(p.locator('#w-plan-preview')).to_contain_text('virtualOnly');p.locator('#w-example').click();expect(p.locator('#w-result-note')).to_contain_text('exemplo sintético');assert not p.locator('#w-attach').is_enabled();desk(10);p.locator('#e-replay').click();expect(p.locator('#e-replay-summary')).to_be_visible()
 q=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);q.goto(home);q.locator('#p-menu').click();q.locator('#p-nav button').nth(1).click();assert q.locator('html').evaluate('(el)=>el.scrollWidth')<=390;q.screenshot(path=out/'04-midia-mobile-390.png',full_page=True)
 assert not errors,errors; assert not external,external
 print(json.dumps({'chromium':browser.version,'desktop':[1420,980],'mobile':[390,844],'video':{'tracks':2,'markers':3,'selective_note':True,'blob_revoked':True},'editorial':{'presets':6,'preview_and_rollback':True},'references':True,'export':True,'arena_fixture':True,'page_errors':errors,'network_external':external},ensure_ascii=False))

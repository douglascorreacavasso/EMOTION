"""Chromium evidence for the isolated Persona Studio; no network services or real media."""
import argparse, functools, http.server, json, pathlib, threading
from playwright.sync_api import sync_playwright, expect
a=argparse.ArgumentParser()
a.add_argument('--chrome',required=True)
a.add_argument('--output',required=True)
a.add_argument('--source',default='.')
args=a.parse_args()
source=pathlib.Path(args.source).resolve()
out=pathlib.Path(args.output).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=source))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
names=['Biblioteca','Mídia e gestos','Ficha editorial','Voz e roteiro','Referências','Fusão e revisão','Validação técnica','Ensaio','Export visual','Fila de experiências','Evolução da persona','Rig Facial']
files=['biblioteca','midia','ficha','voz','referencias','fusao','validacao','ensaio','export','fila','evolucao','rig']
errors=[];outside=[]; checks=[]
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=str(pathlib.Path(args.chrome).resolve()),args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
    ctx=browser.new_context(viewport={'width':1440,'height':960},accept_downloads=True,service_workers='block')
    def route(r):
        if r.request.url.startswith(('http:','https:')) and not r.request.url.startswith(origin+'/'):
            outside.append(r.request.url);return r.abort()
        r.continue_()
    ctx.route('**/*',route)
    page=ctx.new_page()
    assert page.goto(origin+'/index.html').status==200
    page.get_by_role('link',name='Persona Studio',exact=False).click()
    expect(page).to_have_url(origin+'/persona.html')
    page.on('pageerror',lambda x:errors.append(str(x)))
    expect(page.locator('#p-nav button')).to_have_count(12)
    page.on('dialog',lambda d:d.accept())
    def area(i):
        page.locator('#p-nav button').nth(i).click()
        expect(page.locator('#p-title')).to_have_text(names[i])
    def captured(i):
        assert page.locator('html').evaluate('(el)=>el.scrollWidth')<=1440
        page.screenshot(path=out/f'{i+1:02d}-{files[i]}-desktop.png',full_page=True)
    checks.append('navegação pela página index real até as 12 bancadas')
    area(0);page.locator('#source-label').fill('Fixture autorizada · A');page.locator('#source-text').fill('Texto sintético de uma autoria de teste.')
    assert not page.locator('#source-train').is_checked() and not page.locator('#source-export').is_checked()
    page.locator('#source-display').check();page.locator('#source-export').check();page.locator('#p-add-source button').click()
    expect(page.locator('#p-sources')).to_contain_text('Fixture autorizada');captured(0)
    area(1);page.locator('#seek').evaluate("(el)=>{el.value=1240;el.dispatchEvent(new Event('input',{bubbles:true}))}")
    expect(page.locator('#p-stage-status')).to_contain_text('Aceno roteirizado'); captured(1)
    area(2);expect(page.locator('#p-profile')).to_contain_text('Papel na história')
    page.locator('#ed-declaration').evaluate("(el)=>{el.closest('details').open=true}")
    page.locator('#ed-declaration').fill('Fictício: sim\nTipo16: INFP\nSol: Leão\nPeso Tipo16: 0.75\nTraços: aponta o visor; fala curto')
    page.locator('#ed-parse').click();assert page.locator('#ed-type').input_value()=='INFP'
    page.locator('#ed-apply-presets').check();page.locator('#ed-prepare').click()
    expect(page.locator('#ed-new')).to_contain_text('Cor:');expect(page.locator('#ed-new')).to_contain_text('aponta o visor')
    expect(page.locator('#ed-commit')).to_be_disabled();captured(2)
    page.locator('#ed-cancel').click();expect(page.locator('#p-notice')).to_contain_text('descartada')
    checks.append('texto editorial explícito e presets ponderados só entram após confirmação')
    area(3);page.locator('#p-speak').click();expect(page.locator('#p-caption')).to_contain_text('Oi, eu sou o Bimo');captured(3)
    area(4);expect(page.locator('#p-reading')).to_contain_text('Expressões faciais e contexto');expect(page.locator('#p-narrative')).to_contain_text('teste duplo-cego');captured(4)
    area(5);page.locator('#f-source').select_option(label='Fixture autorizada · A');page.locator('#f-color').fill('#80decb')
    page.locator('#f-traits').fill('convida a explorar\naponta para o painel')
    page.locator('#f-review').click();expect(page.locator('#f-conflicts')).to_contain_text('color')
    page.locator('#f-confirm').check();expect(page.locator('#f-commit')).to_be_disabled()
    page.locator('#f-conflicts select').select_option('fragment');page.locator('#f-confirm').check()
    captured(5)
    page.locator('#f-commit').click();expect(page.locator('#p-notice')).to_contain_text('Nova versão salva')
    area(6);expect(page.locator('#p-bench')).to_be_disabled();page.locator('#p-opt').check();page.locator('#p-bench').click()
    expect(page.locator('#p-bench-report')).to_contain_text('não aplicado',timeout=12000);captured(6)
    area(7);expect(page.locator('#p-native-lcd svg')).to_have_count(1);assert '#80decb' in page.locator('#p-native-lcd svg').evaluate('(s)=>s.outerHTML')
    page.locator('#p-chat-msg').fill('Ensaio sintético');page.locator('#p-chat-form button').first.click()
    expect(page.locator('#p-chat-log')).to_contain_text('resposta sintética');captured(7)
    area(8);page.locator('#p-check-export').click();expect(page.locator('#p-export-json')).to_contain_text('producer_id')
    visual=json.loads(page.locator('#p-export-json').inner_text());assert visual['type']=='frame' and visual['payload']['recipe']['color']=='#80decb'
    assert 'Texto sintético' not in json.dumps(visual)
    page.locator('#p-approve-export').check()
    with page.expect_download() as d:page.locator('#p-download').click()
    assert d.value.suggested_filename.endswith('.json');captured(8)
    area(9);page.locator('#w-plan button').first.click();expect(page.locator('#w-plan-preview')).to_contain_text('virtualOnly')
    page.locator('#w-example').click();expect(page.locator('#w-result-note')).to_contain_text('exemplo sintético')
    expect(page.locator('#w-attach')).to_be_disabled();captured(9)
    area(10);page.locator('#e-replay').click();expect(page.locator('#e-replay-summary')).to_contain_text('pergunta_roteirizada');captured(10)
    area(11);before=page.locator('.rig-view svg polyline').last.get_attribute('points')
    page.locator('#rig-raw').evaluate("(el)=>{el.value='.77';el.dispatchEvent(new Event('input',{bubbles:true}))}")
    after=page.locator('.rig-view svg polyline').last.get_attribute('points');assert before!=after
    page.locator('#rig-high').fill('.65');page.locator('#rig-calibrate').click()
    expect(page.locator('#rig-status')).to_contain_text('fora dos marcos')
    page.locator('#rig-check-export').click();expect(page.locator('.rig-wrap pre')).to_contain_text('emotion.virtual-face-preview.v1')
    rig=json.loads(page.locator('.rig-wrap pre').inner_text());assert rig['kind']=='avatar-ficticio' and len(rig['controls'])==8 and len(rig['points'])==19
    page.locator('#rig-save').click();expect(page.locator('#p-notice')).to_contain_text('Rig virtual salvo');captured(11)
    page.reload();expect(page.locator('#p-project option').first).to_be_attached();area(11);assert page.locator('#rig-high').input_value()=='.65' or float(page.locator('#rig-high').input_value())==.65
    expect(page.locator('#rig-status')).to_contain_text('fora dos marcos')
    area(7);expect(page.locator('#p-native-lcd svg')).to_have_count(1)
    assert '#80decb' in page.locator('#p-native-lcd svg').evaluate('(s)=>s.outerHTML')
    checks.extend(['navegação e 12 capturas sem overflow','anotação e fusão manual','voz em legenda','bibliografia','benchmark opt-in em sombra','LCD real e chat sintético','export EMO-LINK validado','relatório demo e replay sem execução','rig e calibração persistentes'])
    # Independently verify that two modules using the same origin reject a stale IndexedDB writer.
    cas=page.evaluate("""async()=>{const M=await import('./app/persona-core.mjs'), a=await M.openStudio(),b=await M.openStudio();
      M.addProject(a.state,{name:'Fixture concorrência A'});await a.save();M.addProject(b.state,{name:'Fixture concorrência B'});
      let denied=false;try{await b.save()}catch(e){denied=/Outra aba/.test(e.message)}
      try{await b.assertCurrent();return false}catch(e){return denied && /Outra aba/.test(e.message)}
    }""")
    assert cas;checks.append('IndexedDB CAS impede gravar uma revisão superada')
    page.reload();expect(page.locator('#p-project option').first).to_be_attached();area(9)
    artifact=source/'evidence/persona-integration/roboficina-webgl-observation.json'
    raw=artifact.read_bytes(); tampered=bytes([raw[0]^1])+raw[1:]
    page.locator('#w-native-file').set_input_files({'name':'prova-adulterada.json','mimeType':'application/json','buffer':tampered})
    page.locator('#w-native-read').click();expect(page.locator('#w-native-status')).to_contain_text('SHA-256 diferente')
    page.locator('#w-native-file').set_input_files(artifact);page.locator('#w-native-read').click()
    expect(page.locator('#w-native-status')).to_contain_text('Resultado virtual ROBOFICINA verificado em navegador')
    expect(page.locator('#w-native-preview')).to_contain_text('0b30ad876e00a217e')
    expect(page.locator('#p-notice')).to_contain_text('Integridade da prova conferida')
    page.screenshot(path=out/'14-fila-prova-real-roboficina.png',full_page=True)
    page.locator('#w-native-ok').check();page.locator('#w-native-attach').click()
    expect(page.locator('#p-notice')).to_contain_text('Prova de navegador vinculada')
    page.locator('#w-native-file').set_input_files(artifact);page.locator('#w-native-read').click()
    expect(page.locator('#w-native-status')).to_contain_text('verificado em navegador')
    page.locator('#w-native-ok').check();page.locator('#w-native-attach').click()
    expect(page.locator('#p-notice')).to_contain_text('nenhum registro duplicado')
    page.reload();expect(page.locator('#p-project option').first).to_be_attached();area(10)
    page.locator('#e-replay').click();expect(page.locator('#e-replay-summary')).to_contain_text('show_scripted_caption')
    expect(page.locator('#p-notice')).to_contain_text('6 observações')
    checks.append('artefato WebGL ROBOFICINA: hash/schema, adulteração negada, dedupe e replay persistente')
    q=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    q.goto(origin+'/persona.html');q.locator('#p-menu').click();q.locator('#p-nav button').nth(11).click()
    assert q.locator('html').evaluate('(el)=>el.scrollWidth')<=390
    q.screenshot(path=out/'13-rig-mobile.png',full_page=True);checks.append('Rig no viewport 390×844 sem overflow')
    assert not errors,errors; assert not outside,outside
    result={'chromium':browser.version,'desktop':[1440,960],'mobile':[390,844],'checks':checks,'screens':names,'external_requests':outside,'page_errors':errors,'uses_real_people':False,'native_external_portal_executions':0}
    (out/'prova-browser-integrada.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(result,ensure_ascii=False));browser.close()
server.shutdown()


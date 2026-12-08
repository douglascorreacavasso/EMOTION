"""Run delivered HTML/CSS/JS in Chromium memory, with simulated storage; no physical phone."""
from pathlib import Path
from urllib.parse import urlsplit,unquote
import sys,mimetypes,re,json,base64
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
WIDTHS=[(1440,900),(390,844),(844,390)]
PAGES=['index.html','laboratorio.html','lcd.html','vision.html','advanced.html','vector.html','evolution.html','integration.html','display.html','network.html','diagnostico.html']
REPORT=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in WIDTHS:
  c=b.new_context(viewport={'width':w,'height':h},is_mobile=w!=1440,has_touch=w!=1440,service_workers='block',**({'user_agent':'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'} if w!=1440 else {}))
  def route(r):
   u=urlsplit(r.request.url);rel=unquote(u.path).lstrip('/') or 'index.html';f=(ROOT/rel).resolve()
   if u.hostname=='emotion.test' and f.is_relative_to(ROOT) and f.is_file():
    mime={'.js':'text/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}.get(f.suffix,mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
    r.fulfill(status=200,content_type=mime,body=f.read_bytes())
   else:r.abort()
  c.route('**/*',route)
  for page_name in PAGES:
   page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   # Chromium policy in this environment blocks navigation, including intercepted requests.
   # Execute the delivered HTML/CSS/JS in memory instead; emulate origin storage only.
   html=(ROOT/page_name).read_text()
   html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (ROOT/m[1]).read_text()+'</style>',html)
   html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (ROOT/m[1]).read_text()+'</script>',html)
   def image(m):
    f=ROOT/m[1];mime=mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
    return 'src="data:'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode()+'"'
   html=re.sub(r'src="([^"]+\.(?:svg|png))"',image,html)
   html=html.replace('<body>','<body><script>Object.defineProperty(window,"localStorage",{value:{getItem:k=>window.__testStorage?.[k]??null,setItem:(k,v)=>(window.__testStorage??={})[k]=v,removeItem:k=>{if(window.__testStorage)delete window.__testStorage[k]}}});</script>',1)
   page.set_content(html,wait_until='domcontentloaded')
   page.wait_for_timeout(150)
   if page_name=='lcd.html' and page.locator('#skipLesson').is_visible():page.locator('#skipLesson').click()
   if page_name=='laboratorio.html':assert page.locator('#nav button').count()==15
   else:assert page.locator('h1').count()>=1,(page_name,w)
   if page_name not in ('index.html','display.html'):
    assert page.locator('.workspace-nav a').count()==9,(page_name,w)
    assert page.locator('.workspace-nav a[aria-current=page]').count()==1
    assert page.locator('.workspace-heading strong').evaluate('(x)=>parseFloat(getComputedStyle(x).fontSize)')>=22
    if w<=800:
     page.locator('.workspace-mobile-menu summary').click();assert page.locator('.workspace-mobile-links a:visible').count()==9;page.locator('.workspace-mobile-menu summary').click()
   if page_name=='index.html':
    assert page.locator('.tile').count()==9
    assert len(set(page.locator('.tile h3').evaluate_all('(e)=>e.map(x=>getComputedStyle(x).fontSize)')))==1
    assert page.locator('.tile h3').first.evaluate('(x)=>parseFloat(getComputedStyle(x).fontSize)')>=22
    assert page.locator('.desktop-download:visible').count()==(3 if w==1440 else 0)
   overflow=page.evaluate('Math.max(0,document.documentElement.scrollWidth-innerWidth)')
   if overflow>2:
    info=page.evaluate('Array.from(document.querySelectorAll("body *")).filter(x=>x.getBoundingClientRect().right>innerWidth+3 && getComputedStyle(x).position!=="fixed").slice(0,12).map(x=>[x.tagName,x.id,x.className?.baseVal||x.className,x.getBoundingClientRect().right])')
    raise AssertionError((page_name,w,overflow,info))
   assert not errors,(page_name,w,errors)
   if page_name in ('index.html','lcd.html','laboratorio.html','vision.html','advanced.html'):
    names={'index.html':'VITRINE','lcd.html':'ESTUDIO','laboratorio.html':'LABORATORIO','vision.html':'VISAO','advanced.html':'ANIMACAO'}
    suffix={1440:'DESKTOP',390:'CELULAR',844:'PAISAGEM'}[w]
    if not (page_name=='index.html' and w!=1440) or True:
     page.screenshot(path=str(ROOT/'docs'/'screenshots'/f'{names[page_name]}_{suffix}.png'),full_page=False)
     if page_name=='index.html':page.locator('#ferramentas').screenshot(path=str(ROOT/'docs'/'screenshots'/f'VITRINE_FERRAMENTAS_{suffix}.png'))
   # Exercise the controls after screenshots (models/camera and actual cross-device links are excluded).
   if page_name=='lcd.html':
    assert page.locator('#personas option').count()==120
    page.locator('#lesson').click();page.locator('#nextLesson').click();assert 'Passo 2' in page.locator('#lessonCount').inner_text();page.locator('#prevLesson').click();page.locator('#skipLesson').click()
    page.locator('#personas').select_option('PER-12-10');page.locator('[data-event="novidade"]').click();assert 'PER-12-10' in page.locator('#identifier').inner_text();page.locator('#shape').select_option('triangular');assert 'triangular' in page.locator('#identifier').inner_text()
   elif page_name=='laboratorio.html':
    tabs=page.locator('#nav button').all_text_contents()
    for tab in tabs:
     page.locator('#nav button').get_by_text(tab,exact=True).click();assert page.locator('h1').inner_text()==tab;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),(w,tab)
    page.locator('#nav button').get_by_text('Ao vivo',exact=True).click();page.locator('[data-action="event:elogio"]').click();page.locator('[data-action="rate:gostei"]').click();assert 'gostei' in page.locator('table').inner_text()
   elif page_name=='vision.html':
    page.click('#demo');assert 'sorriso' in page.locator('#patterns').inner_text();page.click('#socialApply');assert 'Contexto manual' in page.locator('#status').inner_text();page.click('#camera');assert 'Autorize' in page.locator('#status').inner_text()
   elif page_name=='advanced.html':
    page.click('#generate');assert page.locator('#keys button').count()==4;page.fill('#time','0.5');page.click('#add');assert page.locator('#keys button').count()==5;page.click('#remove');assert page.locator('#keys button').count()==4;page.click('#demo');assert '3 componentes' in page.locator('#count').inner_text()
   elif page_name=='vector.html':
    page.click('#demo');assert page.locator('#preview path').count()==3;assert page.locator('#labels select').count()==3;page.locator('#labels select').first.select_option('efeito')
   elif page_name=='evolution.html':
    page.click('#demo');assert page.locator('#geometry path').count()==4;page.locator('#mouth').evaluate('(e)=>{e.value=1;e.dispatchEvent(new Event("input"))}');page.click('#learn');assert '1 correções' in page.locator('#learningStatus').inner_text();page.click('#undo');assert '0 correções' in page.locator('#learningStatus').inner_text()
   elif page_name=='integration.html':
    page.select_option('#shape','triangular');assert 'polygon' in page.locator('#preview svg').get_attribute('style');page.locator('#width').fill('5000');page.locator('#width').dispatch_event('change');assert 'inválida' in page.locator('#status').inner_text()
   assert not errors,(page_name,w,errors)
   REPORT.append({'page':page_name,'viewport':f'{w}x{h}','overflow':overflow,'js_errors':errors,'mode':'HTML/CSS/JS em memória; localStorage simulado'});print('PASS',page_name,w,h,flush=True);page.close()
  c.close()
 b.close()
(ROOT/'docs'/'INTERFACE_1.0.1.json').write_text(json.dumps(REPORT,ensure_ascii=False,indent=2))

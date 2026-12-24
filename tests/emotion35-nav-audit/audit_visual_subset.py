from pathlib import Path
import sys,hashlib,json,threading,http.server,time
from functools import partial
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
P=Path(__file__).resolve().parent;site=P/(sys.argv[1] if len(sys.argv)>1 else 'source');out=P/(sys.argv[2] if len(sys.argv)>2 else 'visual-audit');out.mkdir(exist_ok=False)
pins={'emotion35.html':'efe4d94d53c53d7d229688c5dcd45bcc0e00df21','app/emotion35.css':'d53c1bc255d1369c92be29bc0078ebfdf4196e61','app/emotion35.js':'4016b23a265695003d8a18525c8d0117bc744c21','app/emotion35-art.js':'7f1e421852fbeffa38f9b6d1e183b4cf92cc35e8','app/lcd.js':'d433d4c6ab5aeb58114347e2a6228e656e8dc622','app/robot-roi.js':'b644ad2c3c0adaaa82d3e7a7cdcd2f505d4c857c'}
def blob(p):b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
actual={k:blob(site/k) for k in pins};assert actual==pins
class Host(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if urlsplit(self.path).path.lstrip('/') not in pins:self.send_error(404);return
  return super().do_GET()
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Host,directory=str(site)));t=threading.Thread(target=s.serve_forever,daemon=True);t.start();url='http://127.0.0.1:'+str(s.server_port)
checks={};errors=[];external=[];rows=[];notes={}
def check(n,x,detail=None):
 checks[n]=bool(x);print('PASS' if x else 'FAIL',n,flush=True)
 if detail is not None:notes[n]=detail
def switch(page,k):
 page.locator('#routes button[data-route="'+str(k)+'"]').evaluate('(e)=>e.click()');expect(page.locator('body')).to_have_attribute('data-route',str(k))
JS="()=>{\n const rect=e=>{let r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)}};\n const nav=document.querySelector('#routes'), nr=nav.getBoundingClientRect(), btns=[...nav.querySelectorAll('button')];\n const clipped=btns.filter(b=>{let r=b.getBoundingClientRect();return r.left<nr.left-1||r.right>nr.right+1}).map(b=>+b.dataset.route);\n const color=s=>{let m=s.match(/[\\d.]+/g);return m?m.map(Number):null},lum=c=>[.2126,.7152,.0722].reduce((v,k,i)=>{let x=c[i]/255;return v+k*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0);\n const backgrounds=e=>{let layers=[];for(let p=e;p;p=p.parentElement){let cs=getComputedStyle(p);if(cs.backgroundImage!=='none')return null;let c=color(cs.backgroundColor);if(!c)continue;let a=c.length===4?c[3]:1;layers.push([c,a]);if(a>=.999){let base=c.slice(0,3);for(let i=layers.length-2;i>=0;i--){let [l,aa]=layers[i];base=base.map((v,j)=>l[j]*aa+v*(1-aa))}return base}}return null};\n const contrast=[];let unknown=0;\n for(const e of document.querySelectorAll('button,a,.entry b,.entry,.control label,.control output,header aside,footer,.muted')){\n   let b=e.getBoundingClientRect();if(b.width<=0||b.height<=0||getComputedStyle(e).visibility==='hidden')continue;\n   let bg=backgrounds(e),fg=color(getComputedStyle(e).color);if(!bg||!fg){unknown++;continue}\n   let a=lum(fg),z=lum(bg),ratio=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);\n   contrast.push({ratio:+ratio.toFixed(3),sample:(e.innerText||e.textContent||'').trim().slice(0,45)})\n }\n const panels=[...document.querySelectorAll('#stage .panel')].map(e=>{let c=e.querySelector('.contents'),bb=e.getBoundingClientRect();return {title:e.querySelector('h3')?.innerText||'',rect:rect(e),scrollX:c?c.scrollWidth-c.clientWidth:0,scrollY:c?c.scrollHeight-c.clientHeight:0,insideViewport:bb.left>=-1&&bb.right<=innerWidth+1}});\n const stage=document.querySelector('#stage'),work=stage.querySelector('.work'),pre=stage.querySelector('.preview svg,.preview canvas,.visor svg');\n const active=nav.querySelector('button.active');\n return {route:+document.body.dataset.route,viewport:[innerWidth,innerHeight],docWidth:document.documentElement.scrollWidth,bodyHeight:document.body.scrollHeight,stage:rect(stage),stageScroll:[stage.scrollWidth-stage.clientWidth,stage.scrollHeight-stage.clientHeight],work:work?rect(work):null,panels,preview:pre?rect(pre):null,nav:{width:nav.clientWidth,scrollWidth:nav.scrollWidth,overflow:getComputedStyle(nav).overflowX,clipped,visibleCount:btns.length-clipped.length,unnamedInactive:btns.filter(x=>!x.classList.contains('active')&&!x.getAttribute('aria-label')&&/^\\d+$/.test(x.textContent.trim())).length,activeAria:active?.getAttribute('aria-current')||null},contrast:{sampleCount:contrast.length,gradientOrUnknown:unknown,minRatio:contrast.length?Math.min(...contrast.map(x=>x.ratio)):null,failures:contrast.filter(x=>x.ratio<4.5).slice(0,12)}}\n}"
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',args=['--no-first-run'])
  ctx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:external.append(urlsplit(r.url).hostname or 'other') if not r.url.startswith((url,'blob:','data:','file:')) else None)
  page.goto(url+'/emotion35.html',wait_until='domcontentloaded',timeout=12000);page.locator('#routes button').first.wait_for()
  selected=[1,2,7,9,13,16,19,20,24,25,34,35]
  for k in selected:
   switch(page,k);page.wait_for_timeout(110);m=page.evaluate(JS);rows.append(m);page.screenshot(path=str(out/('route-%02d.png'%k)))
  main=rows[:]
  check('subset_12_layouts_measured',len(main)==12 and [x['route'] for x in main]==selected)
  check('desktop_1440_no_horizontal_document_overflow',all(x['docWidth']<=1441 for x in main))
  check('desktop_1440_no_nav_clipping',all(not x['nav']['clipped'] for x in main),{str(x['route']):x['nav']['clipped'] for x in main if x['nav']['clipped']})
  check('desktop_1440_panel_inside_viewport',all(all(y['insideViewport'] for y in x['panels']) for x in main))
  check('solid_background_text_contrast_4_5',all(not x['contrast']['failures'] for x in main),{str(x['route']):x['contrast']['failures'] for x in main if x['contrast']['failures']})
  check('active_route_aria_current',all(x['nav']['activeAria'] in ['page','true'] for x in main))
  check('inactive_route_explicit_accessible_label',all(x['nav']['unnamedInactive']==0 for x in main))
  # Smaller desktop and mobile subsets, not another 35-route replay.
  for W,H,subset in [(1024,768,[1,2,20,35]),(390,844,[1,20])]:
   page.set_viewport_size({'width':W,'height':H})
   for k in subset:
    switch(page,k);m=page.evaluate(JS);rows.append(m)
    if k==20 or k==1:page.screenshot(path=str(out/('route-%02d-%d.png'%(k,W))))
   rr=[x for x in rows if x['viewport']==[W,H]]
   check('doc_no_horizontal_overflow_'+str(W),all(x['docWidth']<=W+1 for x in rr),[{ 'route':x['route'],'docWidth':x['docWidth']} for x in rr])
   check('all_nav_visible_'+str(W),all(not x['nav']['clipped'] for x in rr),{str(x['route']):x['nav']['clipped'] for x in rr if x['nav']['clipped']})
  page.set_viewport_size({'width':1440,'height':900})
  # Novel actual controls: no ROI import, eye slider or legacy BMO navigation.
  switch(page,2);before=page.locator('[data-preview]').inner_html();shape=page.locator('[data-select=shape]');shape.select_option(index=1)
  check('actual_shape_select_changes_native_preview',before!=page.locator('[data-preview]').inner_html())
  switch(page,7);page.locator('[data-recipe]').first.click();check('catalog_recipe_switches_to_studio',page.locator('body').get_attribute('data-route')=='2' and page.locator('[data-preview]').count()==1)
  switch(page,24);page.locator('[data-act=diagnose]').click();check('diagnosis_real_local_status_no_hardware', 'hardware não testado' in page.locator('#status').inner_text())
  switch(page,34);with_dl=None
  with page.expect_download(timeout=3000) as dl:page.locator('[data-act=save]').click()
  j=json.loads(dl.value.path().read_bytes());check('export_json_not_firmware',j.get('route')==34 and 'recipe' in j and dl.value.suggested_filename.endswith('.json'))
  switch(page,16);slider=page.locator('[data-param=demo]').first;before=page.locator('header aside').inner_text();slider.evaluate("(e)=>{e.value='63';e.dispatchEvent(new Event('input',{bubbles:true}))}")
  check('privacy_demo_keeps_hardware_off',page.locator('header aside').inner_text()==before and 'DESLIGADOS' in before and slider.locator('..').locator('output').inner_text()=='63')
  check('zero_js_exceptions',not errors,errors)
  check('zero_external_requests_observed',not external,{'hosts':sorted(set(external)),'count':len(external)})
  ctx.close();b.close()
except Exception as e:check('harness_completed',False,repr(e))
finally:
 s.shutdown();t.join(3);s.server_close()
 proof={'schema':'emotion35-r2-visual-layout-subset/1','source':'7a7957f1e59ee0ee7e534aa45eecc6eb1609d9ee','source_blobs':actual,'checks':checks,'passed':sum(checks.values()),'total':len(checks),'notes':notes,'measurements':rows,'scope':'12 representative standalone R2 routes visual and layout/accessibility audit at desktop 1440; 4 at 1024 and 2 at 390; solid-background computed contrast only (no gradient or SVG coverage), no original reference images found, no claim of fidelity, no legacy/BMO/private media, hardware, camera, mic, audio, device, import, stable or install. Explicit demo vs actual controls; no old 35 route/ROI proof replay.'}
 (out/'BIM-EMOTION35-R2-VISUAL-AUDIT.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2),encoding='utf8');print('RESULT',proof['passed'],proof['total'],flush=True)


from pathlib import Path
import os,sys,json,hashlib,threading,functools,http.server,time,math,psutil
sys.dont_write_bytecode=True;D=Path(__file__).parent;plan=json.loads((D/'NETWORK-PREREG.json').read_text());acq=json.loads((D/'ACQUISITION.json').read_text());p=psutil.Process();p.cpu_affinity([p.cpu_affinity()[-1]]);p.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS)
for n,x in acq['files'].items():assert hashlib.file_digest((D/'vendor/mediapipe'/n).open('rb'),'sha256').hexdigest()==x['sha256']
for x in plan['fixtures']:assert hashlib.file_digest((D/x['path']).open('rb'),'sha256').hexdigest()==x['sha256']
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(D)));t=threading.Thread(target=server.serve_forever,daemon=True);t.start();origin=f'http://127.0.0.1:{server.server_port}'
from playwright.sync_api import sync_playwright
blocked=[];errors=[];rows=[];start=time.monotonic()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('EDGE_BINARY',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'),headless=True,args=['--disable-gpu','--disable-background-networking','--disable-features=OptimizationHints,MediaRouter','--no-first-run']);page=browser.new_page();
  def route(r):
   if r.request.url.startswith(origin+'/'):r.continue_()
   else:
    from urllib.parse import urlsplit
    parsed=urlsplit(r.request.url);blocked.append({"scheme":parsed.scheme,"hostname":parsed.hostname,"resourceType":r.request.resource_type,"local_blob":r.request.url.startswith("blob:"+origin+"/")});r.abort()
  page.route('**/*',route);page.on('pageerror',lambda e:errors.append(str(e)[:300]));page.goto(origin+'/index.html',wait_until='load',timeout=30000);page.wait_for_function('window.ready===true',timeout=60000)
  for x in plan['fixtures']:
   a=page.evaluate('(p)=>window.scan(p)','/'+x['path']);b=page.evaluate('(p)=>window.scan(p)','/'+x['path']);same=(a['landmark_count']==b['landmark_count'] and a['blendshape_count']==b['blendshape_count'] and len(a['categories'])==len(b['categories']) and all(c['categoryName']==d['categoryName'] and abs(c['score']-d['score'])<=1e-5 for c,d in zip(a['categories'],b['categories'])));rows.append({'fixture':x,'first':a,'repeat':b,'native_repeat_consistent':same});print(x['id'],a['landmark_count'],a['blendshape_count'],a['result']['status'],same,flush=True)
  page.evaluate('window.model.close()');browser.close()
finally:server.shutdown();server.server_close();t.join(timeout=2)
(D/'NETWORK-RECEIPTS.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False,allow_nan=False));valid=[r for r in rows if r['first']['landmark_count']==478 and r['first']['result']['status']=='ok'];neg=[r for r in rows if r['fixture']['kind']=='nonface_control'];summary={'schema':'emotion-r462-model-proof/1','actual_model_calls':2*len(rows),'fixtures':len(rows),'valid_dev':sum(r['fixture']['phase']=='dev' for r in valid),'valid_holdout':sum(r['fixture']['phase']=='holdout' for r in valid),'controls_abstained':sum(r['first']['landmark_count']==0 and r['first']['result']['status']=='unknown' for r in neg),'controls':len(neg),'repeat_consistent':all(r['native_repeat_consistent'] for r in rows),'external_requests_blocked':len(blocked),'blocked_resource_metadata':blocked,'actual_model_calls':2*len(rows),'page_errors':errors,'no_personal_data':True,'no_subjective_emotion_claim':True,'model_hash':acq['model_sha256'],'sdk':acq['sdk_version'],'receipt_sha':hashlib.file_digest((D/'NETWORK-RECEIPTS.json').open('rb'),'sha256').hexdigest(),'elapsed':time.monotonic()-start};(D/'NETWORK-PROOF.json').write_text(json.dumps(summary,indent=2));print(json.dumps(summary),flush=True)


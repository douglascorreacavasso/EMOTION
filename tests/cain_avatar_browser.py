from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess, sys, json, os, argparse
A=argparse.ArgumentParser();A.add_argument('--edge',action='store_true');A.add_argument('--local-guard',action='store_true');A.add_argument('--proof',required=True);A.add_argument('--web');A.add_argument('--desktop-server');args=A.parse_args()
if args.local_guard:
 import psutil
 q=psutil.Process();q.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS);q.cpu_affinity(q.cpu_affinity()[:1]);ram=psutil.virtual_memory().available/2**30;cpu=psutil.cpu_percent(1);print('guard',ram,cpu,flush=True);assert ram>=10.5 and cpu<55
root=Path(__file__).resolve().parents[1]
web=Path(args.web).resolve() if args.web else root
server_path=Path(args.desktop_server).resolve() if args.desktop_server else root/'desktop/server.cjs'
server=subprocess.Popen(['node','-e',"const S=require(process.argv[1]);const z=S.createServer(process.cwd(),S.createRelay(()=>false));S.listen(z,0,'127.0.0.1').then(()=>console.log(z.address().port));",str(server_path)],cwd=web,stdout=subprocess.PIPE,text=True,creationflags=subprocess.CREATE_NO_WINDOW if sys.platform=='win32' else 0)
origin='http://127.0.0.1:'+server.stdout.readline().strip()
assert origin.split(':')[-1].isdigit()
errors=[];external=[];proofs=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,**({'channel':'msedge'} if args.edge else {}))
  for w,h in [(1366,900),(390,844)]:
   context=browser.new_context(viewport={'width':w,'height':h},service_workers='block',permissions=[])
   page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   def route(x):
    if x.request.url.startswith(origin+'/') or x.request.url.startswith('blob:'):x.continue_()
    else:
     external.append(x.request.url.split('/')[2] if '://' in x.request.url else x.request.url[:40]);x.abort()
   page.route('**/*',route);page.goto(origin+'/lcd.html',wait_until='domcontentloaded');page.locator('#skipLesson').click()
   host=page.evaluate("localStorage.getItem('emotion-lcd-v2')")
   page.locator('#cainAvatarGoal').select_option('expressive');page.locator('#cainAvatarCreate').click()
   page.locator('#cainAvatarStatus').get_by_text('Rosto inedito validado em cinco quadros; catalogado no CAIN.').wait_for(timeout=15000)
   graph='grafo-aprendizado:EMOTION-CAIN-R24-avatar';catalog='emotion-cain-avatar-catalog.v1'
   first=json.loads(page.evaluate("(k)=>localStorage.getItem(k)",catalog))[0]
   assert first['humanInference'] is False and first['proof']['validFrames']==5 and first['nearest']>=.16
   assert page.locator('#display svg').count()==1 and first['recipe']['id'] in page.locator('#identifier').inner_text()
   assert page.evaluate("localStorage.getItem('emotion-lcd-v2')")==host
   page.locator('#cainAvatarLike').click();page.locator('#cainAvatarStatus').get_by_text('Feedback CAIN separado registrado.').wait_for(timeout=15000)
   assert json.loads(page.evaluate("(k)=>localStorage.getItem(k)",graph))['eventos'][0]['sucesso'] is True
   page.reload(wait_until='domcontentloaded');page.locator('#cainAvatarGoal').select_option('expressive');page.locator('#cainAvatarSeed').fill('146')
   page.locator('#cainAvatarCreate').click();page.locator('#cainAvatarStatus').get_by_text('Rosto inedito validado em cinco quadros; catalogado no CAIN.').wait_for(timeout=15000)
   second=json.loads(page.evaluate("(k)=>localStorage.getItem(k)",catalog))[1]
   assert first['style']==second['style'] and first['descriptor']!=second['descriptor']
   page.locator('#cainAvatarDislike').click();page.locator('#cainAvatarStatus').get_by_text('Feedback CAIN separado registrado.').wait_for(timeout=15000)
   page.locator('#rest').click();page.locator('#cainAvatarFallback').check();page.locator('#events [data-event]').first.click()
   page.locator('#cainAvatarStatus').get_by_text('Reacao nativa ja conhecida; Rosto inedito validado em cinco quadros; catalogado no CAIN.').wait_for(timeout=15000)
   assert len(json.loads(page.evaluate("(k)=>localStorage.getItem(k)",catalog)))==3
   host_after=json.loads(page.evaluate("localStorage.getItem('emotion-lcd-v2')"));assert len(host_after['events'])==1 and not host_after['events'][0]['recipe'].startswith('CAIN-')
   assert len(json.loads(page.evaluate("(k)=>localStorage.getItem(k)",graph))['eventos'])==2
   page.screenshot(path=str(Path(args.proof).with_name('QA-EMOTION-CAIN-'+str(w)+'.png')))
   proofs.append({'width':w,'verifiedRecipes':3,'positiveNegative':True,'reopened':True,'nativeFallback':True,'hostPreserved':True})
   context.close()
  browser.close()
 assert not errors and all(x=='me.kis.v2.scr.kaspersky-labs.com' for x in external),(errors,external)
 result={'proofs':proofs,'errors':errors,'externalBlocked':external,'server':'real desktop server.cjs, isolated loopback','humanInference':False}
 Path(args.proof).write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result))
finally:
 server.terminate();server.wait(timeout=15)

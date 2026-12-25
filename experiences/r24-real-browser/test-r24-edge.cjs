'use strict';
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright-core');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const here = __dirname;
const base21 = path.join(here,'../r21-persona-public-contract/source');
const base22 = path.join(here,'../r22-review-session/source');
const out = process.env.EMOTION_PROOF_DIR || path.join(here,'proof-browser');
fs.mkdirSync(out,{recursive:true});
const served = new Map();
function asset(prefix,base,relative){
  served.set(prefix+'/'+relative,fs.readFileSync(path.join(base,relative)));
}
for(const p of ['persona-r21.html','app/persona-r21.css','app/persona-r21.mjs','app/persona-r21-ui.mjs']) asset('/r21',base21,p);
for(const p of ['persona-r22.html','app/persona-r21.css','app/persona-r21.mjs','app/review-session-r22.mjs','app/persona-r22-ui.mjs']) asset('/r22',base22,p);
const payload=(seed,identities=['present','present','absent','ambiguous'])=>{
  const reference=identities.map((identity,i)=>({id:'v1-'+(i+1),sha256:sha(seed+i),time:(i+1)/8,identity,orientation:identity==='present'?'left':'unknown',expression:identity==='present'?'smile':'unknown',gaze:'unknown',target:'not-established',visible_cue:'synthetic shape '+i,object_context:'synthetic geometric test only'}));
  return {schema:'emotion.persona-review-input.v1',fictional:true,authorizedLocal:true,reference,machine:reference.map(r=>({id:r.id,sha256:r.sha256,time:r.time,decision:'abstain',cues:[]}))};
};
const server=http.createServer((req,res)=>{
  const content=served.get(req.url);
  if(!content){res.writeHead(404);res.end('not found');return}
  res.writeHead(200,{'Content-Type':req.url.endsWith('.mjs')?'text/javascript; charset=utf-8':req.url.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(content);
});
(async()=>{
 let browser;
 const checks=[], screenshots=[], requests=[], errors=[];
 const ok = (name)=>{checks.push(name);console.log('PASS '+name)};
 try{
  await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r)});
  const url='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,channel:process.env.EMOTION_BROWSER_CHANNEL||'msedge'});
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:1366,height:768}});
  await context.route('**/*',route=>{const u=route.request().url();requests.push(u.startsWith(url+'/')?'local':'external');return u.startsWith(url+'/') ? route.continue() : route.abort()});
  await context.addInitScript(()=>{const original=File.prototype.text;File.prototype.text=function(){if(this.name!=='stale.json')return original.call(this);window.__staleSettled=false;return new Promise((resolve,reject)=>{window.__releaseStale=()=>original.call(this).then(data=>{resolve(data);window.__staleSettled=true},reject)})}});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  const current=payload('fresh'),old=payload('old',['present']),good=payload('working');
  const E=id=>page.locator('#'+id);
  const fill=async(name,b)=>E('input').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(b))});
  const j=async(id)=>JSON.parse(await E(id).textContent());
  const waitLoaded=async(regex)=>page.waitForFunction(r=>new RegExp(r).test(document.querySelector('#status').textContent),regex);
  const release=async()=>{await page.evaluate(()=>window.__releaseStale());await page.waitForFunction(()=>window.__staleSettled===true);await page.waitForTimeout(150)};
  const stage=async()=>E('stage').click();
  const accept=async()=>{await E('confirmed').check();await E('confirm').click()};
  const snap=async(name)=>{
    const target=path.join(out,name+'.png');
    await page.screenshot({path:target,fullPage:true});
    const b=fs.readFileSync(target);assert.ok(b.length>10000);assert.equal(b.readUInt32BE(16),1366);
    screenshots.push({name:name+'.png',bytes:b.length,sha256:sha(b),width:b.readUInt32BE(16),height:b.readUInt32BE(20)});
  };
  await page.goto(url+'/r21/persona-r21.html');await E('authorized').check();
  await fill('stale.json',old);await E('compare').click();await page.waitForFunction(()=>typeof window.__releaseStale==='function');
  await fill('fresh.json',current);await E('compare').click();await waitLoaded('Comparação local pronta');
  assert.equal((await j('metrics')).contagens.present,2);await release();
  assert.equal((await j('metrics')).contagens.present,1);await E('review').check();await E('draft').click();assert.equal(await E('export').isEnabled(),true);ok('R21 control: old async receipt replaces current, stale export enabled');
  await page.goto(url+'/r22/persona-r22.html');await E('authorized').check();
  await fill('stale.json',old);await E('compare').click();await page.waitForFunction(()=>typeof window.__releaseStale==='function');
  await fill('fresh.json',current);await E('compare').click();await waitLoaded('Comparação pronta');
  const freshMetrics=await j('metrics');
  assert.equal(freshMetrics.proposals.present.abstain,2);assert.equal(freshMetrics.proposals.absent.abstain,1);assert.equal(freshMetrics.proposals.ambiguous.abstain,1);
  await release();assert.deepEqual(await j('metrics'),freshMetrics);assert.equal(await E('rows').locator('tr').count(),4);assert.equal(await E('export').isDisabled(),true);ok('R22: newer file receipt survives older native File.text completion');
  assert.equal(freshMetrics.orientation.knownReference,2);assert.equal(freshMetrics.orientation.automaticPredictions,0);assert.equal(freshMetrics.orientation.accuracy,null);ok('R22: reference direction counted, automatic direction and accuracy absent');
  await E('draft').click();assert.equal(await E('export').isDisabled(),true);assert.match(await E('status').textContent(),/Confirme pelo menos/);ok('R22: review draft denied without explicit row approval');
  await E('auto').click();let automatic=await j('persona');assert.equal(automatic.scope,'automatic-abstention');assert.deepEqual(automatic.confirmedIds,[]);assert.equal(automatic.automaticTraining,false);ok('R22: automatic export remains scoped abstention');
  await E('row').selectOption('v1-1');await stage();assert.equal(await E('confirmed').isChecked(),false);await E('confirm').click();assert.deepEqual(await j('history'),[]);ok('R22: unchecked feedback is not registered');
  await E('confirmed').check();await E('row').selectOption('v1-2');await E('confirm').click();assert.deepEqual(await j('history'),[]);assert.equal(await E('confirmed').isChecked(),false);ok('R22: row change cancels the pending decision and explicit check');
  await E('row').selectOption('v1-1');await stage();await accept();
  await E('draft').click();let reviewed=await j('persona');assert.deepEqual(reviewed.confirmedIds,['v1-1']);assert.equal(reviewed.homologated,false);assert.equal(reviewed.automaticTraining,false);assert.deepEqual(reviewed.comparisonFull,freshMetrics);ok('R22: confirmed original row alone provides editorial draft');
  const downloadPromise=page.waitForEvent('download');await E('export').click();const dl=await downloadPromise;assert.equal(dl.suggestedFilename(),'emotion-review-r22.json');const downloaded=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));assert.deepEqual(downloaded,reviewed);assert.equal(downloaded.bundle_sha256,sha(JSON.stringify(current)));await dl.delete();ok('R22: native download bytes match exact current receipt and displayed draft');
  await snap('01-confirmed-review');
  await E('name').fill('Outro modelo');assert.equal(await E('export').isDisabled(),true);ok('R22: name change disables old export');
  await E('action').selectOption('correct');assert.equal(await E('correction').isEnabled(),true);await E('identity').selectOption('present');await E('orientation').selectOption('right');await stage();await accept();
  let history=await j('history');assert.equal(history.length,2);assert.equal(history[1].previousSequence,1);assert.equal(history[1].disposition,'needs-independent-reannotation');assert.equal(history[1].reference.orientation,'left');assert.equal(history[1].correction.orientation,'right');
  await E('draft').click();assert.equal(await E('export').isDisabled(),true);assert.deepEqual(await j('metrics'),freshMetrics);ok('R22: correction queued, original reference unchanged, previous accept no longer included');
  await snap('02-correction-queue');
  await E('action').selectOption('accept');await E('row').selectOption('v1-2');await stage();await accept();await E('draft').click();
  reviewed=await j('persona');assert.deepEqual(reviewed.confirmedIds,['v1-2']);assert.equal(reviewed.feedback.length,3);ok('R22: different accepted row not contaminated by correction');
  await E('authorized').uncheck();assert.equal(await E('export').isDisabled(),true);assert.equal(await E('metrics').textContent(),'Aguardando.');assert.equal(await E('rows').locator('tr').count(),0);ok('R22: revoke clears visible state and export');
  await E('authorized').check();await fill('stale.json',good);await E('compare').click();await page.waitForFunction(()=>typeof window.__releaseStale==='function');await E('authorized').uncheck();await release();assert.equal(await E('metrics').textContent(),'Aguardando.');assert.equal(await E('export').isDisabled(),true);ok('R22: pending file read cannot restore revoked consent');
  await E('authorized').check();await fill('new.json',good);await E('compare').click();await waitLoaded('Comparação pronta');assert.deepEqual(await j('history'),[]);await E('draft').click();assert.equal(await E('export').isDisabled(),true);ok('R22: fresh source does not reuse prior feedback');
  assert.deepEqual(errors,[]);assert.equal(requests.filter(x=>x==='external').length,0);ok('Actual browser: no page script errors or external runtime requests');
  const proof={schema:'emotion-r24-browser-proof/1',baseR22:'fc41b27905330740866b8272ce70dca4ad3c4107',baseR23:'c1d2b3b68dbfaaa26905665b13e2880d7c447f13',runner:process.platform,os:require('node:os').release(),node:process.version,browser:browser.version(),pass:checks.length,checks,screenshots,requestsLocal:requests.length,scope:'Synthetic receipt UI only, no detector/persona/real-video validation; R23 gate not run again.'};
  fs.writeFileSync(path.join(out,'proof-r24.json'),JSON.stringify(proof,null,2));console.log('EMOTION_R24_PROOF '+JSON.stringify(proof));
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});

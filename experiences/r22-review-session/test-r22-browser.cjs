const fs=require('node:fs'),path=require('node:path');const FILES=Object.fromEntries(['persona-r22.html','app/persona-r21.css','app/persona-r21.mjs','app/review-session-r22.mjs','app/persona-r22-ui.mjs'].map(p=>['/'+p,fs.readFileSync(path.join(__dirname,'source',p),'utf8')]));
const assert=require('node:assert/strict'), {chromium}=require('playwright'), http=require('node:http'), {createHash}=require('node:crypto');
const sha=s=>createHash('sha256').update(s).digest('hex');
const fixture=(seed,identity='present')=>{const r={id:'v1-1',sha256:sha(seed),time:.125,identity,orientation:identity==='present'?'left':'unknown',expression:'unknown',gaze:'unknown',target:'not-established',visible_cue:'abstract synthetic mark',object_context:'empty abstract area'};return {schema:'emotion.persona-review-input.v1',fictional:true,authorizedLocal:true,reference:[r],machine:[{id:r.id,sha256:r.sha256,time:r.time,decision:'abstain',cues:[]}]}}
const server=http.createServer((req,res)=>{const body=FILES[req.url];if(!body){res.writeHead(404);res.end('no');return}res.writeHead(200,{'Content-Type':req.url.endsWith('.mjs')?'text/javascript; charset=utf-8':req.url.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(body)});
(async()=>{
 let browser;
 try{
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r)});
 const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
 const page=await browser.newPage({acceptDownloads:true}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{const t=File.prototype.text;File.prototype.text=function(){if(this.name==='stale.json')return new Promise(resolve=>{window.__releaseStale=()=>resolve(t.call(this))});return t.call(this)}});
 const fill=async(name,b)=>page.locator('#input').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(b))});
 const checks=[];
 await page.goto(url+'/persona-r22.html');await page.locator('#authorized').check();const fresh=fixture('browser-fresh','absent'),old=fixture('browser-old','present');
 await fill('stale.json',old);await page.locator('#compare').click();await page.waitForFunction(()=>typeof window.__releaseStale==='function');
 await fill('fresh.json',fresh);await page.locator('#compare').click();await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('eligiblePresent'));
 await page.evaluate(()=>window.__releaseStale());await page.waitForTimeout(180);let m=JSON.parse(await page.locator('#metrics').textContent());assert.equal(m.proposals.absent.abstain,1);assert.equal(m.proposals.present.abstain,0);checks.push('real browser: stale File.text completion cannot replace current receipt');
 await fill('current.json',old);await page.locator('#compare').click();await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('eligiblePresent'));
 await page.locator('#draft').click();assert(await page.locator('#export').isDisabled());checks.push('real browser: no reviewed export without confirmation');
 await page.locator('#stage').click();await page.locator('#confirm').click();assert.match(await page.locator('#status').textContent(),/Confirmação explícita/);
 await page.locator('#confirmed').check();await page.locator('#confirm').click();await page.locator('#draft').click();let d=JSON.parse(await page.locator('#persona').textContent());assert.deepEqual(d.confirmedIds,['v1-1']);assert.equal(d.automaticTraining,false);checks.push('real browser: explicit accepted row only');
 const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;assert.equal(download.suggestedFilename(),'emotion-review-r22.json');checks.push('real browser: local JSON export triggered');await download.delete();
 await page.locator('#name').fill('Outro modelo');assert(await page.locator('#export').isDisabled());checks.push('real browser: name invalidates draft');
 await page.locator('#action').selectOption('correct');await page.locator('#identity').selectOption('present');await page.locator('#orientation').selectOption('right');await page.locator('#stage').click();await page.locator('#confirmed').check();await page.locator('#confirm').click();await page.locator('#draft').click();assert(await page.locator('#export').isDisabled());checks.push('real browser: correction excluded');
 await page.locator('#authorized').uncheck();assert(await page.locator('#export').isDisabled());assert.equal(await page.locator('#metrics').textContent(),'Aguardando.');checks.push('real browser: revoke clears UI and export');
 assert.deepEqual(errors,[]);checks.push('no page script errors');
 console.log(JSON.stringify({schema:'emotion.r22.browser-proof/1',engine:browser.version(),checks,passed:checks.length,total:checks.length,scope:'real headless Chromium cloud, in-memory loopback, synthetic JSON only; no visual approval or full-app routes'},null,2));
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});

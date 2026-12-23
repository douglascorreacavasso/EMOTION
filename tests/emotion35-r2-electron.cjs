const {app,BrowserWindow,session}=require('electron'),fs=require('fs'),p=require('path'),assert=require('assert/strict');
const root=p.resolve(__dirname,'..'),base=process.env.EMOTION_TEST_ROOT,receipt=process.env.EMOTION_TEST_RECEIPT;
if(!base||!p.isAbsolute(base)||!fs.statSync(base).isDirectory())throw Error('Fixture root missing');
const fixture=fs.mkdtempSync(p.join(base,'emotion-r2-ui-'));for(const k of ['userData','appData','documents','downloads','temp','sessionData','logs']){const d=p.join(fixture,k);fs.mkdirSync(d,{recursive:true});app.setPath(k,d)}
const timeout=setTimeout(()=>{console.error('FAIL watchdog');app.exit(1)},60000);
app.whenReady().then(async()=>{try{
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(d,cb)=>cb({cancel:true}));
 const win=new BrowserWindow({show:false,width:1344,height:756,useContentSize:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
 const errors=[];win.webContents.on('console-message',(_,level,message)=>{if(level===3)errors.push(message)});
 await win.loadFile(p.join(root,'emotion35.html'));
 const run=s=>win.webContents.executeJavaScript(s);const measurements=[];
 for(let i=1;i<=35;i++){await run(`document.querySelector('#routes button[data-route="${i}"]').click()`);assert.equal(await run('location.hash'),'#'+i);const m=await run('({width:innerWidth,height:innerHeight,bodyHeight:document.body.scrollHeight,stageClient:document.getElementById("stage").clientHeight,stageScroll:document.getElementById("stage").scrollHeight})');measurements.push({route:i,...m});fs.writeFileSync(p.join(fixture,String(i).padStart(2,'0')+'.png'),(await win.webContents.capturePage()).toPNG());}
 const home=measurements[0];assert.equal(home.width,1344);assert.equal(home.height,756);assert(home.bodyHeight<=756);assert(home.stageScroll<=home.stageClient+2);
 await run('document.querySelector("#routes button[data-route=\\"2\\"]").click()');const before=await run("document.querySelector('[data-preview]').innerHTML");await run("let e=document.querySelector('input[data-param=eye]');e.value='.22';e.dispatchEvent(new Event('input',{bubbles:true}))");assert.notEqual(before,await run("document.querySelector('[data-preview]').innerHTML"));
 await run('document.querySelector("#routes button[data-route=\\"20\\"]").click()');
 await run("document.querySelector('[data-act=roi-test]').click()");assert.match(await run("document.querySelector('#stage').innerText"),/3\/3 regiões estáveis/);
 await run("document.querySelector('[data-act=roi-abstain]').click()");assert.match(await run("document.querySelector('#stage').innerText"),/2\/3 regiões estáveis/);
 const b64=fs.readFileSync(receipt).toString('base64');await run(`(()=>{let dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob('${b64}'),x=>x.charCodeAt(0))],'analysis.json',{type:'application/json'}));let x=document.querySelector('#rip-evidence');x.files=dt.files;x.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 for(let i=0;i<30;i++){if((await run("document.querySelector('#stage').innerText")).includes('Evidência RIP importada'))break;await new Promise(r=>setTimeout(r,150))};assert.match(await run("document.querySelector('#stage').innerText"),/1 → 3 regiões/);await new Promise(r=>setTimeout(r,350)); fs.writeFileSync(p.join(fixture,'20-evidence.png'),(await win.webContents.capturePage()).toPNG());
 fs.writeFileSync(p.join(fixture,'measurements.json'),JSON.stringify(measurements,null,2));assert.deepEqual(errors,[]);console.log('PASS 35/35 routes 1344x756, home within viewport, 3→2 stable ROI abstention, 1→3 real RIP receipt import. '+fixture);clearTimeout(timeout);app.exit(0);
 }catch(e){console.error(e);clearTimeout(timeout);app.exit(1)}})


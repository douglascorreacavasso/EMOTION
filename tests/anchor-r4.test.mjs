
import {test} from 'node:test';import assert from 'node:assert/strict';import {trackAnchors} from '../app/anchor-tracking.mjs';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import path from 'node:path';
const require=createRequire(import.meta.url),S=require('../desktop/server.cjs');
const scope={confirmed:true,subject:'fictional-screen-only'};
function fixture(dx=0,dy=0,kind='plain'){
 const width=320,height=240,data=new Uint8ClampedArray(width*height*4);
 const r=(x,y,w,h,color)=>{for(let j=y+dy;j<y+dy+h;j++)for(let i=x+dx;i<x+dx+w;i++)if(j>=0&&j<height&&i>=0&&i<width)data.set(color,(j*width+i)*4);};
 for(let i=0;i<width*height;i++)data.set([81,103,67,255],4*i)
 if(kind!=='erase'){r(100,70,100,105,[55,154,146,255]);r(105,75,90,95,[63,139,131,255]);r(115,88,70,52,[199,230,200,255]);r(130,102,6,10,[33,54,42,255]);r(165,102,6,10,[33,54,42,255]);r(145,121,14,6,[33,54,42,255]);r(116,150,12,10,[215,117,119,255]);r(165,150,10,10,[90,184,121,255]);r(139,153,9,8,[234,182,68,255]);}
 if(kind==='duplicate'){const original=data.slice();for(let j=70;j<175;j++)for(let i=100;i<200;i++){const k=(j*width+i)*4;data.set([81,103,67,255],k);for(const offset of [-65,65])data.set(original.subarray(k,k+4),(j*width+i+offset)*4)}}
 return {width,height,data}
}
const anno={body:[100,70,100,105],visor:[115,88,70,52]};
const iou=(a,b)=>{const z=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));return z/(a[2]*a[3]+b[2]*b[3]-z)};
test('annotated visor and separate body with geometry and no promotion',()=>{
 for(const [dx,dy] of [[9,-5],[-8,6],[4,11],[-15,-9]]){
  const r=trackAnchors(fixture(),fixture(dx,dy),anno,scope);
  assert.equal(r.visor.decision,'candidate');assert.equal(r.body.decision,'candidate');
  assert(iou(r.visor.box,[115+dx,88+dy,70,52])>=.65);assert(iou(r.body.box,[100+dx,70+dy,100,105])>=.65);
  assert.equal(Object.values(r.landmarks).filter(x=>x.decision==='geometry').length,3);
  assert(!r.applied&&!r.automaticTraining&&r.humanReviewRequired);
 }
});
test('abstains on absent or ambiguous visor',()=>{for(const k of ['erase','duplicate'])assert.equal(trackAnchors(fixture(),fixture(0,0,k),anno,scope).visor.decision,'abstain');});
test('consent, dimensions and hierarchy required',()=>{const f=fixture();assert.throws(()=>trackAnchors(f,f,anno,{confirmed:false,subject:'fictional-screen-only'}));assert.throws(()=>trackAnchors(f,f,anno,{confirmed:true,subject:'human'}));assert.throws(()=>trackAnchors(f,f,{body:[0,0,20,20],visor:anno.visor},scope));assert.throws(()=>trackAnchors(f,{...f,width:360},anno,scope));assert.equal(trackAnchors(f,f,{visor:anno.visor},scope).body.decision,'abstain')});
test('actual desktop server serves both explicit routes, no private files and no external host',async()=>{const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),server=S.createServer(root,S.createRelay(()=>false));await S.listen(server,0,'127.0.0.1');const base='http://127.0.0.1:'+server.address().port;try{for(const p of ['fictional-anchor.html','fictional-display-review.html','app/anchor-tracking.mjs','app/anchor-tracking-ui.mjs'])assert.equal((await fetch(base+'/'+p)).status,200);for(const p of ['desktop/server.cjs','experiences/bmo-display-observation/detector.py','../server.py','app%5c..%5cserver.py'])assert((await fetch(base+'/'+p)).status===404);assert.equal((await fetch(base+'/api/frame')).status,401);}finally{await new Promise(r=>server.close(r))}});


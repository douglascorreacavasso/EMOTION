import fs from 'node:fs';import {makePatternAnchor,suggestPattern} from '../../app/anchored-pattern-r17.mjs';
const W=320,H=240,base={x:112,y:82,w:84,h:74};const visorRel=[.20,.20,.40,.35];
const truth=t=>({body:[t.x,t.y,t.w,t.h],visor:[t.x+visorRel[0]*t.w,t.y+visorRel[1]*t.h,visorRel[2]*t.w,visorRel[3]*t.h]});
function frame(t,kind='visible'){let data=new Uint8ClampedArray(W*H*4);function col(x,y,r,g,b){if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*4;data.set([r,g,b,255],i)}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=35+((x*7+y*3)%9);col(x,y,v,v+5,v+8)}
 const paint=(b,fn)=>{for(let y=Math.ceil(b[1]);y<b[1]+b[3];y++)for(let x=Math.ceil(b[0]);x<b[0]+b[2];x++){let u=(x-b[0])/b[2],v=(y-b[1])/b[3],c=fn(u,v);col(x,y,...c)}};
 const body=(u,v)=>{let a=70+((Math.floor(u*9)*17+Math.floor(v*7)*29)%100);if(u<.04||v<.04||u>.96||v>.96)a=28;if(v>.68&&u>.18&&u<.28)a=215;if(v>.65&&u>.68&&u<.88)a=45;return [a,a+5,a+9]};
 const face=(u,v)=>{let a=185;if(u<.06||v<.06||u>.94||v>.94)a=35;if(v>.25&&v<.45&&((u>.22&&u<.38)||(u>.63&&u<.77)))a=19;if(v>.61&&v<.76&&u>.35&&u<.70)a=25;return [a,a+5,a+9]};
 const b=truth(t);paint(b.body,body);paint(b.visor,face);
 if(kind==='occluded')paint([b.visor[0]-1,b.visor[1]-1,b.visor[2]+2,b.visor[3]+2],()=>[90,94,98]);
 if(kind==='distractor'){paint([b.visor[0]-12,b.visor[1],b.visor[2],b.visor[3]],face);paint([b.visor[0]+12,b.visor[1],b.visor[2],b.visor[3]],face);paint([b.visor[0]+7,b.visor[1]+1,4,b.visor[3]-2],()=>[70,75,80]);}
 return {width:W,height:H,data}}
function ann(t){let b=truth(t);return ['body','visor'].map(role=>({role,status:'visible',shape:'rect',points:[[b[role][0]/W,b[role][1]/H],[(b[role][0]+b[role][2])/W,(b[role][1]+b[role][3])/H]]}))}
const iou=(a,b)=>{const i=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));return i/(a[2]*a[3]+b[2]*b[3]-i)};
const anchor=makePatternAnchor(frame(base),ann(base)),cases=[{id:'move-1',t:{...base,x:117,y:86}},{id:'move-2',t:{...base,x:123,y:90}},{id:'scale-up',t:{x:123,y:89,w:92.4,h:81.4}},{id:'scale-return',t:{x:129,y:92,w:84,h:74}},{id:'occlusion',t:{...base,x:119,y:86},kind:'occluded'},{id:'similar-distractor',t:{...base,x:115,y:84},kind:'distractor'}];let prev=anchor.boxes,out=[];for(const c of cases){const start=performance.now(),result=suggestPattern(anchor,frame(c.t,c.kind),c.kind?anchor.boxes:prev),ms=performance.now()-start;const row={id:c.id,expected:c.kind?'abstain':'candidate',decision:result.decision,reason:result.reason||null,ms:Math.round(ms*10)/10};if(result.decision==='candidate'){row.iou=Object.fromEntries(['body','visor'].map(k=>[k,iou(result.boxes[k],truth(c.t)[k])]));if(!c.kind)prev=result.boxes}out.push(row)}
let vis=out.slice(0,4),good=vis.filter(x=>x.decision==='candidate'&&x.iou.body>=.60&&x.iou.visor>=.60).length,neg=out.slice(4).filter(x=>x.decision==='candidate').length;const proof={scope:'new authored synthetic motion/scale/occlusion/distractor; manual-only R16 no propagated candidate',rows:out,visiblePairGood:good,visibleCases:4,negativeFalseCandidate:neg,negativeCases:2,gate:good>=3&&neg===0};fs.writeFileSync(new URL('./R17-synthetic-reproduced.json',import.meta.url),JSON.stringify(proof,null,2));console.log(JSON.stringify(proof));


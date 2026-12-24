const BASE21=new URL('./source/app/persona-r21.mjs',import.meta.url),BASE22=new URL('./source/app/review-session-r22.mjs',import.meta.url);
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const R21=await import(BASE21),R22=await import(BASE22);
const {createReviewSession}=R22;
const ok=[],hold=[];
const sha=s=>createHash('sha256').update(s).digest('hex');
const mk=(seed,n=5,family=3)=>{
 const reference=[],machine=[];
 for(let j=0;j<n;j++){
  const v=Number(BigInt('0x'+sha(seed+':'+j).slice(0,12))%1000n),identity=family<3?['present','absent','ambiguous'][family]:['present','present','absent','ambiguous'][v%4];
  const r={id:'v'+(1+(j/6|0))+'-'+(1+j%6),sha256:sha(seed+'-source-'+j),time:j+.125,identity,orientation:identity==='present'?['front','left','right','rear','unknown'][v%5]:'unknown',expression:identity==='present'?['neutral','smile','eyes_closed','mouth_open','unknown'][v%5]:'unknown',gaze:identity==='present'&&v%5===2?'eyes_closed':'unknown',target:'not-established',visible_cue:'synthetic abstract marker '+j,object_context:'synthetic blank region'};
  reference.push(r);machine.push({id:r.id,sha256:r.sha256,time:r.time,decision:v%3===0?'candidate':'abstain',cues:v%3===0?['full_geometry']:[]});
 }
 return {schema:'emotion.persona-review-input.v1',fictional:true,authorizedLocal:true,reference,machine};
};
const file=(bundle,resolve=null)=>{let raw=JSON.stringify(bundle);return {size:Buffer.byteLength(raw),text:resolve??(async()=>raw)}};
const simple=async(b=mk('direct',5,0))=>{let c={authorized:true,file:file(b)};let s=createReviewSession({readContext:()=>c});await s.load();return {b,c,s}};
const directed=async(n,f)=>{await f();ok.push(n)};
const asyncReject=(p)=>assert.rejects(p);
await directed('R21 accepts orientation on absent; R22 rejects',async()=>{const b=mk('contradictory',3,1);b.reference[0].orientation='front';assert.equal(R21.validateBundle(b),b);await asyncReject(simple(b));});
await directed('R21 accepts closed gaze on ambiguous; R22 rejects',async()=>{const b=mk('gaze',3,2);b.reference[0].gaze='eyes_closed';assert.equal(R21.validateBundle(b),b);await asyncReject(simple(b));});
await directed('old async load resolves after swap',async()=>{let resolve;const old=mk('old',3,0),newer=mk('new',3,1),c={authorized:true,file:file(old,()=>new Promise(r=>resolve=r))},s=createReviewSession({readContext:()=>c});const pending=s.load();s.cancel();c.file=file(newer);await s.load();resolve(JSON.stringify(old));await asyncReject(pending);assert.equal(s.snapshot().metrics.proposals.absent.abstain+s.snapshot().metrics.proposals.absent.candidate,3);});
await directed('revocation/reconsent invalidates pending old promise',async()=>{let resolve;const b=mk('old2');const c={authorized:true,file:file(b,()=>new Promise(r=>resolve=r))},s=createReviewSession({readContext:()=>c});const p=s.load();c.authorized=false;s.cancel();c.authorized=true;s.cancel();resolve(JSON.stringify(b));await asyncReject(p);assert.throws(()=>s.snapshot());});
await directed('file swapped without change event is rejected',async()=>{const {s,c}=await simple();c.file=file(mk('other'));assert.throws(()=>s.snapshot());});
await directed('competing loads without event still reject old',async()=>{let r1,r2,i=0;const b=mk('dupe-load'),c={authorized:true,file:file(b,()=>new Promise(r=>{if(i++===0)r1=r;else r2=r}))},s=createReviewSession({readContext:()=>c});const p1=s.load(),p2=s.load();r2(JSON.stringify(b));await p2;r1(JSON.stringify(b));await asyncReject(p1);});
await directed('duplicate scope/source tamper rejects',async()=>{let b=mk('wrong-source');b.machine[1].time+=1;await asyncReject(simple(b));});
await directed('unauthorized fails',async()=>{const b=mk('noauth'),c={authorized:false,file:file(b)},s=createReviewSession({readContext:()=>c});await asyncReject(s.load());});
await directed('no draft of reviewed persona before explicit line accept',async()=>{const {s}=await simple();assert.throws(()=>s.build({mode:'review-proposal'}));});
await directed('stage confirmation is explicit and immutable',async()=>{const {s,b}=await simple();let p=s.stage({id:b.reference[0].id,action:'accept'});p.action='reject';p.reference.identity='absent';assert.throws(()=>s.confirm({confirmed:false}));assert.throws(()=>s.confirm({confirmed:'yes'}));let r=s.confirm({confirmed:true});assert.equal(r.action,'accept');assert.equal(r.reference.identity,'present');assert.throws(()=>s.confirm({confirmed:true}));});
await directed('feedback revisions and dedupe',async()=>{const {s,b}=await simple();let id=b.reference[0].id;s.stage({id,action:'accept'});s.confirm({confirmed:true});assert.throws(()=>s.stage({id,action:'accept'}));s.stage({id,action:'reject'});const r=s.confirm({confirmed:true});assert.equal(r.previousSequence,1);assert.equal(r.sequence,2);assert.throws(()=>s.build({mode:'review-proposal'}));});
await directed('correction queue does not contaminate original measurement',async()=>{const {s,b}=await simple();const before=s.snapshot().metrics;let r=b.reference[0],o=r.orientation==='left'?'right':'left';s.stage({id:r.id,action:'correct',correction:{identity:'present',orientation:o,expression:r.expression,gaze:r.gaze}});const rec=s.confirm({confirmed:true});assert.equal(rec.disposition,'needs-independent-reannotation');assert.deepEqual(s.snapshot().metrics,before);assert.throws(()=>s.build({mode:'review-proposal'}));});
await directed('inconsistent or target-imputed correction rejected',async()=>{const {s,b}=await simple();let id=b.reference[0].id;assert.throws(()=>s.stage({id,action:'correct',correction:{identity:'absent',orientation:'left',expression:'unknown',gaze:'unknown'}}));assert.throws(()=>s.stage({id,action:'correct',correction:{identity:'present',orientation:'left',expression:'neutral',gaze:'unknown',target:'camera'}}));});
await directed('only confirmed original present enters profile, approved absence excluded',async()=>{const b=mk('mix-accepted',5,0);b.reference[4].identity='absent';b.reference[4].orientation=b.reference[4].expression=b.reference[4].gaze='unknown';const {s}=await simple(b);for(let i of [1,4]){s.stage({id:b.reference[i].id,action:'accept'});s.confirm({confirmed:true});}let d=s.build({mode:'review-proposal'});assert.deepEqual(d.confirmedIds,[b.reference[1].id]);assert.deepEqual(d.candidate.identity.evidenceIds,d.confirmedIds);assert(!d.applied&&!d.homologated&&!d.automaticTraining);assert(d.comparisonFull.proposals.absent.candidate+d.comparisonFull.proposals.absent.abstain===1);});
await directed('stale draft invalidated by feedback and source',async()=>{const {s,c,b}=await simple();s.build({mode:'automatic'});s.stage({id:b.reference[0].id,action:'uncertain'});assert.throws(()=>s.exportDraft());s.confirm({confirmed:true});assert.throws(()=>s.exportDraft());s.build({mode:'automatic'});c.authorized=false;assert.throws(()=>s.exportDraft());});
await directed('export and snapshot copies cannot tamper',async()=>{const {s}=await simple();let a=s.build({mode:'automatic'});a.candidate.applied=true;let b=s.snapshot();b.metrics.promotion=true;assert.equal(s.exportDraft().candidate.applied,false);assert.equal(s.snapshot().metrics.promotion,false);});
await directed('oversized decoded payload guards forged file length',async()=>{const b=mk('max'),c={authorized:true,file:{size:10,text:async()=>JSON.stringify(b)+' '.repeat(500001)}},s=createReviewSession({readContext:()=>c});await asyncReject(s.load());});
await directed('confirm after source swap rejected, stale draft gone',async()=>{const {s,c,b}=await simple();s.stage({id:b.reference[0].id,action:'accept'});c.file=file(mk('another'));assert.throws(()=>s.confirm({confirmed:true}));assert.throws(()=>s.exportDraft());});
await directed('no automatic orientation, accuracy undefined with no reference',async()=>{const {s}=await simple(mk('none',4,2));const x=s.snapshot().metrics;assert.equal(x.orientation.knownReference,0);assert.equal(x.orientation.automaticCoverage,null);assert.equal(x.orientation.referenceCoverage,null);assert.equal(x.orientation.accuracy,null);});
await directed('invalid replacement stage cannot leave old pending',async()=>{const {s,b}=await simple();s.stage({id:b.reference[0].id,action:'accept'});assert.throws(()=>s.stage({id:'nonexistent',action:'accept'}));assert.throws(()=>s.confirm({confirmed:true}));});
const holdSeeds=Array.from({length:36},(_,i)=>'r22-holdout-20261224-'+(31000+17*i));
for(let i=0;i<holdSeeds.length;i++){
 const seed=holdSeeds[i],b=mk(seed,1+(i*7)%42,i%4),{s}=await simple(b),m=s.snapshot().metrics;
 let independent={};for(let k of ['present','absent','ambiguous'])independent[k]={candidate:0,abstain:0};
 const mr=new Map(b.machine.map(x=>[x.id,x]));
 for(let r of b.reference)independent[r.identity][mr.get(r.id).decision]++;
 const known=b.reference.filter(x=>x.identity==='present'&&x.orientation!=='unknown').length,eligible=b.reference.filter(x=>x.identity==='present').length;
 assert.deepEqual([m.proposals.present,m.proposals.absent,m.proposals.ambiguous],[independent.present,independent.absent,independent.ambiguous]);
 assert.equal(m.orientation.knownReference,known);assert.equal(m.orientation.eligiblePresent,eligible);
 assert.equal(m.orientation.referenceCoverage,eligible?known/eligible:null);assert.equal(m.orientation.automaticCoverage,known?0:null);assert.equal(m.orientation.accuracy,null);
 const full=JSON.stringify(m);
 const one=b.reference.find(x=>x.identity==='present');
 if(one){s.stage({id:one.id,action:'accept'});s.confirm({confirmed:true});const d=s.build({mode:'review-proposal',name:'Fixture original'});assert.deepEqual(d.confirmedIds,[one.id]);assert.deepEqual(d.candidate.identity.evidenceIds,[one.id]);}
 else assert.throws(()=>s.build({mode:'review-proposal'}));
 assert.equal(JSON.stringify(s.snapshot().metrics),full);assert.equal(m.promotion,false);hold.push({seed,n:b.reference.length,present:eligible,knownOrientation:known,passed:true});
}
console.log(JSON.stringify({schema:'emotion.r22.synthetic-proof/1',directed:{passed:ok.length,checks:ok},holdout:{passed:hold.length,total:hold.length,rows:hold.reduce((a,x)=>a+x.n,0),worlds:hold},scope:'original R21 public sanitized contract; no real video, no identification, no training, no homologation; exact module in Node',node:process.version}));

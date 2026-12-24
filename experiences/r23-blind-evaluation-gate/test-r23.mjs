const GATE=new URL('./evaluation-gate-r23.mjs',import.meta.url);
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const {createEvaluationGate}=await import(GATE);
const sha=s=>createHash('sha256').update(s).digest('hex');
const defaultCriteria={knownIdentityMin:2,knownOrientationMin:1,absentMin:1,ambiguousMin:1,identityCoverageMin:.75,identityCorrectAllMin:.75,falsePresenceMax:0,ambiguousClaimMax:0,orientationCoverageMin:.75,orientationCorrectAllMin:.75};
const model={id:'fixture-declared',model_sha256:sha('model'),implementation_sha256:sha('impl'),parameters_sha256:sha('params')};
function reference(seed,n=8){
 const row=(partition,j)=>{
  const identity=['present','absent','ambiguous','present'][j%4],orientation=identity==='present'?['front','left','right','rear'][j%4]:'unknown';
  const group=seed+'-'+partition+'-original-'+(j%3);
  return {id:partition+'-'+j,sha256:sha(group+'-encode-'+Math.floor(j/3)),originGroup:group,time:j+.2,partition,identity,orientation,target:'not-established'};
 };
 return {studyId:seed,fictional:true,authorizedLocal:true,criteria:{...defaultCriteria},rows:[row('development',0),row('development',1),...Array.from({length:n},(_,j)=>row('holdout',j))]};
}
function prediction(ref,lock,mode='perfect'){
 const rows=ref.rows.filter(r=>r.partition==='holdout').map(r=>{
  const identity=mode==='proposal-only'||r.identity==='ambiguous'?'abstain':r.identity;
  return {id:r.id,sha256:r.sha256,time:r.time,proposal:mode==='proposal-only'||identity!=='abstain'?'candidate':'abstain',identity,orientation:identity==='present'&&r.orientation!=='unknown'?r.orientation:'abstain',target:'not-established'};
 });
 return {schema:'emotion.r23.prediction-envelope/1',hypothesis_sha256:lock,rows};
}
async function prepared(ref=reference('direct'),gate=createEvaluationGate()){const lock=await gate.freezeReference(ref,{confirmedIndependent:true});const h=await gate.freezeHypothesis(model,{confirmed:true});return {ref,gate,lock,h}}
async function completed(ref=reference('direct'),mode='perfect',gate=createEvaluationGate()){const p=await prepared(ref,gate);await p.gate.sealPredictions(prediction(p.ref,p.h.hypothesis_sha256,mode),{confirmed:true});return {...p,result:p.gate.evaluateHoldout({confirmed:true})}}
const checks=[];async function test(n,f){await f();checks.push(n)}
await test('reference and hypothesis require explicit declarations',async()=>{const g=createEvaluationGate(),r=reference('decl');await assert.rejects(g.freezeReference(r));assert.throws(()=>g.holdoutRequests());await g.freezeReference(r,{confirmedIndependent:true});await assert.rejects(g.freezeHypothesis(model));});
await test('same source SHA across splits is rejected',async()=>{const r=reference('ds1');r.rows[2].sha256=r.rows[0].sha256;r.rows[2].originGroup=r.rows[0].originGroup;await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));});
await test('same origin group even reencoded across splits rejects',async()=>{const r=reference('dg1');r.rows[2].originGroup=r.rows[0].originGroup;await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));});
await test('same SHA with multiple groups rejects',async()=>{const r=reference('groups');r.rows[3].sha256=r.rows[2].sha256;await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));});
await test('duplicate frame id and source-time rejects',async()=>{let r=reference('dup');r.rows[3].id=r.rows[2].id;await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));r=reference('dup2');Object.assign(r.rows[3],{sha256:r.rows[2].sha256,originGroup:r.rows[2].originGroup,time:r.rows[2].time});await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));});
await test('indeterminate identity cannot carry orientation or target',async()=>{let r=reference('infer');r.rows[3].orientation='front';await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));r=reference('target');r.rows[2].target='camera';await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));});
await test('criteria require numeric minima and no zero denominator allowed',async()=>{const r=reference('crit');r.criteria.absentMin=0;await assert.rejects(createEvaluationGate().freezeReference(r,{confirmedIndependent:true}));});
await test('only dev labels exposed prior; holdout requests omit labels',async()=>{let r=reference('blind'),g=createEvaluationGate();await g.freezeReference(r,{confirmedIndependent:true});assert(g.developmentView().every(x=>x.partition==='development'));assert.throws(()=>g.holdoutRequests());await g.freezeHypothesis(model,{confirmed:true});assert.throws(()=>g.developmentView());assert(g.holdoutRequests().every(x=>Object.keys(x).sort().join(',')==='id,sha256,time'));});
await test('reference and criteria snapshot immutable during async lock',async()=>{const r=reference('immut'),orig=structuredClone(r),g=createEvaluationGate();const p=g.freezeReference(r,{confirmedIndependent:true});r.rows[2].identity='absent';r.criteria.identityCorrectAllMin=0;await p;const h=await g.freezeHypothesis(model,{confirmed:true});await g.sealPredictions(prediction(orig,h.hypothesis_sha256),{confirmed:true});const z=g.evaluateHoldout({confirmed:true});assert(z.metrics.meetsDeclaredCriteria);assert.equal(z.declaredCriteria.identityCorrectAllMin,.75)});
await test('one hypothesis per cycle / competing lock rejected',async()=>{let r=reference('once'),g=createEvaluationGate();await g.freezeReference(r,{confirmedIndependent:true});let p=g.freezeHypothesis(model,{confirmed:true});await assert.rejects(g.freezeHypothesis({...model,id:'other'},{confirmed:true}));await p;});
await test('wrong model lock, missing or wrong timestamp rejected',async()=>{const {ref,gate,h}=await prepared(reference('wrong'));let p=prediction(ref,'0'.repeat(64));await assert.rejects(gate.sealPredictions(p,{confirmed:true}));p=prediction(ref,h.hypothesis_sha256);p.rows.pop();await assert.rejects(gate.sealPredictions(p,{confirmed:true}));p=prediction(ref,h.hypothesis_sha256);p.rows[0].time+=.01;await assert.rejects(gate.sealPredictions(p,{confirmed:true}));});
await test('without machine positive identity no orientation; invented gaze target reject',async()=>{const {ref,gate,h}=await prepared(reference('direction'));let p=prediction(ref,h.hypothesis_sha256);p.rows[1].orientation='left';await assert.rejects(gate.sealPredictions(p,{confirmed:true}));p=prediction(ref,h.hypothesis_sha256);p.rows[0].target='camera';await assert.rejects(gate.sealPredictions(p,{confirmed:true}));});
await test('prediction snapshot; no replacement or evaluation replay',async()=>{const {ref,gate,h}=await prepared(reference('seal'));let p=prediction(ref,h.hypothesis_sha256);const seal=gate.sealPredictions(p,{confirmed:true});p.rows[0].identity='absent';await seal;assert.throws(()=>gate.holdoutRequests());await assert.rejects(gate.sealPredictions(p,{confirmed:true}));assert.throws(()=>gate.evaluateHoldout());const z=gate.evaluateHoldout({confirmed:true});assert(z.metrics.meetsDeclaredCriteria);assert.throws(()=>gate.evaluateHoldout({confirmed:true}));z.metrics.meetsDeclaredCriteria=false;assert(gate.receiptReadback().metrics.meetsDeclaredCriteria)});
await test('proposal-only R21 adapter cannot claim identity/orientation success',async()=>{const {result:r}=await completed(reference('r21-proposal'),'proposal-only');assert.equal(r.metrics.ratios.presenceProposalCoverage,1);assert.equal(r.metrics.ratios.identityCoverage,0);assert.equal(r.metrics.ratios.orientationCoverage,0);assert.equal(r.metrics.ratios.identityAccuracyCovered,null);assert.equal(r.metrics.ratios.orientationAccuracyCovered,null);assert(!r.metrics.meetsDeclaredCriteria)});
await test('perfect synthetic prediction passes declared criteria, not promotion',async()=>{const {result:r}=await completed(reference('perfect'));assert(r.metrics.meetsDeclaredCriteria);assert.equal(r.metrics.ratios.orientationCorrectAll,1);assert(!r.promoted&&!r.homologated&&!r.automaticTraining&&!r.feedbackApplied)});
await test('known controls missing cannot pass denominator gate',async()=>{const ref=reference('empty-controls');ref.rows.filter(r=>r.partition==='holdout').forEach(r=>{r.identity='ambiguous';r.orientation='unknown'});const {result:r}=await completed(ref);assert.equal(r.metrics.ratios.identityCorrectAll,null);assert.equal(r.metrics.ratios.orientationCorrectAll,null);assert(!r.metrics.criteria.denominators&&!r.metrics.meetsDeclaredCriteria)});
await test('one false presence and ambiguity coverage fail',async()=>{const {ref,gate,h}=await prepared(reference('false'));const p=prediction(ref,h.hypothesis_sha256);for(const idx of [1,2]){p.rows[idx].identity='present';p.rows[idx].proposal='candidate'}await gate.sealPredictions(p,{confirmed:true});const r=gate.evaluateHoldout({confirmed:true});assert(r.metrics.ratios.falsePresenceRate>0&&r.metrics.ratios.ambiguousClaimRate>0);assert(!r.metrics.meetsDeclaredCriteria)});
await test('next cycle cannot reuse exposed SHA or group; fresh accepted',async()=>{const {gate,ref,result}=await completed(reference('cycle'));const next=gate.nextGate();assert.throws(()=>gate.nextGate());let reuse=reference('newstudy');reuse.rows[2].originGroup=ref.rows[2].originGroup;await assert.rejects(next.freezeReference(reuse,{confirmedIndependent:true}));reuse=reference('newstudy2');reuse.rows[2].sha256=ref.rows[2].sha256;await assert.rejects(next.freezeReference(reuse,{confirmedIndependent:true}));const fresh=reference('unique');await next.freezeReference(fresh,{confirmedIndependent:true});assert(result.exposure.originGroups.includes(ref.rows[2].originGroup))});
const worlds=[];
for(let i=0;i<32;i++){
 const ref=reference('gate-holdout-'+(230000+i*37),8+i%13),{gate,h}=await prepared(ref);
 const pred=prediction(ref,h.hypothesis_sha256);
 let independent={known:0,idPred:0,idCorrect:0,absent:0,falsePresent:0,ambig:0,ambigClaim:0,oriKnown:0,oriPred:0,oriCorrect:0};
 const rmap=new Map(ref.rows.map(r=>[r.id,r]));
 for(const p of pred.rows){
  const r=rmap.get(p.id),v=parseInt(sha(ref.studyId+p.id).slice(0,6),16)%5;
  if(v===0){p.identity='abstain';p.orientation='abstain';p.proposal='abstain'}
  if(v===1){p.identity=r.identity==='present'?'absent':'present';p.orientation=p.identity==='present'?'rear':'abstain';p.proposal='candidate'}
  if(r.identity!=='ambiguous'){independent.known++;if(p.identity!=='abstain')independent.idPred++;if(p.identity===r.identity)independent.idCorrect++}
  if(r.identity==='absent'){independent.absent++;if(p.identity==='present')independent.falsePresent++}
  if(r.identity==='ambiguous'){independent.ambig++;if(p.identity!=='abstain')independent.ambigClaim++}
  if(r.identity==='present'&&r.orientation!=='unknown'){independent.oriKnown++;if(p.orientation!=='abstain')independent.oriPred++;if(p.orientation===r.orientation)independent.oriCorrect++}
 }
 await gate.sealPredictions(pred,{confirmed:true});const a=gate.evaluateHoldout({confirmed:true}),m=a.metrics;
 const q=independent;
 assert.deepEqual([m.counts.knownIdentity,m.counts.identityPredKnown,m.counts.identityCorrect,m.counts.absent,m.counts.falsePresence,m.counts.ambiguous,m.counts.ambiguousClaims,m.counts.knownOrientation,m.counts.orientationPredKnown,m.counts.orientationCorrect],[q.known,q.idPred,q.idCorrect,q.absent,q.falsePresent,q.ambig,q.ambigClaim,q.oriKnown,q.oriPred,q.oriCorrect]);
 const expected=q.known>=2&&q.oriKnown>=1&&q.absent>=1&&q.ambig>=1&&q.idPred/q.known>=.75&&q.idCorrect/q.known>=.75&&q.falsePresent===0&&q.ambigClaim===0&&q.oriPred/q.oriKnown>=.75&&q.oriCorrect/q.oriKnown>=.75;
 assert.equal(m.meetsDeclaredCriteria,expected);
 worlds.push({case:ref.studyId,n:pred.rows.length,expectedCriterion:expected,passed:true});
}
console.log(JSON.stringify({schema:'emotion.r23.protocol-proof/1',node:process.version,directed:{passed:checks.length,checks},syntheticScenarios:{passed:worlds.length,total:worlds.length,rows:worlds.reduce((a,x)=>a+x.n,0),worlds},scope:'synthetic deterministic contract tests only; no video recognition, no personality, no automatic learning, no promotion'},null,2));

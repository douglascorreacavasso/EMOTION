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
const positive=[];
for(let i=0;i<8;i++){
 const ref=reference('gate-positive-'+(241000+i*19),16),{gate,h}=await prepared(ref),p=prediction(ref,h.hypothesis_sha256);
 if(i%2===1){let changed=0;for(const q of p.rows){if(q.identity==='present'&&changed<2){q.identity='abstain';q.orientation='abstain';q.proposal='abstain';changed++}}assert.equal(changed,2)}
 await gate.sealPredictions(p,{confirmed:true});const z=gate.evaluateHoldout({confirmed:true});assert(z.metrics.meetsDeclaredCriteria);assert.equal(z.metrics.ratios.orientationCoverage,i%2===1?.75:1);assert(!z.promoted&&!z.homologated);positive.push({case:ref.studyId,n:p.rows.length,orientationCoverage:z.metrics.ratios.orientationCoverage,passed:true});
}
console.log(JSON.stringify({schema:'emotion.r23.positive-control-proof/1',passed:positive.length,total:positive.length,rows:positive.reduce((a,x)=>a+x.n,0),worlds:positive},null,2));

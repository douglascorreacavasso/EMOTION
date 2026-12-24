import{readFileSync,writeFileSync}from'node:fs';
import{createHash}from'node:crypto';
import{performance}from'node:perf_hooks';
import{suggestLCD,iou}from'./prelocalize-r18.mjs';
import{suggestLCD19,confirmDraft19,GUARD}from'./ambiguity-r19.mjs';
import{case19}from'./fixtures-r19.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const pre=JSON.parse(readFileSync('prereg-r19.json')),locks=JSON.parse(readFileSync('prereg-lock-r19.json'));
for(const [f,h] of Object.entries(locks))if(hash(readFileSync(f))!==h)throw Error('Frozen source mismatch');
const SUBJECT='synthetic-fictional-lcd',args={subject:SUBJECT},r=[],start=performance.now();
function evaluate(seed,type,positive){
 const f=case19(seed,type),before=hash(f.frame.data),at=performance.now(),a=suggestLCD(f.frame,args),am=performance.now()-at,bt=performance.now(),b=suggestLCD19(f.frame,args),bm=performance.now()-bt;
 const summarize=(p,ms)=>{const z=positive&&p.decision==='candidate'?{body:iou(p.body,f.truth.body),visor:iou(p.visor,f.truth.visor)}:null;return{decision:p.decision,reason:p.reason??null,guard:p.guard??null,rectangles:p.rectangles??null,iou:z,correct:!!z&&z.body>=pre.gate.min_iou&&z.visor>=pre.gate.min_iou,ms}};
 r.push({seed,type,positive,r18:summarize(a,am),r19:summarize(b,bm),unchanged:before===hash(f.frame.data)});
}
for(const {type,seeds}of pre.positive)for(const seed of seeds)evaluate(seed,type,true);
for(const {type,seeds}of pre.negative)for(const seed of seeds)evaluate(seed,type,false);
function metrics(k){
 const p=r.filter(v=>v.positive),n=r.filter(v=>!v.positive);
 const a=p.filter(v=>v[k].decision==='candidate').length,c=p.filter(v=>v[k].correct).length;
 return{positive:p.length,accepted:a,correct:c,incorrect:a-c,negative:n.length,false_accept:n.filter(v=>v[k].decision==='candidate').length,mean_ms:r.reduce((s,v)=>s+v[k].ms,0)/r.length,max_ms:Math.max(...r.map(v=>v[k].ms))};
}
const A=metrics('r18'),B=metrics('r19'),newVeto=r.filter(v=>!v.positive&&v.r18.decision==='candidate'&&v.r19.guard==='veto').length;
const checks={positive_gate:B.positive===24&&B.correct>=18&&B.incorrect===0,negative_gate:B.negative===16&&B.false_accept===0,guard_has_new_negative_veto:newVeto>=1,no_new_candidates_when_base_abstains:!r.some(v=>v.r18.decision==='abstain'&&v.r19.decision==='candidate'),frames_unchanged:r.every(v=>v.unchanged),new_disjoint_seeds:r.length===40&&new Set(r.map(v=>v.seed)).size===40&&!r.some(v=>pre.calibration.includes(v.seed)||v.seed<1000)};
const f=case19(911,'clean'),s=suggestLCD19(f.frame,args);
checks.confirmation_required=(()=>{try{confirmDraft19(f.frame,s,args);return false}catch{return true}})();
try{checks.confirmed_draft=confirmDraft19(f.frame,s,{...args,confirmed:true}).length===2}catch{checks.confirmed_draft=false}
checks.changed_proposal_refused=(()=>{try{confirmDraft19(f.frame,{...s,body:[0,0,5,5]},{...args,confirmed:true});return false}catch{return true}})();
const rival=case19(912,'two_marks');
checks.cannot_confirm_veto=(()=>{try{confirmDraft19(rival.frame,s,{...args,confirmed:true});return false}catch{return true}})();
const groups=Object.fromEntries([...pre.positive,...pre.negative].map(({type})=>[type,{total:r.filter(v=>v.type===type).length,r18_accept:r.filter(v=>v.type===type&&v.r18.decision==='candidate').length,r19_accept:r.filter(v=>v.type===type&&v.r19.decision==='candidate').length,r19_veto:r.filter(v=>v.type===type&&v.r19.guard==='veto').length}]));
const decision=Object.values(checks).every(Boolean)?'passes_new_synthetic_gate_only':'rejected';
const proof={schema:'emotion.lcd.ambiguity.qa/1',decision,checks,metrics:{r18:A,r19:B,newVeto,groups,elapsed_seconds:(performance.now()-start)/1000,paired_mean_difference_ms:B.mean_ms-A.mean_ms},locks,guard:GUARD,results:r,limits:'Axis-aligned authorial synthetic geometric LCD regions only; no Bimo/video/identity/emotion, no browser or installed application. Difference is full entrypoint time, not isolated guard timing.'};
writeFileSync('proof-r19.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({decision,checks,metrics:proof.metrics}));if(decision==='rejected')process.exitCode=2;

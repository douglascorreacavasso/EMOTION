import{createRequire}from'node:module';
import{readFileSync,writeFileSync}from'node:fs';
import{createHash}from'node:crypto';
import{performance}from'node:perf_hooks';
import{fixture}from'./fixtures-r18.mjs';
import{suggestLCD,confirmDraft,iou,POLICY}from'./prelocalize-r18.mjs';
import{makePatternAnchor}from'./native/app/anchored-pattern-r17.mjs';
const require=createRequire(import.meta.url),native=require('./native/app/vector.js');
const hash=x=>createHash('sha256').update(x).digest('hex');
const locks=JSON.parse(readFileSync('prereg-lock-r18.json'));
for(const [p,h]of Object.entries(locks))if(hash(readFileSync(p))!==h)throw Error('Prereg hash mismatch');
const pre=JSON.parse(readFileSync('prereg-r18.json')),SUB='synthetic-fictional-lcd';
const checks={},results=[],ts=performance.now();let pos=0,accepted=0,correct=0,bad=0,negative=0,negativeAccepted=0,oracle=0,baseErrors=0;
function scoreBase(f){
 let boxes=[];for(const t of pre.baseline.thresholds)try{const v=native.scan(f.frame.data,f.frame.width,f.frame.height,t);boxes.push(...v.parts.map(p=>[p.x,p.y,p.w,p.h]))}catch{baseErrors++}
 return {body:Math.max(0,...boxes.map(b=>iou(b,f.truth.body))),visor:Math.max(0,...boxes.map(b=>iou(b,f.truth.visor)))}
}
function ppm(path,f,boxes=[]){
 const {width:w,height:h,data}=f,buf=Buffer.alloc(w*h*3);
 for(let i=0;i<w*h;i++)buf.set(data.subarray(i*4,i*4+3),i*3);
 function pixel(x,y,color){if(x>=0&&y>=0&&x<w&&y<h)buf.set(color,(y*w+x)*3)}
 for(const {box:[x,y,bw,bh],color} of boxes)for(let off=0;off<2;off++){
  for(let i=x;i<=x+bw;i++){pixel(i,y+off,color);pixel(i,y+bh-off,color)}
  for(let j=y;j<=y+bh;j++){pixel(x+off,j,color);pixel(x+bw-off,j,color)}
 }
 writeFileSync(path,Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),buf]),{flag:'wx'})
}
let sample=null,negativeSample=null;
for(const {family,seeds} of pre.holdout.positives)for(const seed of seeds){
 const f=fixture(seed,family),original=hash(f.frame.data),a=performance.now(),s=suggestLCD(f.frame,{subject:SUB}),candidateMs=performance.now()-a,base=scoreBase(f);
 pos++;let v=null,good=false;
 if(s.decision==='candidate'){
  accepted++;v={body:iou(s.body,f.truth.body),visor:iou(s.visor,f.truth.visor)};good=v.body>=pre.gate.min_iou_body&&v.visor>=pre.gate.min_iou_visor;good?correct++:bad++;
  if(!sample&&good)sample={f,s}
 }
 const oracleGood=base.body>=pre.gate.min_iou_body&&base.visor>=pre.gate.min_iou_visor;if(oracleGood)oracle++;
 results.push({seed,family,positive:true,decision:s.decision,reason:s.reason??null,score:s.score??null,iou:v,correct:good,baseline_oracle:base,baseline_available:oracleGood,candidate_ms:candidateMs,original_unchanged:original===hash(f.frame.data)})
}
for(const {kind,seeds} of pre.holdout.negatives)for(const seed of seeds){
 const f=fixture(seed,seed%2?'lighting':'texture',kind),h=hash(f.frame.data),a=performance.now(),s=suggestLCD(f.frame,{subject:SUB}),candidateMs=performance.now()-a;
 negative++;if(s.decision==='candidate')negativeAccepted++;
 if(kind==='double'&&!negativeSample)negativeSample={f,s};
 results.push({seed,kind,positive:false,decision:s.decision,reason:s.reason??null,alternatives:s.alternatives,candidate_ms:candidateMs,original_unchanged:h===hash(f.frame.data)})
}
checks.positive_gate=pos===24&&correct>=18&&bad===0;
checks.negative_gate=negative===12&&negativeAccepted===0;
checks.frames_unchanged=results.every(x=>x.original_unchanged);
checks.input_limit=(()=>{try{suggestLCD({width:640,height:640,data:new Uint8Array(0)},{subject:SUB});return false}catch{return true}})();
checks.scope_required=(()=>{try{suggestLCD(fixture(17,'color').frame,{subject:'person'});return false}catch{return true}})();
checks.baseline_executed=baseErrors<pos*3;
checks.distinct_predeclared_seeds=new Set(results.map(x=>x.seed)).size===36&&!results.some(r=>pre.calibration_seeds.includes(r.seed));
if(sample){
 const {f,s}=sample;
 checks.explicit_confirmation_required=(()=>{try{confirmDraft(f.frame,s,{subject:SUB});return false}catch{return true}})();
 checks.tampered_proposal_refused=(()=>{try{confirmDraft(f.frame,{...s,body:[1,1,20,20]},{subject:SUB,confirmed:true});return false}catch{return true}})();
 const draft=confirmDraft(f.frame,s,{subject:SUB,confirmed:true});
 try{
  const anchor=makePatternAnchor(f.frame,draft);checks.r17_native_anchor_accepts_confirmed_draft=!!anchor.templates.body&&!!anchor.templates.visor;
 }catch{checks.r17_native_anchor_accepts_confirmed_draft=false}
 ppm('positive-original.ppm',f.frame);ppm('positive-proposal.ppm',f.frame,[{box:s.body,color:[75,255,130]},{box:s.visor,color:[255,223,70]}]);
}
if(negativeSample){ppm('negative-double.ppm',negativeSample.f.frame);checks.ambiguous_competitors_abstained=negativeSample.s.decision==='abstain'&&negativeSample.s.reason==='hipóteses concorrentes'}
const byFamily=Object.fromEntries(pre.holdout.positives.map(({family})=>[family,{correct:results.filter(r=>r.family===family&&r.correct).length,baseline_available:results.filter(r=>r.family===family&&r.baseline_available).length,total:6}]));
const proof={schema:'emotion.lcd.prelocalization.qa/1',decision:Object.values(checks).every(Boolean)?'passes_synthetic_gate_only':'rejected',checks,metrics:{pos,accepted,correct,bad,negative,negativeAccepted,baseline_oracle_available:oracle,baseline_errors:baseErrors,byFamily,max_candidate_ms:Math.max(...results.map(r=>r.candidate_ms)),mean_candidate_ms:results.reduce((a,r)=>a+r.candidate_ms,0)/results.length,elapsed_seconds:(performance.now()-ts)/1000},policy:POLICY,locks,results,limits:'Synthetic axis-aligned three-mark LCD geometry only. Not identity, emotion, real video, human face, 35-screen UI or installation. Baseline oracle availability is not detector.'};
writeFileSync('proof-r18.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({decision:proof.decision,checks,metrics:proof.metrics}));if(proof.decision==='rejected')process.exitCode=2;

/* R23 experimental protocol gate: no detector and no training. */
const HASH=/^[a-f0-9]{64}$/;
const ID=/^[A-Za-z0-9_.-]{1,96}$/;
const IDS=['present','absent','ambiguous'], ORI=['front','left','right','rear','unknown'];
const PRED_ID=['present','absent','abstain'],PRED_ORI=['front','left','right','rear','abstain'];
const fail=m=>{throw Error(m)}, requireThat=(x,m)=>{if(!x)fail(m)},cp=structuredClone;
const canon=x=>JSON.stringify(x);
const hash=async o=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canon(o)))),n=>n.toString(16).padStart(2,'0')).join('');
const ratio=(n,d)=>d?n/d:null;
const fields=['identityCoverageMin','identityCorrectAllMin','falsePresenceMax','ambiguousClaimMax','orientationCoverageMin','orientationCorrectAllMin'];
const counts=['knownIdentityMin','knownOrientationMin','absentMin','ambiguousMin'];
const checkCriteria=x=>{requireThat(x&&fields.every(k=>Number.isFinite(x[k])&&x[k]>=0&&x[k]<=1)&&counts.every(k=>Number.isSafeInteger(x[k])&&x[k]>0),'Critérios numéricos e denominadores mínimos explícitos obrigatórios');return Object.fromEntries([...counts,...fields].map(k=>[k,x[k]]));};
const lower=(x,m)=>x!==null&&x>=m,upper=(x,m)=>x!==null&&x<=m;
function normalizeRefs(input,prior){
 requireThat(input?.fictional===true&&input?.authorizedLocal===true&&ID.test(input.studyId??'')&&Array.isArray(input.rows)&&input.rows.length>0,'Referência ficcional autorizada requerida');
 let seen=new Set,keys=new Set,hashSplit=new Map,groupSplit=new Map,hashGroup=new Map;
 const rows=input.rows.map(r=>{
  requireThat(r&&ID.test(r.id??'')&&HASH.test(r.sha256??'')&&ID.test(r.originGroup??'')&&['development','holdout'].includes(r.partition)&&Number.isFinite(r.time)&&r.time>=0&&IDS.includes(r.identity)&&ORI.includes(r.orientation)&&(r.identity==='present'||r.orientation==='unknown')&&r.target==='not-established','Referência inválida: identidade/orientação/alvo incompatíveis');
  const key=r.sha256+'@'+r.time;requireThat(!seen.has(r.id)&&!keys.has(key),'ID ou fonte/tempo duplicado');seen.add(r.id);keys.add(key);
  for(const [map,k]of [[hashSplit,r.sha256],[groupSplit,r.originGroup]]){requireThat(!map.has(k)||map.get(k)===r.partition,'Vazamento entre desenvolvimento e reserva por SHA/grupo de origem');map.set(k,r.partition)}
  requireThat(!hashGroup.has(r.sha256)||hashGroup.get(r.sha256)===r.originGroup,'Mesmo SHA atribuído a grupos diferentes');hashGroup.set(r.sha256,r.originGroup);
  if(r.partition==='holdout')requireThat(!prior.hashes.has(r.sha256)&&!prior.groups.has(r.originGroup),'Reserva já exposta em rodada anterior');
  return {id:r.id,sha256:r.sha256,originGroup:r.originGroup,time:r.time,partition:r.partition,identity:r.identity,orientation:r.orientation,target:r.target};
 }).sort((a,b)=>a.id.localeCompare(b.id,'en'));
 requireThat(rows.some(r=>r.partition==='development')&&rows.some(r=>r.partition==='holdout'),'Desenvolvimento e reserva obrigatórios');
 return {schema:'emotion.r23.reference-lock/1',studyId:input.studyId,fictional:true,authorizedLocal:true,criteria:checkCriteria(input.criteria),rows};
}
function normalizePreds(pred,refs,hlock){
 requireThat(pred?.schema==='emotion.r23.prediction-envelope/1'&&pred.hypothesis_sha256===hlock&&Array.isArray(pred.rows)&&pred.rows.length===refs.length,'Envelope de hipótese e conjunto exato obrigatórios');
 const remaining=new Map(refs.map(r=>[r.id,r]));
 const rows=pred.rows.map(p=>{
  const r=remaining.get(p?.id);
  requireThat(r&&p.sha256===r.sha256&&p.time===r.time&&['candidate','abstain'].includes(p.proposal)&&PRED_ID.includes(p.identity)&&PRED_ORI.includes(p.orientation)&&p.target==='not-established','Previsão desalinhada, inválida ou alvo inventado');
  requireThat(p.proposal==='candidate'||p.identity==='abstain','Identidade sem proposta');
  requireThat(p.identity==='present'||p.orientation==='abstain','Orientação sem identidade positiva da máquina');
  remaining.delete(p.id);return {id:p.id,sha256:p.sha256,time:p.time,proposal:p.proposal,identity:p.identity,orientation:p.orientation,target:p.target};
 }).sort((a,b)=>a.id.localeCompare(b.id,'en'));
 requireThat(remaining.size===0,'Faltam previsões para reserva');return {schema:pred.schema,hypothesis_sha256:hlock,rows};
}
function score(refs,preds,t){
 const m=new Map(preds.map(p=>[p.id,p]));
 let n={knownIdentity:0,absent:0,ambiguous:0,knownOrientation:0,identityPredKnown:0,identityCorrect:0,falsePresence:0,ambiguousClaims:0,orientationPredKnown:0,orientationCorrect:0,unscoredOrientationClaims:0,present:0,presenceProposals:0};
 let confusion=Object.fromEntries(IDS.map(k=>[k,{present:0,absent:0,abstain:0}]));
 for(const r of refs){const p=m.get(r.id);confusion[r.identity][p.identity]++;
  if(r.identity==='present'){n.present++;if(p.proposal==='candidate')n.presenceProposals++}
  if(r.identity!=='ambiguous'){n.knownIdentity++;if(p.identity!=='abstain')n.identityPredKnown++;if(p.identity===r.identity)n.identityCorrect++}
  if(r.identity==='absent'){n.absent++;if(p.identity==='present')n.falsePresence++}
  if(r.identity==='ambiguous'){n.ambiguous++;if(p.identity!=='abstain')n.ambiguousClaims++}
  if(r.identity==='present'&&r.orientation!=='unknown'){n.knownOrientation++;if(p.orientation!=='abstain')n.orientationPredKnown++;if(p.orientation===r.orientation)n.orientationCorrect++}
  else if(p.orientation!=='abstain')n.unscoredOrientationClaims++;
 }
 const ratios={identityCoverage:ratio(n.identityPredKnown,n.knownIdentity),identityCorrectAll:ratio(n.identityCorrect,n.knownIdentity),identityAccuracyCovered:ratio(n.identityCorrect,n.identityPredKnown),falsePresenceRate:ratio(n.falsePresence,n.absent),ambiguousClaimRate:ratio(n.ambiguousClaims,n.ambiguous),orientationCoverage:ratio(n.orientationPredKnown,n.knownOrientation),orientationCorrectAll:ratio(n.orientationCorrect,n.knownOrientation),orientationAccuracyCovered:ratio(n.orientationCorrect,n.orientationPredKnown),presenceProposalCoverage:ratio(n.presenceProposals,n.present)};
 const criteria={denominators:n.knownIdentity>=t.knownIdentityMin&&n.knownOrientation>=t.knownOrientationMin&&n.absent>=t.absentMin&&n.ambiguous>=t.ambiguousMin,identityCoverage:lower(ratios.identityCoverage,t.identityCoverageMin),identityCorrectAll:lower(ratios.identityCorrectAll,t.identityCorrectAllMin),falsePresence:upper(ratios.falsePresenceRate,t.falsePresenceMax),ambiguousClaims:upper(ratios.ambiguousClaimRate,t.ambiguousClaimMax),orientationCoverage:lower(ratios.orientationCoverage,t.orientationCoverageMin),orientationCorrectAll:lower(ratios.orientationCorrectAll,t.orientationCorrectAllMin)};
 return {counts:n,confusion,ratios,criteria,meetsDeclaredCriteria:Object.values(criteria).every(Boolean),identityProposalIsIdentity:false,eyeTargetEstablished:false};
}
export function createEvaluationGate({priorExposure={sourceHashes:[],originGroups:[]}}={}){
 requireThat(Array.isArray(priorExposure.sourceHashes)&&priorExposure.sourceHashes.every(x=>HASH.test(x))&&Array.isArray(priorExposure.originGroups)&&priorExposure.originGroups.every(x=>ID.test(x)),'Histórico de exposição inválido');
 const prior={hashes:new Set(priorExposure.sourceHashes),groups:new Set(priorExposure.originGroups)};
 let phase='empty',reference=null,rlock=null,hypothesis=null,hlock=null,predictions=null,plock=null,receipt=null,nextIssued=false;
 async function freezeReference(input,{confirmedIndependent=false}={}){
  requireThat(phase==='empty'&&confirmedIndependent===true,'Congelamento independente explícito, uma vez por rodada');
  const r=normalizeRefs(input,prior);phase='lock-reference';
  try{rlock=await hash(r);reference=r;phase='reference-frozen';return {schema:r.schema,studyId:r.studyId,reference_sha256:rlock,criteria:cp(r.criteria),developmentRows:r.rows.filter(a=>a.partition==='development').length,holdoutRows:r.rows.filter(a=>a.partition==='holdout').length,independenceDeclaredNotVerified:true}}catch(e){phase='empty';throw e}
 }
 function developmentView(){requireThat(phase==='reference-frozen','Desenvolvimento disponível apenas antes do congelamento da hipótese');return cp(reference.rows.filter(r=>r.partition==='development'))}
 async function freezeHypothesis(h,{confirmed=false}={}){
  requireThat(phase==='reference-frozen'&&confirmed===true&&ID.test(h?.id??'')&&HASH.test(h.model_sha256??'')&&HASH.test(h.implementation_sha256??'')&&HASH.test(h.parameters_sha256??''),'Hipótese e proveniência explícitas obrigatórias após referência');
  const n={schema:'emotion.r23.hypothesis-lock/1',id:h.id,reference_sha256:rlock,model_sha256:h.model_sha256,implementation_sha256:h.implementation_sha256,parameters_sha256:h.parameters_sha256};
  phase='lock-hypothesis';try{hlock=await hash(n);hypothesis=n;phase='hypothesis-frozen';return {hypothesis_sha256:hlock,declaredDigestsNotRuntimeAttestation:true,...cp(n)}}catch(e){phase='reference-frozen';throw e}
 }
 function holdoutRequests(){requireThat(phase==='hypothesis-frozen','Congele a hipótese antes de solicitar reserva; sem novo acesso após lacre');return cp(reference.rows.filter(r=>r.partition==='holdout').map(({id,sha256,time})=>({id,sha256,time})))}
 async function sealPredictions(input,{confirmed=false}={}){
  requireThat(phase==='hypothesis-frozen'&&confirmed===true,'Lacre único explícito das previsões obrigatório');
  const p=normalizePreds(input,reference.rows.filter(r=>r.partition==='holdout'),hlock);phase='lock-predictions';try{plock=await hash(p);predictions=p;phase='predictions-sealed';return {prediction_sha256:plock,rows:p.rows.length}}catch(e){phase='hypothesis-frozen';throw e}
 }
 function evaluateHoldout({confirmed=false}={}){
  requireThat(phase==='predictions-sealed'&&confirmed===true,'Avaliação única explícita após lacre');
  const measured=score(reference.rows.filter(r=>r.partition==='holdout'),predictions.rows,reference.criteria);
  const exposure={sourceHashes:[...new Set([...prior.hashes,...reference.rows.map(r=>r.sha256)])].sort(),originGroups:[...new Set([...prior.groups,...reference.rows.map(r=>r.originGroup)])].sort()};
  receipt={schema:'emotion.r23.evaluation-receipt/1',studyId:reference.studyId,reference_sha256:rlock,hypothesis_sha256:hlock,prediction_sha256:plock,declaredHypothesis:cp(hypothesis),metrics:measured,declaredCriteria:cp(reference.criteria),exposure,feedbackApplied:false,automaticTraining:false,promoted:false,homologated:false};
  phase='consumed';return cp(receipt);
 }
 function receiptReadback(){requireThat(phase==='consumed','Nenhum recibo final');return cp(receipt)}
 function nextGate(){requireThat(phase==='consumed'&&!nextIssued,'Finalize a avaliação e emita somente uma próxima rodada');nextIssued=true;return createEvaluationGate({priorExposure:receipt.exposure})}
 return {freezeReference,developmentView,freezeHypothesis,holdoutRequests,sealPredictions,evaluateHoldout,receiptReadback,nextGate,get phase(){return phase}};
}

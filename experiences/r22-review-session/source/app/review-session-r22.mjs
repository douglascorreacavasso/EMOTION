/* R22 public experimental review session. R21 source remains unchanged. */
import {compare,profile,validateBundle} from './persona-r21.mjs';
const actions=['accept','reject','uncertain','correct'];
const identities=['present','absent','ambiguous'], orientations=['front','left','right','rear','unknown'], expressions=['neutral','smile','eyes_closed','mouth_open','distress_like','unknown'], gazes=['unknown','eyes_closed'];
const fail=m=>{throw Error(m)}, copy=structuredClone;
const labels=r=>({identity:r.identity,orientation:r.orientation,expression:r.expression,gaze:r.gaze,target:'not-established'});
const ratio=(a,b)=>b?a/b:null;
const validLabels=r=>r&&identities.includes(r.identity)&&orientations.includes(r.orientation)&&expressions.includes(r.expression)&&gazes.includes(r.gaze)&&(!('target'in r)||r.target==='not-established')&&(r.identity==='present'||(r.orientation==='unknown'&&r.expression==='unknown'&&r.gaze==='unknown'));
const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),v=>v.toString(16).padStart(2,'0')).join('');
function metrics(bundle){
 const c=compare(bundle), n=c.counts;
 return {proposals:{present:{candidate:n.candidate_on_present,abstain:n.present-n.candidate_on_present},absent:{candidate:n.candidate_on_absent,abstain:n.absent-n.candidate_on_absent},ambiguous:{candidate:n.candidate_on_ambiguous,abstain:n.ambiguous-n.candidate_on_ambiguous},presenceProposalCoverage:ratio(n.candidate_on_present,n.present),nonPresenceProposalRate:ratio(n.candidate_on_absent+n.candidate_on_ambiguous,n.absent+n.ambiguous),identityAutomaticConfirmed:0,identityAccuracy:null},
  orientation:{eligiblePresent:n.present,knownReference:n.orientation_reference,referenceCoverage:ratio(n.orientation_reference,n.present),automaticPredictions:0,automaticCoverage:ratio(0,n.orientation_reference),accuracy:null,reason:'R21 não prevê orientação automaticamente.'},
  gazeTarget:{knownReference:0,automaticPredictions:0,accuracy:null,reason:'Não há alvos oculares confirmados.'},
  promotion:false};
}
export function createReviewSession({readContext}){
 if(typeof readContext!=='function')fail('Contexto local obrigatório');
 let epoch=0,active=null,staged=null,last=null;
 function cancel(){epoch++;active=null;staged=null;last=null}
 function current(){const c=readContext();if(!c||c.authorized!==true||!c.file||typeof c.file.text!=='function'||!Number.isSafeInteger(c.file.size)||c.file.size<=0||c.file.size>500000)fail('Arquivo local autorizado (até 500 kB) obrigatório.');return c.file;}
 function live(t,file){if(t!==epoch||current()!==file)fail('Sessão desatualizada: compare novamente.')}
 function state(){if(!active)fail('Compare o recibo primeiro.');try{live(active.epoch,active.file)}catch(e){cancel();throw e}return active}
 function resetDraft(){last=null}
 function snapshot(){
  const a=state(),c=compare(a.bundle);
  return copy({digest:a.hash,metrics:a.metrics,rows:c.rows,reference:a.bundle.reference.map(({id,sha256,time,identity,orientation,expression,gaze,target})=>({id,sha256,time,identity,orientation,expression,gaze,target})),feedback:a.history,pending:staged?.record??null,canExport:!!last&&!staged});
 }
 async function load(){
  cancel();const t=epoch,file=current();
  const raw=await file.text();live(t,file);
  if(typeof raw!=='string'||new TextEncoder().encode(raw).length>500000)fail('Recibo excede limite.');
  const parsed=validateBundle(JSON.parse(raw));if(parsed.reference.some(r=>!validLabels(r)))fail('Orientação/olhar/expressão sem identidade confirmada.');
  const hash=await digest(raw);live(t,file);
  const bundle=copy(parsed);
  active={file,epoch:t,hash,bundle,metrics:metrics(bundle),history:[]};return snapshot();
 }
 function stage({id,action,correction}){
  const a=state();staged=null;const r=a.bundle.reference.find(x=>x.id===id);if(!r||!actions.includes(action))fail('Feedback inválido.');
  if(action==='correct'?!validLabels(correction):correction!=null)fail('Correção editorial inválida.');
  const after=action==='correct'?labels(correction):null,before=labels(r);
  if(after&&JSON.stringify(after)===JSON.stringify(before))fail('Correção idêntica; use confirmar.');
  const prior=a.history.filter(x=>x.id===id).at(-1);
  const record={id,source_sha256:r.sha256,time:r.time,bundle_sha256:a.hash,action,reference:before,correction:after,machineDecision:a.bundle.machine.find(x=>x.id===id).decision,previousSequence:prior?.sequence??null,source:'explicit-analyst-feedback',disposition:action==='accept'?'reference-confirmed':action==='correct'?'needs-independent-reannotation':'excluded',automaticTraining:false,promoted:false};
  if(prior?.action===action&&JSON.stringify(prior.correction)===JSON.stringify(after))fail('Feedback já registrado.');
  staged={epoch:a.epoch,record};return copy(record);
 }
 function confirm({confirmed=false}={}){
  const a=state();if(!confirmed||confirmed!==true||!staged||staged.epoch!==a.epoch)fail('Confirmação explícita da linha necessária.');
  const record={...staged.record,sequence:a.history.length+1};a.history.push(record);staged=null;resetDraft();return copy(record);
 }
 function cancelFeedback(){staged=null}
 function build({mode='automatic',name}={}){
  const a=state();if(!['automatic','review-proposal'].includes(mode))fail('Modo inválido.');
  if(staged)fail('Confirme ou descarte o feedback pendente antes de exportar.');
  let refs=a.bundle.reference,subset=a.bundle,confirmedIds=[];
  if(mode==='review-proposal'){
   const latest=new Map(a.history.map(x=>[x.id,x]));
   refs=refs.filter(r=>r.identity==='present'&&latest.get(r.id)?.action==='accept');
   if(!refs.length)fail('Confirme pelo menos uma anotação independente de presença.');
   confirmedIds=refs.map(r=>r.id);
   const ids=new Set(confirmedIds);subset={...a.bundle,reference:refs,machine:a.bundle.machine.filter(r=>ids.has(r.id))};
  }
  const candidate=profile(subset,{mode,name,confirmedAnalyst:mode==='review-proposal'});
  last={schema:'emotion.review-session-r22/1',bundle_sha256:a.hash,comparisonFull:copy(a.metrics),feedback:copy(a.history),scope:mode==='review-proposal'?'only-confirmed-original-present-references':'automatic-abstention',confirmedIds,candidate,homologated:false,automaticTraining:false,applied:false};
  return copy(last);
 }
 function exportDraft(){state();if(staged||!last)fail('Gere um rascunho atual após revisar.');return copy(last)}
 return {load,cancel,snapshot,stage,confirm,cancelFeedback,build,exportDraft,resetDraft};
}

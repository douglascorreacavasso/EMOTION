import {createReviewSession} from './review-session-r22.mjs';
const $=id=>document.getElementById(id),say=t=>$('status').textContent=t;
const ctrl=createReviewSession({readContext:()=>({authorized:$('authorized').checked,file:$('input').files[0]})});
let generation=0;
function invalidateDraft(){ctrl.resetDraft();$('export').disabled=true;$('persona').textContent='Nenhuma persona atual.'}
function clear(){generation++;ctrl.cancel();$('rows').replaceChildren();$('row').replaceChildren();$('metrics').textContent='Aguardando.';$('history').textContent='Nenhum.';$('pending').textContent='Nenhum.';$('confirmed').checked=false;invalidateDraft()}
$('authorized').onchange=clear;$('input').onchange=clear;$('name').oninput=invalidateDraft;
function discardPending(){ctrl.cancelFeedback();$('pending').textContent='Nenhum.';$('confirmed').checked=false;invalidateDraft()}
$('action').onchange=()=>{discardPending();$('correction').disabled=$('action').value!=='correct'};
for(const id of ['row','identity','orientation','expression','gaze'])$(id).onchange=discardPending;
function render(s){$('metrics').textContent=JSON.stringify(s.metrics,null,2);$('rows').replaceChildren();$('row').replaceChildren();
 for(const r of s.rows){const tr=document.createElement('tr');for(const v of [r.id+' @ '+r.time,r.referenceIdentity,r.machineDecision,r.referenceOrientation,r.referenceExpression,r.referenceGaze+' / '+r.target]){const td=document.createElement('td');td.textContent=v;tr.append(td)}$('rows').append(tr);const o=document.createElement('option');o.value=r.id;o.textContent=r.id+' @ '+r.time;$('row').append(o)}
 $('history').textContent=JSON.stringify(s.feedback,null,2);}
$('compare').onclick=async()=>{clear();const g=generation;try{const s=await ctrl.load();if(g!==generation)return;render(s);say('Comparação pronta; confirme feedback por quadro.')}catch(e){if(g!==generation)return;say(e.message)}};
$('stage').onclick=()=>{try{const action=$('action').value;const correction=action==='correct'?{identity:$('identity').value,orientation:$('orientation').value,expression:$('expression').value,gaze:$('gaze').value}:undefined;const p=ctrl.stage({id:$('row').value,action,correction});$('pending').textContent=JSON.stringify(p,null,2);$('confirmed').checked=false;$('export').disabled=true;say('Ainda não registrado; confira fonte e linha.')}catch(e){discardPending();say(e.message)}};
$('confirm').onclick=()=>{try{ctrl.confirm({confirmed:$('confirmed').checked});$('history').textContent=JSON.stringify(ctrl.snapshot().feedback,null,2);$('pending').textContent='Nenhum.';$('confirmed').checked=false;invalidateDraft();say('Feedback explícito registrado; sem treino.')}catch(e){say(e.message)}};
$('cancelFeedback').onclick=discardPending;
function build(mode){try{const d=ctrl.build({mode,name:$('name').value});$('persona').textContent=JSON.stringify(d,null,2);$('export').disabled=false;say('Rascunho local não homologado.')}catch(e){invalidateDraft();say(e.message)}}
$('auto').onclick=()=>build('automatic');$('draft').onclick=()=>build('review-proposal');
$('export').onclick=()=>{try{const d=ctrl.exportDraft();const u=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='emotion-review-r22.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){invalidateDraft();say(e.message)}};

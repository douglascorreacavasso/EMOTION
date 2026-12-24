const BASE_UI21=new URL('./source/app/persona-r21-ui.mjs',import.meta.url),BASE_UI22=new URL('./source/app/persona-r22-ui.mjs',import.meta.url);
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
const fixtures=(seed,identity='present')=>{const r={id:'v1-1',sha256:sha(seed),time:.125,identity,orientation:identity==='present'?'left':'unknown',expression:'unknown',gaze:'unknown',target:'not-established',visible_cue:'abstract synthetic mark',object_context:'empty abstract area'};return {schema:'emotion.persona-review-input.v1',fictional:true,authorizedLocal:true,reference:[r],machine:[{id:r.id,sha256:r.sha256,time:r.time,decision:'abstain',cues:[]}]}}
class El {constructor(tag){this.tag=tag;this.children=[];this.checked=false;this.value='';this.textContent='';this.disabled=false;this.files=[]}replaceChildren(){this.children=[];if(this.tag==='select')this.value=''}append(x){if(this.tag==='select'&&!this.children.length)this.value=x.value;this.children.push(x)}click(){this.clicked=true;return this.onclick?.()}}
function dom(){
 const els={}, names=['authorized','input','name','compare','status','metrics','rows','row','action','correction','identity','orientation','expression','gaze','stage','pending','confirmed','confirm','cancelFeedback','history','auto','draft','export','persona','review'];
 for(const n of names)els[n]=new El(n==='row'?'select':n);
 Object.assign(els.name,{value:'Fixture abstracta'});els.authorized.checked=true;els.action.value='accept';
 const createdEntries=[];
 const document={getElementById:id=>els[id],createElement:tag=>{const e=new El(tag);createdEntries.push(e);return e}};
 return {els,document,created:createdEntries};
}
const file=(b,wait)=>{let raw=JSON.stringify(b);return {size:Buffer.byteLength(raw),text:wait??(async()=>raw)}};
const old=fixtures('ui-old-seed'),fresh=fixtures('ui-new-seed','absent');
let base=dom();globalThis.document=base.document;await import(BASE_UI21);
let resolve;base.els.input.files=[file(old,()=>new Promise(r=>resolve=r))];const oldWork=base.els.compare.onclick();base.els.input.files=[file(fresh)];base.els.input.onchange();resolve(JSON.stringify(old));await oldWork;base.els.review.checked=true;base.els.draft.onclick();
assert.equal(JSON.parse(base.els.metrics.textContent).contagens.present,1);assert.equal(base.els.export.disabled,false);assert.equal(JSON.parse(base.els.persona.textContent).identity.status,'proposta-revisada-por-analista');
let cand=dom();globalThis.document=cand.document;await import(BASE_UI22);
const checks=[];
let resolve2;cand.els.input.files=[file(old,()=>new Promise(r=>resolve2=r))];const old2=cand.els.compare.onclick();cand.els.input.files=[file(fresh)];cand.els.input.onchange();await cand.els.compare.onclick();resolve2(JSON.stringify(old));await old2;
assert.equal(JSON.parse(cand.els.metrics.textContent).proposals.absent.abstain,1);assert.equal(cand.els.export.disabled,true);checks.push('stale source UI old load cannot overwrite current');
cand.els.input.files=[file(old)];cand.els.input.onchange();await cand.els.compare.onclick();
cand.els.draft.onclick();assert.equal(cand.els.export.disabled,true);assert.match(cand.els.status.textContent,/Confirme pelo menos/);checks.push('reviewed draft requires per-line accept');
cand.els.row.value='v1-1';cand.els.action.value='accept';cand.els.stage.onclick();assert.equal(cand.els.confirmed.checked,false);cand.els.confirm.onclick();assert.equal(cand.els.history.textContent,'[]');checks.push('unchecked pending cannot commit');
cand.els.confirmed.checked=true;cand.els.row.onchange();cand.els.confirm.onclick();assert.equal(cand.els.history.textContent,'[]');checks.push('row/form change invalidates previously staged feedback');cand.els.stage.onclick();cand.els.confirmed.checked=true;cand.els.confirm.onclick();assert.equal(JSON.parse(cand.els.history.textContent)[0].action,'accept');cand.els.draft.onclick();const doc=JSON.parse(cand.els.persona.textContent);assert.deepEqual(doc.confirmedIds,['v1-1']);assert.equal(doc.homologated,false);assert.equal(cand.els.export.disabled,false);checks.push('confirmed original row can form scoped proposal');
cand.els.name.value='Alterado';cand.els.name.oninput();assert.equal(cand.els.export.disabled,true);checks.push('name change invalidates old draft');
cand.els.auto.onclick();assert.equal(cand.els.export.disabled,false);cand.els.authorized.checked=false;cand.els.authorized.onchange();assert.equal(cand.els.export.disabled,true);assert.equal(cand.els.metrics.textContent,'Aguardando.');checks.push('consent revocation clears display and draft');
cand.els.authorized.checked=true;cand.els.authorized.onchange();await cand.els.compare.onclick();
cand.els.row.value='v1-1';cand.els.action.value='correct';cand.els.action.onchange();assert.equal(cand.els.correction.disabled,false);Object.assign(cand.els.identity,{value:'present'});cand.els.orientation.value='right';cand.els.expression.value='unknown';cand.els.gaze.value='unknown';cand.els.stage.onclick();cand.els.confirmed.checked=true;cand.els.confirm.onclick();assert.equal(JSON.parse(cand.els.history.textContent)[0].disposition,'needs-independent-reannotation');cand.els.draft.onclick();assert.equal(cand.els.export.disabled,true);checks.push('correction queue excluded from reviewed proposal');
console.log(JSON.stringify({schema:'emotion.r22.ui-fixture/1',baseline:'R21 old asynchronous read reproduced after source change, present proposal generated and export enabled',candidate:{passed:checks.length,total:checks.length,checks},scope:'Node DOM fixture invoking actual UI event handlers; not browser'},null,2));

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compare,profile,validateBundle,refineDraft} from './source/app/persona-r21.mjs';
const data={schema:'emotion.persona-review-input.v1',fictional:true,authorizedLocal:true,reference:[
{id:'v1-1',sha256:'1'.repeat(64),time:1,identity:'present',orientation:'front',expression:'smile',gaze:'unknown',target:'not-established',visible_cue:'fixture abstract graphic',object_context:'fixture region'},
{id:'v2-1',sha256:'2'.repeat(64),time:1,identity:'present',orientation:'left',expression:'smile',gaze:'unknown',target:'not-established',visible_cue:'fixture abstract mark',object_context:'fixture empty region'},
{id:'v3-1',sha256:'3'.repeat(64),time:1,identity:'ambiguous',orientation:'unknown',expression:'unknown',gaze:'unknown',target:'not-established',visible_cue:'fixture unclear',object_context:'fixture unknown'}
],machine:[
{id:'v1-1',sha256:'1'.repeat(64),time:1,decision:'candidate',cues:['full_geometry']},
{id:'v2-1',sha256:'2'.repeat(64),time:1,decision:'abstain',cues:[]},
{id:'v3-1',sha256:'3'.repeat(64),time:1,decision:'abstain',cues:[]}
]};
let checks=[];const test=(n,f)=>{f();checks.push(n)};
const c=compare(data),a=profile(data),d=profile(data,{name:'Fixture abstracta',mode:'review-proposal',confirmedAnalyst:true});
test('source valid',()=>assert.equal(validateBundle(data),data));
test('compare aggregate',()=>{assert.equal(c.counts.present,2);assert.equal(c.counts.candidate_on_present,1);assert.equal(c.counts.candidate_on_ambiguous,0)});
test('automatic abstains',()=>{assert.equal(a.identity.status,'abstain');assert.equal(a.observations.length,0);assert.equal(a.ego.firstPerson.length,0)});
test('explicit analyst consent',()=>assert.throws(()=>profile(data,{mode:'review-proposal'})));
test('public generic claims are grounded',()=>{assert.equal(d.observations.length,2);assert(d.observations.every(x=>x.evidenceIds.every(id=>['v1-1','v2-1'].includes(id))));assert(d.validation.technicalPass&&!d.validation.homologated)});
test('no target asserted',()=>assert(d.orientation.every(x=>x.target==='not-established')));
test('observable only',()=>assert(d.expressions.every(x=>x.observableOnly&&x.emotion==='interpretacao-nao-confirmada')));
test('name editable & invalid rejected',()=>{assert.equal(d.name,'Fixture abstracta');assert.throws(()=>profile(data,{name:'<script>'}))});
test('forged source mismatch rejected',()=>{let z=structuredClone(data);z.machine[0].sha256='a'.repeat(64);assert.throws(()=>validateBundle(z))});
test('identity/target invented rejected',()=>{let z=structuredClone(data);z.reference[2].expression='smile';assert.throws(()=>validateBundle(z));z=structuredClone(data);z.reference[0].target='camera';assert.throws(()=>validateBundle(z))});
test('reject missing consent',()=>assert.throws(()=>validateBundle({...data,authorizedLocal:false})));
test('no unsupported training/approval',()=>{assert.equal(d.datasets.crossed,false);assert.equal(d.automaticTraining,false);assert.equal(d.applied,false);assert.equal(d.machineLearningPromoted,false)});
test('unsupported editorial claim removed on loop',()=>{let z=structuredClone(d);z.observations.push({claim:'unsupported',evidenceIds:['z'],kind:'observacao'});z.orientation.push({id:'v1-1',target:'invented'});z.applied=true;const v=refineDraft(z,data.reference);assert.equal(v.iterations.length,2);assert(v.technicalPass&&!v.homologated);assert.equal(z.applied,false)});
const receipt={schema:'emotion.r21.public-variant.synthetic/1',checks,passed:checks.length,total:checks.length,fixtures:'abstract synthetic no media no identity',private_R21_exact_variant:false,technical_scope:'contracts only; no browser or autonomous performance claim'};
fs.writeFileSync(new URL('./synthetic-proof.json',import.meta.url),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));

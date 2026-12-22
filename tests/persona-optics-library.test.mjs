import {test} from 'node:test';
import A from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from '../app/persona-core.mjs';
import {parseOpticalEvidence} from '../app/persona-optics.mjs';
const wire=readFileSync(new URL('../evidence/bimo-optics-v11/observacoes-bimo.json',import.meta.url),'utf8');
const pin='fde04b75be9d1fcd76291b58fe4efcfc74a8f5750356df5b9a7a1e3a9dc7ed41';
const grant=(s,exp)=>C.addSource(s,{label:'Autoria fictícia',text:'Fixture de desenho geométrico.',authorized:true,display:true,train:false,export:exp});
test('três motores, hash, dedupe, biblioteca isolada e autorização explícita',async()=>{
 const s=C.fixture(),id=C.project(s).id,g=grant(s,true),e=await parseOpticalEvidence(wire,pin);
 A.deepEqual(e.body.engines.map(e=>[e.id,e.executed]),[['OTA',true],['OCROTA',true],['VOTRA',true]]);
 A.equal((await C.attachOpticalEvidence(s,wire,g.id,pin)).added,true);
 A.equal((await C.attachOpticalEvidence(s,wire,g.id,pin)).added,false);
 A.equal((await parseOpticalEvidence(await C.exportOpticalEvidence(s,C.opticalLibrary(s)[0].id),pin)).sha256,pin);
 C.addProject(s,{name:'Outro personagem fictício'}); A.equal(C.opticalLibrary(s).length,0);
 await A.rejects(C.attachOpticalEvidence(s,wire,g.id,pin),/fonte autorizada/);
 C.selectProject(s,id);A.equal(C.opticalLibrary(s).length,1);
 await A.rejects(C.attachOpticalEvidence(s,wire,g.id,'0'.repeat(64)),/expected-hash/);
});
test('prévia, abstenção, reversão e revogação da variação bidimensional',async()=>{
 const s=C.fixture(),g=grant(s,false);await C.attachOpticalEvidence(s,wire,g.id);
 const q=C.opticalLibrary(s)[0],opts={evidenceId:q.id,neutralFrame:15,targetFrame:8,channel:'blinkL',scale:.5};
 A.throws(()=>C.previewOpticalRig(s,{...opts,targetFrame:12}),/não tem contorno/);
 const draft=C.previewOpticalRig(s,opts);
 A.ok(draft.after>draft.before);A.equal(C.project(s).rig,undefined);
 A.throws(()=>C.confirmOpticalRig(s,{...draft,after:1}),/desatualizada/);
 C.confirmOpticalRig(s,draft);A.equal(C.project(s).rig.channels.blinkL.raw,draft.after);
 await A.rejects(C.exportOpticalEvidence(s,q.id),/não autorizou/);
 A.throws(()=>C.exportVisual(s),/óptico ativo/);
 C.rollbackOpticalRig(s);A.equal(C.project(s).rig.channels.blinkL.raw,0);
 C.confirmOpticalRig(s,C.previewOpticalRig(s,opts));C.revokeSource(s,g.id);
 A.equal(C.opticalLibrary(s).length,0);A.equal(C.project(s).rig.channels.blinkL.raw,0);
 A.ok(!C.graph(s).nodes.some(n=>n.type==='optical'));
});


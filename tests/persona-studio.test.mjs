import {readFileSync} from 'node:fs';
import * as N from '../app/persona-robo-observation.mjs';
import {test} from 'node:test';
import A from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as C from '../app/persona-core.mjs';
import * as W from '../app/persona-world.mjs';
import * as R from '../app/persona-rig.mjs';
import {references} from '../app/persona-references.mjs';
const require=createRequire(import.meta.url);
globalThis.LCD=require('../app/lcd.js');
globalThis.EmotionLink=require('../app/integration.js');
const grant=(x,scope=false)=>C.addSource(x,{label:'Autoria fictícia',text:'Texto próprio da fixture, não é fala de pessoa.',authorized:true,display:true,train:false,export:scope});

test('fusão: confirma conflitos, dedupe, troca, permanência da base e rollback',()=>{
 const st=C.fixture(),p=C.project(st),initial=p.activeVersion, src=grant(st,true), origin=p.versions[0].color;
 let pending=C.previewFusion(st,{sourceId:src.id,proposal:{color:'#80decb',traits:['fala em frases curtas','usa legenda']}});
 A.equal(pending.canCommit,false);A.throws(()=>C.commitFusion(st,pending),/conflitos/);
 pending=C.previewFusion(st,{sourceId:src.id,proposal:{color:'#80decb',traits:['fala em frases curtas','usa legenda']},choices:{color:'fragment'}});
 A.deepEqual(pending.result.traits,['fala em frases curtas','convida a explorar','usa legenda']);
 const v=C.commitFusion(st,pending);A.equal(v.color,'#80decb');A.equal(p.versions[0].color,origin);
 pending=C.previewFusion(st,{sourceId:src.id,proposal:{traits:['só um traço']},replaceTraits:true});
 A.deepEqual(C.commitFusion(st,pending).traits,['só um traço']);
 A.equal(C.rollback(st,initial).color,origin);
});
test('autorização separada: marcação, revogação limpa texto, proíbe derivados e rollback',()=>{
 const st=C.fixture(),p=C.project(st),base=p.activeVersion,src=grant(st);
 A.throws(()=>C.addSource(st,{authorized:false,display:true,train:false}),/finalidade/);
 C.addObservation(st,{sourceId:src.id,kind:'gesto',startMs:10,endMs:100,note:'Abertura geométrica na cena.'});
 A.throws(()=>C.addObservation(st,{sourceId:src.id,kind:'roteiro',startMs:22,endMs:3,note:'inválido'}),/intervalo/);
 const merged=C.commitFusion(st,C.previewFusion(st,{sourceId:src.id,proposal:{traits:['curioso na cena fictícia']}}));
 A.throws(()=>C.exportVisual(st),/autorização de exportação/);
 A.equal(C.revokeSource(st,src.id).removedVersions,1);A.equal(p.activeVersion,base);A.equal(p.observations.length,0);
 A.throws(()=>C.rollback(st,merged.id),/indisponível/);A.ok(!JSON.stringify(st).includes(src.text));
 A.ok(!JSON.stringify(C.graph(st)).includes(src.id));
});
test('import declarativo e export EMO-LINK reais; nunca texto, vídeo nem hardware',()=>{
 const st=C.fixture(),src=grant(st,true),p=C.project(st);
 A.throws(()=>C.importDeclaredPersona(st,JSON.stringify({schema:'emotion.declared-persona.v1',profile:{voiceprint:'x'}}),src.id),/fora do contrato/);
 C.importDeclaredPersona(st,JSON.stringify({schema:'emotion.declared-persona.v1',profile:{label:'Bimo original',color:'#123456',tempo:'lento',traits:['recebe roteiro visual']}}),src.id);
 A.throws(()=>C.exportVisual(st),/prévia/);C.cancelFusion(st);
 const r=C.chatReply(st,'NÃO GUARDAR TEXTO DE ENTRADA');
 A.equal(r.synthetic,true);A.ok(!JSON.stringify(st).includes('NÃO GUARDAR'));
 const frame=EmotionLink.decode(C.exportVisual(st));
 A.equal(frame.type,'frame');A.equal(frame.payload.recipe.name,'Avatar fictício');
 A.ok(!JSON.stringify(frame).includes(src.text));
 A.equal(p.versions.length,1);
});
test('mundo é somente contrato: pedido, replay, limites, proveniência não verificada e sem simular',()=>{
 const x=W.buildWorldRequest({seed:52,maxSteps:8,timeLimitMs:2500});
 const demo=W.demoWorldResult(x), a=W.worldReport(demo);
 A.equal(a.actions,8); A.equal(a.exchanges,1);A.equal(a.simulatorExecuted,false);A.equal(a.originVerified,false);
 A.equal(W.replayWorld(demo,24).length,8);
 A.throws(()=>W.importWorldResult(JSON.stringify({...demo,virtualOnly:false}),x),/incompatível/);
 A.throws(()=>W.importWorldResult(JSON.stringify({...demo,seed:9}),x),/corresponde/);
 A.throws(()=>W.importWorldResult(JSON.stringify({...demo,events:demo.events.map((e,i)=>i===1?{...e,execute:'comando'}:e)}),x),/Evento/);
 const st=C.fixture();A.throws(()=>C.attachWorldRun(st,a),/exemplo sintético/);
 const valid=W.importWorldResult(JSON.stringify({...demo,origin:'hip-arena-declared',engine:'hip-arena/roboficina-virtual'}),x);
 const linked=C.attachWorldRun(st,W.worldReport(valid));A.equal(linked.originVerified,false);A.equal(linked.report.events.length,8);
 A.throws(()=>C.attachWorldRun(st,W.worldReport(valid)),/já vinculado/);
 A.ok(C.graph(st).nodes.some(x=>x.domain==='linguagem'));
});
test('rig: relação numérica, faixa, incerteza, preservação geométrica e LCD válido',()=>{
 let rig=R.defaultRig();const z=R.deform(rig);
 rig=R.setChannel(rig,'mandible',{raw:1,weight:.5,calibrated:true});
 const a=R.deform(rig);
 A.equal(a.controls.mandible.effective,.5);A.equal(a.controls.mandible.uncertainty,'marcos_declarados');
 A.ok(Math.abs(a.points.jaw[1]-(z.points.jaw[1]+.09/2))<1e-12);
 rig=R.setChannel(rig,'mandible',{low:-.7,center:0,high:.6});A.equal(R.deform(rig).controls.mandible.uncertainty,'fora_da_faixa');
 A.throws(()=>R.setChannel(rig,'mandible',{low:1}),/separação/);A.throws(()=>R.setChannel(rig,'servo',{raw:1}),/Canal/);
 let n=24691; const rng=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32);
 for(let i=0;i<512;i++){
  let q=R.defaultRig();for(const id of Object.keys(R.CHANNELS))q=R.setChannel(q,id,{raw:rng()*2-1,weight:rng()});
  const f=R.deform(q); A.ok(Object.values(f.points).every(a=>a.every(v=>v>=.02&&v<=.98)));
  A.ok(f.gaps.left>=.013&&f.gaps.right>=.013&&f.gaps.mouth>=.009);
  A.ok(LCD.valid(R.lcdPreview(LCD.recipe('neutro'),q)));
 }
 const st=C.fixture();C.saveRig(st,rig);A.ok(C.recipe(st).mouth>0);
 A.deepEqual(Object.keys(R.rigExport(rig)),['schema','kind','space','controls','points']);
});
test('bibliografia bloqueia uso como dataset e mantém licença explícita',()=>{
 A.ok(references.length>=6);A.ok(references.every(r=>r.use==='education-only'&&/^https:\/\//.test(r.url)&&r.license&&r.reliability));
});


test('resultado WebGL real ROBOFICINA: PIN exato, replay passivo e vínculo idempotente',async()=>{
 const bytes=readFileSync(new URL('../evidence/persona-integration/roboficina-webgl-observation.json',import.meta.url));
 const st=C.fixture(), bad=bytes.slice(); const tampered=Buffer.from(bad);tampered[60]^=1;
 await A.rejects(N.importNativeBmoArtifact(tampered),/SHA-256/);
 const proof=await N.importNativeBmoArtifact(bytes);
 A.equal(proof.hash,N.PIN);A.equal(proof.executedByEmotion,false);A.equal(proof.hipOrchestrationConnected,false);
 A.deepEqual(proof.events.map(e=>e.tick),[0,2,3,4,6,7]);
 A.throws(()=>C.attachNativeBmo(st,structuredClone(proof)),/Valide os bytes/);
 A.equal(C.attachNativeBmo(st,proof).added,true);
 A.equal(C.attachNativeBmo(st,await N.importNativeBmoArtifact(bytes)).added,false);
 const p=C.project(st);A.equal(p.worldSessions.length,1);
 A.deepEqual(N.checkStoredNativeBmo(p.worldSessions[0]).events,proof.events);
 const s=grant(st);C.revokeSource(st,s.id);A.equal(p.worldSessions.length,1);
});

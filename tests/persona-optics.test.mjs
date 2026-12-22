import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {OPTICAL_SCHEMA,parseOpticalEvidence,serializeOpticalEvidence,validateOpticalEvidenceShape} from '../app/persona-optics.mjs';
const make=()=>({schema:OPTICAL_SCHEMA,body:{runId:'bimo-cena-01',subject:'bimo_fictional',fixture:'synthetic-geometric-avatar',engines:[{id:'OCROTA',commit:'d89f0a78c65aad33ceed3054f2d62455075527cb',blob:'d542df56d81f4b4c1631435e97e559b55e349e43',executed:true,mode:'silhouette'},{id:'VOTRA',commit:'5a1c63cbbf2fe4b25b40fe43277d0f1427247d53',blob:'55622296a413ffe901b2c5811b5c70920b9eaa9e',executed:true,mode:'relative-mono'}],observations:[{frame:0,timeMs:40,region:'olho-lcd',bbox:[.1,.22,.3,.25],occluded:false,decision:'accept',confidence:.95,reason:'visible',engine:'OCROTA'},{frame:1,timeMs:60,region:'braco-virtual',bbox:null,occluded:true,decision:'abstain',confidence:0,reason:'occlusion',engine:'OCROTA'}]}});
test('exact UTF-8 and Python interoperation',async()=>{
 const e=make(), wire=await serializeOpticalEvidence(e), p=await parseOpticalEvidence(wire);
 assert.deepEqual(p.body,e.body);assert.equal(validateOpticalEvidenceShape(p),true);assert.equal(await serializeOpticalEvidence(p),wire);
 const py=execFileSync('python3',['-c','import sys,json,hashlib; r=json.dumps(json.load(sys.stdin),separators=(", ",": ")); print(json.dumps(dict(schema="emotion.optical-evidence.v1",bodyJson=r,sha256=hashlib.sha256(r.encode()).hexdigest())))'],{input:JSON.stringify(e.body)}).toString();
 const q=await parseOpticalEvidence(py);assert.deepEqual(q.body,e.body);assert.notEqual(q.sha256,p.sha256);
});
test('reject unpinned and unsupported observations',async()=>{
 for(const mutate of [b=>b.image='payload',b=>b.subject='real',b=>b.engines[0].id=['OCROTA'],b=>b.engines[0].blob='1'.repeat(40),b=>b.engines[0].executed=false,b=>b.observations[0].engine='VOTRA',b=>b.observations[0].occluded=true,b=>b.observations[0].bbox=[.95,.1,.3,.4],b=>b.observations.push({...b.observations[0]}),b=>b.observations[1].timeMs=20]){
  const v=make();mutate(v.body);await assert.rejects(serializeOpticalEvidence(v));
 }
});
test('duplicate keys, expected hash, bounds and provenance consistency',async()=>{
 const t=await serializeOpticalEvidence(make()), w=JSON.parse(t);
 await assert.rejects(parseOpticalEvidence(' '.repeat(300000)),/byte-limit/);
 await assert.rejects(parseOpticalEvidence(t,'0'.repeat(64)),/expected-hash/);
 await assert.rejects(parseOpticalEvidence(JSON.stringify({...w,bodyJson:w.bodyJson.replace('cena-01','cena-02')})),/hash-mismatch/);
 await assert.rejects(parseOpticalEvidence(t.replace('"schema":','"schema":"x","schema":')),/duplicate-key/);
 await assert.rejects(parseOpticalEvidence(JSON.stringify({...w,bodyJson:w.bodyJson.replace('"runId":','"runId":"x","runId":')})),/duplicate-key/);
 const p=await parseOpticalEvidence(t);p.body.runId='different';assert.throws(()=>validateOpticalEvidenceShape(p),/dual-body-mismatch/);
});

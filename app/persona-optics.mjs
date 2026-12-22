// Local integrity and shape validation for synthetic avatar observations only.
export const OPTICAL_SCHEMA='emotion.optical-evidence.v1';
const MAX_BYTES=256*1024, MAX_ROWS=1600;
const utf8=new TextEncoder();
const HASH=/^[0-9a-f]{64}$/;
const PINS=Object.freeze({
 OTA:Object.freeze({commit:'55d09ce06ac8b84c5ff1eaeee28d326f32bd8bb6',modes:Object.freeze({'rgbd-calibrated':'0747f65f541888673007bace8f3097fd277cdad4'})}),
 OCROTA:Object.freeze({commit:'d89f0a78c65aad33ceed3054f2d62455075527cb',modes:Object.freeze({silhouette:'d542df56d81f4b4c1631435e97e559b55e349e43'})}),
 VOTRA:Object.freeze({commit:'5a1c63cbbf2fe4b25b40fe43277d0f1427247d53',modes:Object.freeze({'relative-mono':'55622296a413ffe901b2c5811b5c70920b9eaa9e','spatial-graph':'fde4dae4b2ffff52660c384c76cf586f94a9d618'})})
});
const why=new Set(['visible','occlusion','low_contrast','insufficient_evidence','manual_only']);
const regions=new Set(['olho-lcd','braco-virtual']);
const hash=x=>typeof x==='string'&&HASH.test(x);
const exact=(o,k)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const norm=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1;
function need(condition, reason){if(!condition)throw new TypeError(reason);}
function bbox(v){return Array.isArray(v)&&v.length===4&&v.every(norm)&&v[2]>0&&v[3]>0&&v[0]+v[2]<=1+Number.EPSILON&&v[1]+v[3]<=1+Number.EPSILON;}
function size(s){need(typeof s==='string'&&s.length<=MAX_BYTES&&utf8.encode(s).length<=MAX_BYTES,'optical-byte-limit');}
// Parse a bounded JSON document; a separate grammar scan detects duplicate decoded keys.
function strictJson(s){
 size(s);
 const root=JSON.parse(s), re=/"(?:[^"\\]|\\[\s\S])*"|[{}\[\]:,]|[^\s{}\[\]:,"]+/g;
 let token;
 const next=()=>{token=re.exec(s)?.[0];};
 function check(depth){
   need(depth<=12,'optical-json-depth');
   if(token==='{'){
     next();const keys=new Set();
     if(token!=='}')for(;;){
       const k=JSON.parse(token);need(!keys.has(k),'optical-duplicate-key');keys.add(k);
       next();next();check(depth+1);if(token!==',')break;next();
     }
     next();
   }else if(token==='['){next();if(token!==']')for(;;){check(depth+1);if(token!==',')break;next();}next();}
   else next();
 }
 next();check(0);return root;
}
function checkBody(b){
 need(exact(b,['runId','subject','fixture','engines','observations']),'optical-body-fields');
 need(typeof b.runId==='string'&&/^[a-z0-9][a-z0-9._-]{0,63}$/.test(b.runId),'optical-run-id');
 need(b.subject==='bimo_fictional'&&b.fixture==='synthetic-geometric-avatar','optical-synthetic-only');
 need(Array.isArray(b.engines)&&b.engines.length>=1&&b.engines.length<=3,'optical-engine-count');
 const engines=new Map();
 for(const e of b.engines){
   need(exact(e,['id','commit','blob','executed','mode'])&&typeof e.id==='string'&&typeof e.mode==='string'&&Object.hasOwn(PINS,e.id)&&typeof e.executed==='boolean'&&!engines.has(e.id),'optical-engine-fields');
   const p=PINS[e.id];
   need(e.commit===p.commit&&typeof e.blob==='string'&&Object.values(p.modes).includes(e.blob),'optical-unpinned-engine');
   need((e.mode==='manual'&&e.executed===false)||Object.hasOwn(p.modes,e.mode)&&e.blob===p.modes[e.mode],'optical-engine-mode');
   engines.set(e.id,e);
 }
 need(Array.isArray(b.observations)&&b.observations.length>=1&&b.observations.length<=MAX_ROWS,'optical-observation-count');
 const seen=new Set(),stamp=new Map();
 for (const x of b.observations){
   need(exact(x,['frame','timeMs','region','bbox','occluded','decision','confidence','reason','engine']),'optical-observation-fields');
   need(integer(x.frame,0,100000)&&integer(x.timeMs,0,3600000)&&regions.has(x.region)&&typeof x.occluded==='boolean'&&norm(x.confidence)&&why.has(x.reason)&&engines.has(x.engine),'optical-observation-types');
   need(x.bbox===null||bbox(x.bbox),'optical-bbox');
   const k=[x.frame,x.region,x.engine].join(':');
   need(!seen.has(k),'optical-duplicate-observation');seen.add(k);
   need(!stamp.has(x.frame)||stamp.get(x.frame)===x.timeMs,'optical-inconsistent-frame-time');stamp.set(x.frame,x.timeMs);
   const e=engines.get(x.engine);
   if(x.decision==='accept')need(e.executed&&['silhouette','rgbd-calibrated'].includes(e.mode)&&x.reason==='visible'&&!x.occluded&&x.bbox!==null&&x.confidence>0,'optical-unsupported-accept');
   else {
     need(x.decision==='abstain'&&x.reason!=='visible'&&(x.reason!=='occlusion'||x.occluded)&&(!x.occluded||x.reason==='occlusion'||x.reason==='manual_only'),'optical-abstention');
     need(e.executed||x.reason==='manual_only'||x.reason==='insufficient_evidence','optical-engine-not-run');
   }
 }
 let last=-1;
 for (const [,t] of [...stamp].sort(([a],[b])=>a-b)){need(t>=last,'optical-nonmonotone-frame-time');last=t;}
 return b;
}
function bodies(input){
 need(input&&input.schema===OPTICAL_SCHEMA,'optical-schema');
 if(exact(input,['schema','body']))return {body:checkBody(input.body)};
 need(exact(input,['schema','bodyJson','sha256'])||exact(input,['schema','bodyJson','sha256','body']),'optical-envelope-fields');
 need(hash(input.sha256),'optical-hash-shape');
 const body=checkBody(strictJson(input.bodyJson));
 if(Object.hasOwn(input,'body'))need(JSON.stringify(body)===JSON.stringify(checkBody(input.body)),'optical-dual-body-mismatch');
 return {body,bodyJson:input.bodyJson};
}
export function validateOpticalEvidenceShape(envelope){bodies(envelope);return true;}
async function digest(s){
 size(s);
 need(globalThis.crypto?.subtle,'optical-webcrypto-required');
 return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',utf8.encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function serializeOpticalEvidence(envelope){
 const result=bodies(envelope), bodyJson=result.bodyJson??JSON.stringify(result.body);
 const sha256=await digest(bodyJson);
 need(!result.bodyJson||sha256===envelope.sha256,'optical-hash-mismatch');
 const wire=JSON.stringify({schema:OPTICAL_SCHEMA,bodyJson,sha256});
 size(wire);return wire;
}
export async function parseOpticalEvidence(text, expectedHash){
 const raw=strictJson(text);
 need(exact(raw,['schema','bodyJson','sha256']),'optical-wire-fields');
 const {body,bodyJson}=bodies(raw);
 const calculated=await digest(bodyJson);
 need(calculated===raw.sha256,'optical-hash-mismatch');
 need(expectedHash===undefined||hash(expectedHash)&&expectedHash===calculated,'optical-expected-hash-mismatch');
 return {schema:OPTICAL_SCHEMA,body,bodyJson,sha256:calculated};
}


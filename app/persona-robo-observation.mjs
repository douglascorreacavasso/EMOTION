// Passive reader for one attested synthetic ROBOFICINA WebGL fixture, not a simulator or sender.
export const PIN='0b30ad876e00a217e56da3cddd9f67531b0a28d1aaaaca7f2fdc82068b55e797';
const schema='hip.bmo.observation.v1', accepted=new WeakSet();
const expected={
  world_commit:'0b708874da616b63367a359574e5dc11ab1af4ec',
  world_blob:'799681f23c7f3c996b17f05514a85cffe88fdc59',
  arena_commit:'0e7d8ce80e01b7c7712547c259eaecaa926394c6',
  adapter_version:'virtual-bmo/1',fixture_kind:'virtual-world-browser'
};
const known=[
 [0,'set_visual_expression','curioso','gesto'],
 [2,'show_scripted_caption','curioso','linguagem'],
 [3,'look_at_decor','curioso','cenario'],
 [4,'observe_visual_state','curioso','memoria'],
 [6,'set_visual_expression','feliz','gesto'],
 [7,'observe_visual_state','feliz','comportamento'],
];
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(i=>Object.hasOwn(o,i));
function readShape(x){
  if(!exact(x,['schema','scenario_id','seed','status','ticks','observations','metrics','provenance'])||
    x.schema!==schema||x.scenario_id!=='bmo-native-webgl'||x.seed!==71||x.status!=='completed'||x.ticks!==8||
    !exact(x.metrics,['steps','elapsed_ms'])||x.metrics.steps!==6||x.metrics.elapsed_ms!==458||
    !exact(x.provenance,Object.keys(expected))||Object.entries(expected).some(([k,v])=>x.provenance[k]!==v)||
    !Array.isArray(x.observations)||x.observations.length!==known.length)throw Error('Resultado fora do artefato técnico ROBOFICINA reconhecido.');
  for(const [i,a] of x.observations.entries()){
    const [tick,op,expression]=known[i];
    if(!exact(a,['tick','avatar','op','expression','rendered'])||a.tick!==tick||a.op!==op||a.expression!==expression||a.avatar!=='bmo'||a.rendered!==true)throw Error('Observação incompatível com a prova de navegador.');
  }return x;
}
function makeNativeSummary(x){
  readShape(x);
  const events=x.observations.map((o,i)=>({seq:i,tick:o.tick,avatar:'bmo',op:o.op,poseName:o.expression,rendered:true,domain:known[i][3]}));
  return {kind:'roboficina-browser-receipt',hash:PIN,seed:x.seed,scenario:x.scenario_id,actions:events.length,ticks:x.ticks,consistent:true,
    domains:Object.fromEntries(['gesto','linguagem','cenario','memoria','comportamento'].map(k=>[k,events.filter(e=>e.domain===k).length])),
    events,provenance:{...x.provenance},verifiedArtifact:true,hipOrchestrationConnected:false,executedByEmotion:false,report:structuredClone(x)};
}
export async function importNativeBmoArtifact(bytes){
  if(bytes instanceof ArrayBuffer)bytes=new Uint8Array(bytes);
  if(!(bytes instanceof Uint8Array)||bytes.byteLength!==976)throw Error('A prova de navegador reconhecida não corresponde ao arquivo.');
  if(!globalThis.crypto?.subtle)throw Error('Verificação de integridade necessita de origem local/HTTPS segura.');
  const d=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  const hex=[...d].map(n=>n.toString(16).padStart(2,'0')).join('');
  if(hex!==PIN)throw Error('SHA-256 diferente. Nenhum resultado foi marcado como verificado.');
  let x;try{x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw Error('Formato JSON inválido.');}
  const verified=makeNativeSummary(x);accepted.add(verified);return verified;
}
export const wasVerifiedBmoArtifact=proof=>accepted.has(proof);
export function checkStoredNativeBmo(x){
  if(!x||x.kind!=='roboficina-browser-receipt'||x.hash!==PIN||x.verifiedArtifact!==true||x.hipOrchestrationConnected!==false||x.executedByEmotion!==false)throw Error('Anexo local de prova ROBOFICINA inválido.');
  const q=makeNativeSummary(x.report);
  for(const k of ['seed','scenario','actions','ticks','consistent','domains','provenance','events'])if(JSON.stringify(q[k])!==JSON.stringify(x[k]))throw Error('Anexo local não corresponde ao relatório de navegador.');
  return q;
}


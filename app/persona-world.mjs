// Inert request/report bridge; this module has no simulator, network, command runner or hardware access.
export const CONNECTION=Object.freeze({status:'não conectado',native:false,reason:'Contrato local do EMOTION; chegada de um relatório não comprova execução da HIP Arena/ROBOFICINA.'});
const R='emotion.hip-arena-request.v1', O='emotion.hip-arena-result.v1', MAX=28000;
const STAGES={begin:'cenário',turn:'linguagem',prop:'memória',gesture:'gesto',repair:'comportamento',checkpoint:'cenário',end:'cenário'};
const LABELS={begin:['abertura'],turn:['pergunta_roteirizada','resposta_roteirizada'],prop:['objeto_virtual'],gesture:['aceno'],repair:['reduzir_repeticao','retomar_turno','ajustar_pose'],checkpoint:['marcador_validado','marcador_inconsistente'],end:['final','parado','orcamento']};
const SCENARIOS=['bimo-exploracao','bimo-oficina'];
const ids=/^[a-z0-9-]{1,64}$/;
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
function int(n,low,high){return Number.isSafeInteger(n)&&n>=low&&n<=high;}
export function buildWorldRequest({seed=2718,scenarioId='bimo-exploracao',maxSteps=24,timeLimitMs=90_000}={}){
  if(!SCENARIOS.includes(scenarioId)||!int(seed,0,2**32-1)||!int(maxSteps,4,64)||!int(timeLimitMs,1000,120000))throw Error('Cenário, semente ou orçamento inválido.');
  return {schema:R,requestId:globalThis.crypto.randomUUID(),scenarioId,seed,maxSteps,timeLimitMs,virtualOnly:true,
    requestType:'technical_rehearsal',destination:'HIP-Arena/ROBOFICINA-virtual',stopPolicy:'manual_or_budget',scope:'metadata_only'};
}
function checkedRequest(x){
  if(!exact(x,['schema','requestId','scenarioId','seed','maxSteps','timeLimitMs','virtualOnly','requestType','destination','stopPolicy','scope'])||x.schema!==R||!ids.test(x.requestId)||!SCENARIOS.includes(x.scenarioId)||!int(x.seed,0,2**32-1)||!int(x.maxSteps,4,64)||!int(x.timeLimitMs,1000,120000)||x.virtualOnly!==true||x.requestType!=='technical_rehearsal'||x.destination!=='HIP-Arena/ROBOFICINA-virtual'||x.stopPolicy!=='manual_or_budget'||x.scope!=='metadata_only')throw Error('Pedido fora do contrato local.');
  return x;
}
export function importWorldResult(text,request){
  if(typeof text!=='string'||text.length>MAX)throw Error('Relatório acima do limite ou inválido.');
  let x;try{x=JSON.parse(text);}catch{throw Error('Relatório não é JSON válido.');}
  if(!exact(x,['schema','requestId','scenarioId','seed','origin','engine','virtualOnly','maxSteps','timeLimitMs','status','events'])||
    x.schema!==O||typeof x.requestId!=='string'||!ids.test(x.requestId)||!SCENARIOS.includes(x.scenarioId)||!int(x.seed,0,2**32-1)||!['synthetic-fixture','hip-arena-declared'].includes(x.origin)||x.virtualOnly!==true||
    x.engine!==(x.origin==='synthetic-fixture'?'emotion-fixture':'hip-arena/roboficina-virtual')||
    !int(x.maxSteps,4,64)||!int(x.timeLimitMs,1000,120000)||!['completed','stopped','budget'].includes(x.status)||!Array.isArray(x.events)||x.events.length<2||x.events.length>x.maxSteps)throw Error('Relatório incompatível; não use anexos, comandos, áudio ou mídia.');
  if(request){
    const r=checkedRequest(request);
    if(x.requestId!==r.requestId||x.scenarioId!==r.scenarioId||x.seed!==r.seed||x.maxSteps!==r.maxSteps||x.timeLimitMs!==r.timeLimitMs)throw Error('Relatório não corresponde ao pedido exportado.');
  }
  let before=-1;
  for(const [i,e] of x.events.entries()){
    if(!exact(e,['seq','timeMs','kind','label'])||e.seq!==i||!int(e.timeMs,0,x.timeLimitMs)||e.timeMs<before||
      !Object.hasOwn(LABELS,e.kind)||!LABELS[e.kind].includes(e.label)||
      ((e.kind==='begin')!==(i===0))||((e.kind==='end')!==(i===x.events.length-1)))throw Error('Evento, cronologia ou rótulo inválido.');
    before=e.timeMs;
  }
  if(x.events.at(-1).label!=={completed:'final',stopped:'parado',budget:'orcamento'}[x.status])throw Error('Estado terminal não corresponde ao último evento.');
  return x;
}
export function demoWorldResult(request){
  const r=checkedRequest(request??buildWorldRequest()),timeline=[
    ['begin','abertura'],['turn','pergunta_roteirizada'],['turn','resposta_roteirizada'],['gesture','aceno'],['prop','objeto_virtual'],
    ['checkpoint','marcador_validado'],['repair','reduzir_repeticao'],['end','final'],
  ];
  const selected=timeline.slice(0,Math.min(timeline.length-1,r.maxSteps-1)).concat([timeline.at(-1)]);
  const draft={schema:O,requestId:r.requestId,scenarioId:r.scenarioId,seed:r.seed,origin:'synthetic-fixture',engine:'emotion-fixture',virtualOnly:true,maxSteps:r.maxSteps,timeLimitMs:r.timeLimitMs,status:'completed',
    events:selected.map(([kind,label],i)=>({seq:i,timeMs:Math.min(500,Math.floor(r.timeLimitMs/selected.length))*i,kind,label}))};
  return importWorldResult(JSON.stringify(draft),r);
}
export function replayWorld(report,limit){
  const x=importWorldResult(JSON.stringify(report));
  const bounded=limit===undefined?x.events.length:limit;
  if(!int(bounded,0,64))throw Error('Passo de replay fora do intervalo.');
  return x.events.slice(0,bounded).map(e=>({...e,domain:STAGES[e.kind]}));
}
export function worldReport(report){
  const x=importWorldResult(JSON.stringify(report)), events=replayWorld(x), turns=events.filter(q=>q.kind==='turn');
  let exchanges=0,repetitions=0;
  for(let i=1;i<turns.length;i++){
    if(turns[i-1].label===turns[i].label)repetitions++;
    if(turns[i-1].label==='pergunta_roteirizada'&&turns[i].label==='resposta_roteirizada')exchanges++;
  }
  return {seed:x.seed,actions:events.length,exchanges,repetitions,repairs:events.filter(q=>q.kind==='repair').length,
    consistent:!events.some(q=>q.label==='marcador_inconsistente'),
    domains:Object.fromEntries([...new Set(Object.values(STAGES))].map(d=>[d,events.filter(e=>e.domain===d).length])),
    origin:x.origin,originVerified:false,simulatorExecuted:false,status:x.status,knownConnection:CONNECTION.status,requestId:x.requestId,report:x};
}


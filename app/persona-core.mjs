import {checkStoredNativeBmo,wasVerifiedBmoArtifact} from './persona-robo-observation.mjs';
import {validateRig,lcdPreview} from './persona-rig.mjs';
import {importWorldResult,worldReport} from './persona-world.mjs';
// Persona Studio: authoring only. No image, microphone, account, network or person analysis.
const DB='emotion-persona-studio-v1', STORE='workspace', KEY='local';
const VERSION=1, BUDGET=1_300_000, TEMPLATES=['gesto','ritmo','expressao','roteiro'];
const own=(o,k)=>Object.hasOwn(o,k), obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const SPEC={
  label:x=>short(x,80), color:x=>{if(typeof x!=='string'||!/^#[a-f0-9]{6}$/i.test(x))throw Error('Cor deve ser #RRGGBB.');return x.toLowerCase();},
  tempo:x=>{if(!['lento','moderado','rapido'].includes(x))throw Error('Ritmo inválido.');return x;},
};
const uuid=()=>globalThis.crypto.randomUUID();
const exact=(o,keys)=>obj(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
const clone=x=>structuredClone(x);
const isId=x=>typeof x==='string'&&/^[a-z0-9-]{1,100}$/i.test(x);
const uniq=a=>[...new Set(a)];
const safeSource=(p,id)=>p.sources.find(s=>s.id===id&&!s.revoked&&s.display);
const stamp=()=>new Date().toISOString();
function short(x,n,empty=false){
  if(typeof x!=='string'||x.length>n||(!empty&&!x.trim())||/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u.test(x))throw Error('Texto vazio, inválido ou acima do limite.');
  return x.trim();
}
function traits(x){
  if(!Array.isArray(x)||x.length>12)throw Error('Use até 12 traços declarados.');
  return uniq(x.map(z=>short(z,96)));
}
function fields(p){
  if(!exact(p,['label','color','tempo','traits']))throw Error('Ficha editorial fora do contrato.');
  return {label:SPEC.label(p.label),color:SPEC.color(p.color),tempo:SPEC.tempo(p.tempo),traits:traits(p.traits)};
}
const defaultProfile={label:'Bimo • demonstração fictícia',color:'#f8b44e',tempo:'moderado',traits:['fala em frases curtas','convida a explorar']};
function make(name,synthetic=false){
  const base={...clone(defaultProfile),label:name, id:uuid(),sourceIds:[],baseVersion:null,n:1,at:stamp()};
  if(!synthetic)base.traits=[];
  return {id:uuid(),name,synthetic,activeVersion:base.id,versionSeq:1,versions:[base],sources:[],observations:[],pending:null,reviews:[],chat:[],worldSessions:[]};
}
export function fixture(){
  const p=make(defaultProfile.label,true);
  p.id='bimo-demo';
  p.sources.push({id:'bimo-roteiro-sintetico',label:'Roteiro próprio da demonstração',text:'Oi, eu sou o Bimo. Quer ver meu painel?',display:true,train:false,export:false,revoked:false,kind:'synthetic',at:stamp()});
  return {schema:VERSION,activeProject:p.id,revision:0,projects:[p]};
}
export function project(state){
  const p=state.projects.find(q=>q.id===state.activeProject);
  if(!p)throw Error('Selecione um projeto válido.');
  return p;
}
function active(p){
  const v=p.versions.find(q=>q.id===p.activeVersion);
  if(!v||!v.sourceIds.every(id=>safeSource(p,id)))throw Error('A versão não está disponível ou perdeu autorização.');
  return v;
}
export function selectProject(state,id){
  if(!state.projects.some(p=>p.id===id))throw Error('Projeto não encontrado.');
  state.activeProject=id;return project(state);
}
export function addProject(state,{name}={}){
  if(state.projects.length>=24)throw Error('Limite de 24 projetos nesta instalação.');
  const p=make(short(name,80));state.projects.push(p);state.activeProject=p.id;return p;
}
export function addSource(state, data){
  const p=project(state);
  if(p.sources.length>=80)throw Error('Limite de 80 registros de fontes.');
  if(!obj(data)||data.authorized!==true||data.display!==true||typeof data.train!=='boolean'||(data.export!==undefined&&typeof data.export!=='boolean'))throw Error('Confirme a autoria/permissão e a finalidade de exibição.');
  const src={id:uuid(),label:short(data.label,80),text:short(data.text,1200),display:true,train:data.train,export:data.export===true,revoked:false,kind:'user-declared',at:stamp()};
  p.sources.push(src);return src;
}
export function addObservation(state,data){
  const p=project(state);
  if(!obj(data)||!safeSource(p,data.sourceId)||!TEMPLATES.includes(data.kind)||![data.startMs,data.endMs].every(Number.isSafeInteger)||data.startMs<0||data.endMs<=data.startMs||data.endMs>600_000)throw Error('Indique fonte ativa, tipo e intervalo válido.');
  if(p.observations.length>=120)throw Error('Limite de 120 observações no projeto.');
  const observation={id:uuid(),sourceId:data.sourceId,startMs:data.startMs,endMs:data.endMs,kind:data.kind,note:short(data.note,240),status:'confirmada'};
  p.observations.push(observation);return observation;
}
export function removeObservation(state,id){
  const p=project(state);p.observations=p.observations.filter(o=>o.id!==id);
}
function compute(p,{sourceId,proposal,choices={},replaceTraits=false}){
  if(typeof replaceTraits!=='boolean')throw Error('Modo de edição de traços inválido.');
  if(!safeSource(p,sourceId))throw Error('Selecione uma fonte autorizada e ativa.');
  if(!obj(proposal)||Object.keys(proposal).some(k=>!['label','color','tempo','traits'].includes(k))||!obj(choices)||Object.keys(choices).some(k=>!own(SPEC,k)||!['base','fragment'].includes(choices[k])))throw Error('Proposta ou escolha fora do contrato.');
  const base=active(p), result={label:base.label,color:base.color,tempo:base.tempo,traits:clone(base.traits)},conflicts=[];
  const values={};
  for(const k of Object.keys(SPEC)){
    if(!own(proposal,k)||proposal[k]==='')continue;
    values[k]=SPEC[k](proposal[k]);
    if(values[k]===base[k])continue;
    if(!choices[k])conflicts.push({field:k,base:base[k],fragment:values[k]});
    else if(choices[k]==='fragment')result[k]=values[k];
  }
  if(own(proposal,'traits')){values.traits=traits(proposal.traits);result.traits=replaceTraits?values.traits:traits(uniq([...result.traits,...values.traits]));}
  return {base:clone(base),baseVersion:base.id,result,conflicts,canCommit:!conflicts.length,sourceId,proposal:values,choices:clone(choices),replaceTraits,changed:JSON.stringify(result)!==JSON.stringify({label:base.label,color:base.color,tempo:base.tempo,traits:base.traits})};
}
export function previewFusion(state,data){
  const p=project(state), prepared=compute(p,data);
  p.pending={baseVersion:prepared.baseVersion,sourceId:prepared.sourceId,proposal:clone(prepared.proposal),choices:clone(prepared.choices),replaceTraits:prepared.replaceTraits};
  return prepared;
}
export function cancelFusion(state){project(state).pending=null;}
export function commitFusion(state,preview){
  const p=project(state);
  if(!obj(preview)||!p.pending||preview.baseVersion!==p.activeVersion||p.pending.baseVersion!==preview.baseVersion||preview.sourceId!==p.pending.sourceId)throw Error('Prévia desatualizada. Gere nova comparação.');
  if(JSON.stringify(p.pending.proposal)!==JSON.stringify(preview.proposal)||JSON.stringify(p.pending.choices)!==JSON.stringify(preview.choices)||p.pending.replaceTraits!==preview.replaceTraits)throw Error('A proposta mudou. Gere nova comparação.');
  const c=compute(p,p.pending);
  if(!c.canCommit)throw Error('Resolva os conflitos antes de salvar.');
  if(!c.changed)throw Error('Nenhuma alteração de ficha para salvar.');
  if(p.versions.length>=64)throw Error('Limite de 64 versões ativas.');
  const v={...c.result,id:uuid(),baseVersion:c.baseVersion,sourceIds:uniq([...c.base.sourceIds,c.sourceId]),n:++p.versionSeq,at:stamp()};
  p.versions.push(v);p.activeVersion=v.id;p.pending=null;return v;
}
export function rollback(state,versionId){
  const p=project(state),v=p.versions.find(x=>x.id===versionId);
  if(!v||!v.sourceIds.every(id=>safeSource(p,id)))throw Error('Versão indisponível ou contém fonte revogada.');
  p.activeVersion=v.id;p.pending=null;p.chat=[];return v;
}
export function revokeSource(state,id){
  const p=project(state),s=safeSource(p,id);
  if(!s)throw Error('Fonte ausente ou já revogada.');
  const tomb={id:s.id,label:'[fonte revogada]',text:'',display:false,train:false,export:false,revoked:true,kind:'revoked',at:stamp()};
  p.sources=p.sources.map(q=>q.id===id?tomb:q);
  p.observations=p.observations.filter(o=>o.sourceId!==id);
  const doomed=new Set(p.versions.filter(v=>v.sourceIds.includes(id)).map(v=>v.id));
  p.versions=p.versions.filter(v=>!doomed.has(v.id));
  if(doomed.has(p.activeVersion))p.activeVersion=p.versions[0].id;
  if(p.pending?.sourceId===id||doomed.has(p.pending?.baseVersion))p.pending=null;
  p.chat=[];p.reviews=p.reviews.filter(r=>!r.sourceIds?.includes(id));
  return {removedVersions:doomed.size,activeVersion:p.activeVersion};
}
export function importDeclaredPersona(state,json,sourceId){
  if(typeof json!=='string'||json.length>5000)throw Error('Arquivo de ficha inválido ou muito grande.');
  let parsed;try{parsed=JSON.parse(json);}catch{throw Error('JSON de ficha inválido.');}
  if(!exact(parsed,['schema','profile'])||parsed.schema!=='emotion.declared-persona.v1')throw Error('Use uma ficha digital autorizada, não mídia ou dados de pessoa.');
  return previewFusion(state,{sourceId,proposal:fields(parsed.profile),choices:{}});
}
export function chatReply(state,text){
  short(text,240); // Do not persist, send, or interpret the real speaker.
  const p=project(state),v=active(p);
  const cards=[
    'Oi, eu sou o Bimo. Quer ver meu painel?',
    'Na nossa história, há uma lente no jardim. Podemos olhar juntos.',
    'Posso mostrar uma ação da cena de demonstração. Qual parte do painel você quer ensaiar?',
  ];
  const neutral=['Esta é uma fala de personagem roteirizada. Podemos abrir a cena de demonstração.','No roteiro, o próximo passo é explorar o cenário virtual.'];
  const slot=p.chat.length%(p.synthetic?cards.length:neutral.length);
  const selected=(p.synthetic?cards:neutral)[slot];
  // The authored, coarse tempo changes only punctuation, never predicts a human attribute.
  const response={text:v.tempo==='lento'?selected.replace('. ','.  '):selected,synthetic:true,cardId:'card-'+slot};
  p.chat.push(response);if(p.chat.length>24)p.chat.shift();return response;
}
export function clearChat(state){project(state).chat=[];}
export function recipe(state){
  const v=active(project(state));
  const base=globalThis.LCD?.recipe('neutro',2)??{id:'LCD-NEUTRO-03',family:'neutro',name:'neutro',eye:.72,tilt:0,mouth:0,asym:0,look:0,pupil:.3,brow:0,style:'rounded',color:'#57e8fa',background:'#080f18',blush:0,tears:0,hearts:0,blink:4,duration:2.4,showMouth:true,showBrows:true,showPupil:true,layers:[]};
  const authoredExpression=v.traits.find(t=>t.startsWith('Expressão: '))?.split(' → ').at(-1);
  const authoredEffect={neutra:{mouth:0},sorriso:{mouth:.76},'olhos-abertos':{eye:1},'olhos-suaves':{eye:.37}};
  const authored={...base,...(own(authoredEffect,authoredExpression)?authoredEffect[authoredExpression]:{}),id:'LCD-PERSONA-PREVIEW',name:'Avatar fictício',color:v.color,duration:{lento:3.0,moderado:2.4,rapido:1.6}[v.tempo]};
  const rig=project(state).rig;
  return rig?lcdPreview(authored,rig):authored;
}
export function saveRig(state,x){project(state).rig=clone(validateRig(x));}
export function exportVisual(state){
  const p=project(state),v=active(p);
  if(p.pending)throw Error('Resolva ou descarte a prévia de fusão antes de exportar.');
  if(v.sourceIds.some(id=>!safeSource(p,id)?.export))throw Error('Esta versão usa fonte sem autorização de exportação. Use versão autorizada.');
  if(!globalThis.EmotionLink||!globalThis.LCD?.valid(recipe(state)))throw Error('Visualizador EMO-LINK indisponível.');
  return globalThis.EmotionLink.frame(uuid().replaceAll('-',''),0,recipe(state),'retangular',320,240,[]);
}
export function graph(state){
  const p=project(state),nodes=[],edges=[];
  const add=(id,type,label,domain)=>nodes.push({id,type,label,domain});
  add(p.id,'project',p.name,'memoria');
  for(const s of p.sources)if(!s.revoked){
    add(s.id,'source',s.label,'memoria');edges.push({from:p.id,to:s.id,type:'fonte_manual'});
  }
  for(const v of p.versions){
    add(v.id,'version','Versão '+v.n,'comportamento');edges.push({from:p.id,to:v.id,type:'tem_versao'});
    for(const id of v.sourceIds)edges.push({from:v.id,to:id,type:'usa_fonte'});
  }
  for(const o of p.observations){
    add(o.id,'observation',o.kind,o.kind==='roteiro'?'linguagem':'gesto');edges.push({from:o.id,to:o.sourceId,type:'observa'});
  }
  for(const w of p.worldSessions){
    add(w.id,'world',(w.kind==='roboficina-browser-receipt'?'Prova ROBOFICINA · semente ':'Relatório declarado · semente ')+w.seed,'cenario');edges.push({from:p.id,to:w.id,type:'ensaio'});
    for(const [key,count] of Object.entries(w.domains??{}))if(count>0){const id=w.id+':'+key;add(id,'metric',count+' eventos',key==='cenário'?'cenario':key==='memória'?'memoria':key);edges.push({from:w.id,to:id,type:'medida_declarada'});}
  }
  return {nodes,edges};
}
export function attachWorldRun(state,report){
  if(!obj(report)||!obj(report.report))throw Error('Relatório de mundo fora do contrato.');
  const source=importWorldResult(JSON.stringify(report.report));
  if(source.origin==='synthetic-fixture')throw Error('O exemplo sintético não pode entrar no histórico.');
  const r=worldReport(source),p=project(state);
  if(p.worldSessions.some(w=>w.report.requestId===source.requestId))throw Error('Relatório já vinculado.');
  const w={id:uuid(),seed:r.seed,actions:r.actions,consistent:r.consistent,domains:r.domains,originVerified:false,report:source,at:stamp()};
  p.worldSessions.push(w);if(p.worldSessions.length>24)p.worldSessions.shift();return w;
}
export function attachNativeBmo(state,result){
  if(!wasVerifiedBmoArtifact(result))throw Error('Valide os bytes da prova antes de vinculá-la.');
  const clean=checkStoredNativeBmo(result),p=project(state);
  if(p.worldSessions.some(w=>w.hash===clean.hash))return {added:false,hash:clean.hash};
  p.worldSessions.push({...clean,id:uuid(),at:stamp()});if(p.worldSessions.length>24)p.worldSessions.shift();
  return {added:true,hash:clean.hash};
}
function checked(x){
  if(!obj(x)||x.schema!==VERSION||!Number.isSafeInteger(x.revision)||x.revision<0||!Array.isArray(x.projects)||!x.projects.length||x.projects.length>24)throw Error('Base local incompatível.');
  const ids=new Set();
  for(const p of x.projects){
    if(!obj(p)||!isId(p.id)||ids.has(p.id)||!Array.isArray(p.versions)||!p.versions.length||p.versions.length>64||!Array.isArray(p.sources)||p.sources.length>80||!Array.isArray(p.observations)||p.observations.length>120||!Array.isArray(p.reviews)||!Array.isArray(p.chat)||!Array.isArray(p.worldSessions)||p.worldSessions.length>24||!Number.isInteger(p.versionSeq))throw Error('Projeto local fora do contrato.');
    ids.add(p.id);short(p.name,80);if(p.rig)validateRig(p.rig);
    if(new Set(p.sources.map(s=>s.id)).size!==p.sources.length||p.sources.some(s=>!isId(s.id)||typeof s.display!=='boolean'||typeof s.revoked!=='boolean'||(s.revoked&&(s.display||s.train||s.export||s.text))))throw Error('Permissões locais inconsistentes.');
    if(new Set(p.versions.map(v=>v.id)).size!==p.versions.length||p.versions.some(v=>!isId(v.id)||!Array.isArray(v.sourceIds)||!v.sourceIds.every(id=>safeSource(p,id))))throw Error('Versão local inválida.');
    if(p.observations.some(o=>!safeSource(p,o.sourceId)))throw Error('Observação sem autorização.');
    for(const w of p.worldSessions){if(w.kind==='roboficina-browser-receipt'){checkStoredNativeBmo(w);continue;}const report=importWorldResult(JSON.stringify(w.report));if(report.origin!=='hip-arena-declared'||w.originVerified!==false)throw Error('Relatório arquivado fora do contrato.');}
    for(const v of p.versions)fields({label:v.label,color:v.color,tempo:v.tempo,traits:v.traits});
    active(p);
  }
  project(x);
  if(JSON.stringify(x).length>BUDGET)throw Error('Projeto acima do orçamento de armazenamento.');
  return x;
}
function openDB(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB)return reject(Error('IndexedDB indisponível.'));
    const r=indexedDB.open(DB,1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);};
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Banco bloqueado por outra aba.'));
  });
}
const get=(db)=>new Promise((ok,no)=>{const q=db.transaction(STORE).objectStore(STORE).get(KEY);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});
function putCAS(db,value,basedOn){
  return new Promise((ok,no)=>{
    const t=db.transaction(STORE,'readwrite'), s=t.objectStore(STORE), r=s.get(KEY);
    let reason;
    r.onsuccess=()=>{
      if((r.result?.revision??0)!==basedOn){reason=Error('Outra aba alterou o projeto. Recarregue antes de gravar.');t.abort();return;}
      s.put(value,KEY);
    };
    t.oncomplete=()=>ok();
    t.onabort=t.onerror=()=>no(reason||t.error||Error('Não foi possível gravar.'));
  });
}
export async function openStudio(){
  let db,x;
  try{db=await openDB();x=await get(db);}catch{return {state:fixture(),saved:false,warning:'Armazenamento indisponível; rascunho só nesta aba.',assertCurrent:async()=>true,save:async()=>false};}
  let state;
  try{state=x?checked(x):fixture();}catch{db.close();return {state:fixture(),saved:false,warning:'Dados anteriores fora do contrato. Nenhuma gravação foi feita.',assertCurrent:async()=>true,save:async()=>false};}
  let revision=state.revision, queue=Promise.resolve();
  return {state,saved:true,async assertCurrent(){await queue;const current=await get(db);if((current?.revision??0)!==revision)throw Error("Outra aba alterou o projeto. Recarregue antes de exportar.");return true;},save(){
    let snap;
    try{snap=clone(checked(state));}catch(err){return Promise.reject(err);}
    const next=queue.then(async()=>{snap.revision=revision+1;await putCAS(db,snap,revision);revision=snap.revision;state.revision=revision;return true;});
    queue=next.catch(()=>{});return next;
  }};
}


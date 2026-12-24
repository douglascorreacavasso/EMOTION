const HASH=/^[a-f0-9]{64}$/;const ID=/^v[1-7]-[1-6]$/;const texts=(s,n=250)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
const IDs=['present','absent','ambiguous'], ORI=['front','left','right','rear','unknown'], EXP=['neutral','smile','eyes_closed','mouth_open','distress_like','unknown'];
function need(ok,msg){if(!ok)throw Error(msg)}
function source(r){return r&&ID.test(r.id)&&HASH.test(r.sha256)&&Number.isFinite(r.time)&&r.time>=0&&r.time<=1800}
export function validateBundle(data){
 need(data?.schema==='emotion.persona-review-input.v1'&&data.fictional===true&&data.authorizedLocal===true,'Material fictício autorizado requerido');
 need(Array.isArray(data.reference)&&Array.isArray(data.machine)&&data.reference.length===data.machine.length&&data.reference.length>0&&data.reference.length<=42,'Número de quadros inválido');
 const ids=new Set(),keys=new Set(), at=new Map;
 for(const r of data.reference){
  need(source(r)&&!ids.has(r.id)&&!keys.has(r.sha256+'@'+r.time)&&IDs.includes(r.identity)&&ORI.includes(r.orientation)&&EXP.includes(r.expression)&&['unknown','eyes_closed'].includes(r.gaze)&&r.target==='not-established'&&texts(r.visible_cue)&&texts(r.object_context),'Referência independente inválida');
  need(r.identity==='present'||r.expression==='unknown','Sem expressão atribuída a identidade incerta');
  ids.add(r.id);keys.add(r.sha256+'@'+r.time);at.set(r.id,r);
 }
 for(const r of data.machine){
  const v=at.get(r.id);need(v&&v.sha256===r.sha256&&v.time===r.time&&['candidate','abstain'].includes(r.decision)&&Array.isArray(r.cues)&&r.cues.every(c=>['mouth_wide','eyes_narrow','full_geometry'].includes(c)),'Recibo do motor inválido');at.delete(r.id);
 }
 need(!at.size,'Quadros do motor ausentes');
 return data;
}
export function compare(data){
 validateBundle(data);let counts={present:0,absent:0,ambiguous:0,candidate_on_present:0,candidate_on_absent:0,candidate_on_ambiguous:0,geometry_cues:0,known_expression_reference:0,known_target_reference:0,orientation_reference:0};
 let rows=data.reference.map((r,i)=>{let m=data.machine.find(m=>m.id===r.id);counts[r.identity]++;if(m.decision==='candidate')counts['candidate_on_'+r.identity]++;if(m.cues.length)counts.geometry_cues++;if(r.expression!=='unknown')counts.known_expression_reference++;if(r.orientation!=='unknown'&&r.identity==='present')counts.orientation_reference++;return {id:r.id,source_sha256:r.sha256,time:r.time,referenceIdentity:r.identity,machineDecision:m.decision,identityAutomatic:'abstain',referenceOrientation:r.orientation,orientationAutomatic:'abstain',referenceExpression:r.expression,machineGeometry:m.cues,expressionAutomatic:'abstain',referenceGaze:r.gaze,gazeAutomatic:'abstain',target:'not-established',comparison:r.identity==='present'?(m.decision==='candidate'?'proposal-only':'missed-presence'):(m.decision==='candidate'?'unsafe-proposal':'correct-abstention')}})
 return {counts,rows,gates:{identification:counts.candidate_on_absent+counts.candidate_on_ambiguous===0&&counts.candidate_on_present===counts.present,orientation:false,expression:false,identity:false,personaAutomatic:false,datasets:false},automaticPromotion:false};
}
const is=(r,re)=>re.test(r.visible_cue)||re.test(r.object_context);
const field=(claim,ids,kind='observacao')=>({claim,evidenceIds:[...new Set(ids)],kind});
function makeClaims(rows){
 const yes=rows.filter(r=>r.identity==='present'),result=[];
 const visible=yes.filter(r=>texts(r.visible_cue)).map(r=>r.id);
 if(visible.length)result.push(field('Há pistas visuais explicitamente anotadas pelo analista. A interpretação permanece indeterminada.',visible));
 const context=yes.filter(r=>texts(r.object_context)).map(r=>r.id);
 if(context.length)result.push(field('Há contextos observados; não implicam memória, propriedade ou estado interno.',context));
 return result;
}
export function profile(data,opts={}){
 const c=compare(data);let reviewed=opts.mode==='review-proposal';need(!reviewed||opts.confirmedAnalyst===true,'Revisão explícita do analista requerida');
 const name=String(opts.name??'Personagem ficcional').trim();need(texts(name,64)&&/^[\p{L}\p{M}\p{N} ._-]+$/u.test(name),'Nome inválido');
 let rs=reviewed?data.reference.filter(r=>r.identity==='present'):[];
 const observations=reviewed?makeClaims(rs):[];
 const expressions=rs.filter(r=>r.expression!=='unknown').map(r=>({evidenceId:r.id,source_sha256:r.sha256,time:r.time,visibleExpression:r.expression,emotion:'interpretacao-nao-confirmada',observableOnly:true}));
 let hypotheses=[];
 const smiling=expressions.filter(r=>r.visibleExpression==='smile');
 if(new Set(smiling.map(r=>r.source_sha256)).size>=2)hypotheses.push(field('Estilo expressivo possivelmente brincalhão ou afetuoso em algumas situações; não é traço estável demonstrado.',smiling.map(r=>r.evidenceId),'hipotese'));
 const emotional=expressions.filter(r=>r.visibleExpression==='distress_like');if(emotional.length)hypotheses.push(field('Há expressão aparente de desconforto em uma cena; não se conclui emoção interna.',emotional.map(r=>r.evidenceId),'hipotese'));
 let ego=reviewed?{status:'rascunho-editorial',firstPerson:observations.map((z,i)=>({text:'Reconheço como parte do meu modelo ficcional a observação: '+z.claim,evidenceIds:z.evidenceIds})),unknown:['memórias episódicas não observadas','crenças e preferências internas','origem e história não observadas','diagnóstico psicológico','data/hora/local de nascimento']}:{status:'abstain',firstPerson:[],unknown:['identidade','corpo confirmado','capacidades','conhecimento de si','personalidade']};
 let datasets={boo:{state:'ausente',reason:'Nenhum banco autorizado de Boo localizado; não inferir tipos de pessoa.'},psychology:{state:'referencias-educacionais-apenas',reason:'Bibliografia de traços, não corpus validado ou teste aplicado.'},astrology:{state:'narrative-only',reason:'Presets narrativos não são base validada de personalidade. Não inferir mapa astral.'},localArchetypes:{state:'catalogo-editorial-local',count:null,usedForScoring:false},crossed:false};
 const output={schema:'emotion.fictional-persona.v2',name,nameSource:'nome declarado e editável',fictional:true,identity:{status:reviewed?'proposta-revisada-por-analista':'abstain',evidenceIds:rs.map(r=>r.id)},observations,expressions,hypotheses,ego,orientation:rs.filter(r=>r.orientation!=='unknown').map(r=>({id:r.id,orientation:r.orientation,gaze:r.gaze,target:r.target})),datasets,automaticTraining:false,machineLearningPromoted:false,userApprovalRequired:true,applied:false,comparison:c.counts};
 output.validation=refineDraft(output,rs);

 return output;
}

export function refineDraft(output,rows){
 const valid=new Set(rows.filter(r=>r.identity==='present').map(r=>r.id));
 const safe=(o)=>Array.isArray(o?.evidenceIds)&&o.evidenceIds.length>0&&o.evidenceIds.every(id=>valid.has(id));
 const iterations=[];
 for(let i=0;i<3;i++){
  const checks={evidence:output.observations.every(safe)&&output.ego.firstPerson.every(safe),hypotheses:output.hypotheses.every(o=>o.kind==='hipotese'&&safe(o)),expression:output.expressions.every(o=>valid.has(o.evidenceId)&&o.observableOnly===true&&o.emotion==='interpretacao-nao-confirmada'),target:output.orientation.every(o=>valid.has(o.id)&&o.target==='not-established'),dataset:output.datasets.crossed===false,notApplied:!output.applied&&output.userApprovalRequired===true};
  iterations.push({pass:i+1,checks});if(Object.values(checks).every(Boolean))break;
  // Strictly remove unsupported material: never add claims or infer a missing target.
  output.observations=output.observations.filter(safe);output.ego.firstPerson=output.ego.firstPerson.filter(safe);
  output.hypotheses=output.hypotheses.filter(o=>o.kind==='hipotese'&&safe(o));
  output.expressions=output.expressions.filter(o=>valid.has(o.evidenceId)&&o.observableOnly===true&&o.emotion==='interpretacao-nao-confirmada');
  output.orientation=output.orientation.filter(o=>valid.has(o.id)&&o.target==='not-established');
  output.datasets.crossed=false;output.applied=false;output.userApprovalRequired=true;
 }
 return {iterations,gate:iterations.at(-1).checks,technicalPass:Object.values(iterations.at(-1).checks).every(Boolean),homologated:false,reason:'Ausência de identidade/emoção automáticas completas e de corpus cruzado; requer revisão do responsável.'};
}

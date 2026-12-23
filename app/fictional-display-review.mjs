const schema='emotion.fictional-display-review.v1',roles=['leftEye','rightEye','mouth'],decisions=new Set(['geometry','visor-only','reject']);
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
const rect=x=>Array.isArray(x)&&x.length===4&&x.every(unit)&&x[2]>0&&x[3]>0&&x[0]+x[2]<=1.0001&&x[1]+x[3]<=1.0001;
const copy=a=>JSON.parse(JSON.stringify(a));
function rows(input){
 if(input?.schema!==schema||input.scope!=='fictional-screen-only'||!Array.isArray(input.rows)||input.rows.length>4096)throw Error('Formato ou escopo inválido');
 const ids=new Set();return input.rows.map(r=>{
  if(typeof r.source_sha256!=='string'||!/^[0-9a-f]{64}$/.test(r.source_sha256)||!Number.isFinite(r.sample)||r.sample<0||r.sample>86400||!decisions.has(r.decision)||!rect(r.box))throw Error('Observação inválida');
  const id=r.source_sha256+'@'+r.sample;if(ids.has(id))throw Error('Origem duplicada');ids.add(id);
  const parts={};for(const role of roles){
   const p=r.components?.[role];if(!p||!['geometry','abstain'].includes(p.decision))throw Error('Componente inválido');
   if(p.decision==='geometry'){if(!rect(p.bbox)||!Number.isFinite(p.aspect)||p.aspect<=0||p.aspect>200||!Number.isInteger(p.ink)||p.ink<=0)throw Error('Geometria inválida');parts[role]={decision:p.decision,bbox:copy(p.bbox),aspect:p.aspect,ink:p.ink};}
   else parts[role]={decision:'abstain'};
  }
  return {source_sha256:r.source_sha256,sample:r.sample,decision:r.decision,box:copy(r.box),parts};
 })
}
export function importDisplayReviews(input,{confirmed=false}={}){
 if(!confirmed)throw Error('Confirme revisão da geometria fictícia explícita; não importa candidatos automáticos');
 const data=rows(input), counts={rejected:0,visorOnly:0,geometryConfirmed:0,fullGeometry:0,eyesNarrow:0,mouthWide:0};
 const lessons=[];for(const r of data){
  if(r.decision==='reject'){counts.rejected++;continue;}
  if(r.decision==='visor-only'){counts.visorOnly++;continue;}
  counts.geometryConfirmed++;
  if(!roles.every(k=>r.parts[k].decision==='geometry'))continue;counts.fullGeometry++;
  const narrow=(r.parts.leftEye.aspect>1.7&&r.parts.rightEye.aspect>1.7), mouthWide=r.parts.mouth.aspect>2.2;
  counts.eyesNarrow+=narrow;counts.mouthWide+=mouthWide;
  lessons.push({source_sha256:r.source_sha256,sample:r.sample,shape:{eyesNarrow:narrow,mouthWide},scope:'operator-confirmed display shape only',status:'shadow-only'});
 }
 return {schema:'emotion.display-observation-bank.v1',scope:'fictional-screen-only',counts,lessons,applied:false,automaticTraining:false}
}

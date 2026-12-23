
/* Local geometric observations, not mind-reading. R3 receipts are unreviewed. */
const names=['leftEye','rightEye','mouth'];
const validBox=b=>Array.isArray(b)&&b.length===4&&b.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&b[2]>0&&b[3]>0&&b[0]+b[2]<=1.0001&&b[1]+b[3]<=1.0001;
const part=p=>p&&p.decision==='geometry'&&validBox(p.bbox)&&Number.isFinite(p.aspect)&&p.aspect>0&&p.aspect<=200;
export function summarizeObservations(input,{confirmed=false}={}){
 if(confirmed!==true)throw Error('Confirme o material ficticio autorizado antes de importar');
 if(!input||!Array.isArray(input.rows)||input.rows.length>4096)throw Error('Manifesto de candidatos invalido');
 const seen=new Set(),group=new Map(),counts={observations:0,fullGeometry:0,mouthWide:0,eyesNarrow:0,shapeChanges:0,comparablePairs:0,rejected:0};
 for(const r of input.rows){
  if(!r||!(/^[a-f0-9]{64}$/.test(r.source_sha256||''))||!Number.isFinite(r.sample)||r.sample<0||r.sample>86400||!validBox(r.box)||!r.components||!names.every(k=>r.components[k]&&['geometry','abstain'].includes(r.components[k].decision)&&(r.components[k].decision!=='geometry'||part(r.components[k]))))throw Error('Registro geometrico invalido');
  const k=r.source_sha256+'@'+r.sample;if(seen.has(k))throw Error('Observacao duplicada');seen.add(k);
  if(r.decision==='reject'){counts.rejected++;continue;}
  const f={sample:r.sample,parts:r.components};
  if(!group.has(r.source_sha256))group.set(r.source_sha256,[]);group.get(r.source_sha256).push(f);counts.observations++;
  if(names.every(k=>part(r.components[k])))counts.fullGeometry++;
  if(part(r.components.mouth)&&r.components.mouth.aspect>2.2)counts.mouthWide++;
  if(part(r.components.leftEye)&&part(r.components.rightEye)&&r.components.leftEye.aspect>1.7&&r.components.rightEye.aspect>1.7)counts.eyesNarrow++;
 }
 for(const rows of group.values()){rows.sort((a,b)=>a.sample-b.sample);for(let j=1;j<rows.length;j++){const a=rows[j-1],b=rows[j];if(b.sample-a.sample<.75||b.sample-a.sample>1.25)continue;const aa=a.parts.mouth,bb=b.parts.mouth;if(!part(aa)||!part(bb))continue;counts.comparablePairs++;if(Math.abs(Math.log(bb.aspect/aa.aspect))>.35)counts.shapeChanges++;}}
 return {schema:'emotion.fictional-persona-evidence.v1',scope:'fictional-display-geometry-only',clips:group.size,counts,evidence:[...group.entries()].map(([source_sha256,rows])=>({source_sha256,samples:rows.map(x=>x.sample)})),hypotheses:[{id:'variabilidade-geometrica',decision:group.size>=3&&counts.comparablePairs>=15?'proxy-observado':'abstain',description:'Variacao de aspecto geometrico da boca nos candidatos; nao comprova fala, emocao ou personalidade.',confidence:'nao calibrada',value:counts.comparablePairs?counts.shapeChanges/counts.comparablePairs:null}],contextTraits:{decision:'abstain',reason:'Sem contexto comportamental anotado independentemente'},automaticTraining:false,applied:false,humanReviewRequired:true};
}


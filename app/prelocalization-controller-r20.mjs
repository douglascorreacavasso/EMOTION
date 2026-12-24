/* R20 experimental: read-only draft -> explicit volatile R17 anchor. No session persistence. */
import{suggestLCD19,confirmDraft19}from'./ambiguity-r19.mjs';
import{makePatternAnchor}from'./anchored-pattern-r17.mjs';
const SUBJECT='synthetic-fictional-lcd';
const validHash=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
function context(read){
 const c=read();
 if(!c||c.eligible!==true||c.declared!==true||c.consent!==true||!c.session||!Number.isSafeInteger(c.generation)||!validHash(c.sourceHash)||!Number.isFinite(c.time)||c.time<0||typeof c.annotationState!=='string')throw Error('Declare LCD genérico sintético/autoral, pause a fonte autorizada e libere a âncora anterior.');
 return {...c};
}
const matches=(a,b)=>a.session===b.session&&a.generation===b.generation&&a.sourceHash===b.sourceHash&&a.time===b.time&&a.annotationState===b.annotationState;
function frame(capture){
 const f=capture();
 if(!f||!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<48||f.height<48||f.width>320||f.height>320||!(f.data instanceof Uint8Array||f.data instanceof Uint8ClampedArray)||f.data.length!==f.width*f.height*4)throw Error('Quadro sintético RGBA inválido ou fora do limite 320.');
 return {width:f.width,height:f.height,data:new Uint8ClampedArray(f.data)};
}
async function digest(f){
 const payload=new Uint8Array(8+f.data.length),d=new DataView(payload.buffer);
 d.setUint32(0,f.width);d.setUint32(4,f.height);payload.set(f.data,8);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',payload)),v=>v.toString(16).padStart(2,'0')).join('');
}
function boxes(f,p){return ['body','visor'].map(role=>{const[x,y,w,h]=p[role];return{role,status:'visible',shape:'rect',points:[[x/f.width,y/f.height],[(x+w)/f.width,(y+h)/f.height]]}})}
export function createPrelocalizationController({readContext,capture,installAnchor}){
 if([readContext,capture,installAnchor].some(fn=>typeof fn!=='function'))throw Error('Callbacks locais obrigatórios');
 let epoch=0,pending=null,busy=false;
 function cancel(){epoch++;pending=null;busy=false}
 function live(t,c){if(t!==epoch||!matches(context(readContext),c))throw Error('Proposta cancelada: fonte, quadro, consentimento ou anotação mudou.');}
 function preview(){
  if(!pending)return null;
  try{live(pending.epoch,pending.context);return {time:pending.context.time,annotations:structuredClone(pending.annotations)}}catch{cancel();return null}
 }
 async function propose(){
  if(busy)throw Error('Operação de proposta já em andamento.');
  const c=context(readContext),t=++epoch;pending=null;busy=true;
  try{
   const f=frame(capture),h=await digest(f);live(t,c);
   const p=suggestLCD19(f,{subject:SUBJECT});live(t,c);
   if(p.decision!=='candidate')return {state:'abstain',reason:p.reason};
   pending={context:c,epoch:t,hash:h,proposal:p,annotations:boxes(f,p)};
   return {state:'draft',annotations:structuredClone(pending.annotations)};
  }finally{if(t===epoch)busy=false}
 }
 async function confirm({confirmed=false}={}){
  if(confirmed!==true||!pending||busy)throw Error('Confirmação explícita de uma proposta válida necessária.');
  const p=pending,t=epoch,c=p.context;busy=true;
  try{
   live(t,c);const f=frame(capture),h=await digest(f);live(t,c);
   if(h!==p.hash)throw Error('Pixels do quadro mudaram; solicite nova proposta.');
   const annotations=confirmDraft19(f,p.proposal,{confirmed:true,subject:SUBJECT});
   const anchor=makePatternAnchor(f,annotations);
   live(t,c); // synchronous trusted callback, no await between final check and installation
   installAnchor(anchor,c.time);pending=null;
   return {state:'anchored-volatile',time:c.time};
  }catch(e){if(t===epoch)pending=null;throw e}
  finally{if(t===epoch)busy=false}
 }
 return {propose,confirm,cancel,preview,get busy(){return busy}};
}

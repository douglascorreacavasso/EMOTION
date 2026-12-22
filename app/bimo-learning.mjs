export const PRESETS=Object.freeze(['contido','neutro','amplo']);
const KEYS=['durationRatio','motionDemand','holdRatio','priorMotion','overlap','continuityCost'];
const level=[.26,.52,.78], MAX=4096;
const id=s=>typeof s==='string' && /^[a-z0-9][a-z0-9_-]{0,47}$/.test(s);
const origins=new Set(['avatar-local','hip-roboficina-import','synthetic-fixture']);
const provenanceValid=p=>p&&p.schema==='emotion.avatar-session.v1'&&origins.has(p.origin)&&p.virtual===true&&id(p.sessionId)&&Number.isSafeInteger(p.seed)&&p.seed>=0&&typeof p.receiptSha256==='string'&&/^[0-9a-f]{64}$/.test(p.receiptSha256);
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
const valid=f=>f&&id(f.rigFamily)&&id(f.sceneFamily)&&KEYS.every(k=>unit(f[k]));
const pick=a=>a.indexOf(Math.max(...a));
const safe=(f,i)=>i===0||(f.overlap<=.76&&level[i]<=.40+.56*f.durationRatio&&f.continuityCost*level[i]<=.48);
const normalized=f=>KEYS.map(k=>2*f[k]-1);
function prior(f) {
  const t=.34+.29*f.motionDemand+.13*f.durationRatio-.13*f.overlap-.05*f.holdRatio;
  return PRESETS.map((_,i)=>safe(f,i)?-Math.abs(level[i]-t)-.12*Math.abs(level[i]-f.priorMotion):-100);
}
export function presetBaseline(f){return valid(f)?PRESETS[pick(prior(f))]:'contido';}
function rng(seed){let n=seed>>>0||1;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};}
const sm=z=>{const p=z.map(x=>Math.exp(x-Math.max(...z)));const s=p.reduce((a,b)=>a+b,0);return p.map(x=>x/s);};
function network(h,seed) {
  const r=rng(seed), row=(n,k)=>Array.from({length:n},()=> (r()*2-1)*k);
  return {hidden:h, a:Array.from({length:h},()=>row(7,.45)),b:Array.from({length:3},()=>row((h||6)+1,h?.18:.05))};
}
function forward(n,x,allowed=[true,true,true]){
  const z=n.hidden?n.a.map(w=>Math.tanh(w[6]+x.reduce((s,v,i)=>s+v*w[i],0))):x;
  const y=sm(n.b.map((w,k)=>allowed[k]?w[z.length]+z.reduce((s,v,i)=>s+v*w[i],0):-1000));
  return [z,y];
}
function learn(n,x,label,lr,allowed){
  const [z,p]=forward(n,x,allowed),e=p.map((v,i)=>v-(label===i?1:0));
  if(n.hidden) for(let j=0;j<z.length;j++){
    const d=(1-z[j]*z[j])*e.reduce((s,v,i)=>s+v*n.b[i][j],0);
    for(let k=0;k<7;k++) n.a[j][k]-=lr*(d*(x[k]??1)+.0007*n.a[j][k]);
  }
  for(let i=0;i<3;i++)for(let j=0;j<=z.length;j++)n.b[i][j]-=lr*(e[i]*(z[j]??1)+.0007*n.b[i][j]);
}
function fit(rows,h=12,seed=2719,epochs=85){
  const n=network(h,seed), r=rng(seed+2);
  for(let t=0;t<epochs;t++){
    const order=Array.from({length:rows.length},(_,i)=>i);
    for(let i=order.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    for(const index of order){const {features,label}=rows[index];learn(n,normalized(features),label,.035/(1+.027*t),PRESETS.map((_,i)=>safe(features,i)));}
  }
  return n;
}
const sets=(rows,key)=>[...new Set(rows.map(v=>v.features[key]))].sort();
function supported(rows){return {rigs:sets(rows,'rigFamily'),scenes:sets(rows,'sceneFamily'),pairs:Object.fromEntries([...new Set(rows.map(v=>v.features.rigFamily+'|'+v.features.sceneFamily))].sort().map(k=>[k,rows.filter(v=>v.features.rigFamily+'|'+v.features.sceneFamily===k).length]))};}
const probs=(n,f)=>forward(n,normalized(f),PRESETS.map((_,i)=>safe(f,i)))[1];
function candidate(rows,h){return {schema:1,scope:'technical-avatar-only',status:'shadow-only',support:supported(rows),sources:[...new Set(rows.map(x=>x.sourceId))].sort(),net:fit(rows,h)};}
export function suggestShadow(features,model) {
  const fallback=(reason)=>({status:'fallback',reason,preset:presetBaseline(features),score:null,applied:false});
  if(!valid(features))return fallback('invalid-technical-features');
  if(!model||model.status!=='shadow-only'||model.schema!==1||model.net?.hidden!==12)return fallback('no-shadow-model');
  if((model.support?.pairs?.[features.rigFamily+'|'+features.sceneFamily]??0)<12)return fallback('out-of-support');
  const p=probs(model.net,features);
  const index=pick(p), ranked=[...p].sort((a,b)=>b-a);
  if(!unit(ranked[0])||ranked[0]<.58||ranked[0]-ranked[1]<.12)return fallback('uncertain');
  return {status:'shadow',reason:'technical-criteria-only',preset:PRESETS[index],score:p[index],applied:false};
}
// Generador proprio. Rótulo por avaliação de uma trajetória prevista fora das features;
// família/identificadores nunca são entradas numéricas da rede.
function fixtures(split,N,seed,shift=false) {
  const r=rng(seed);
  return Array.from({length:N},(_,j)=>{
    const a=j%5,b=Math.floor(j/5)%4;
    const f={rigFamily:split+'-rig'+a,sceneFamily:split+'-cena'+b};
    for(const k of KEYS)f[k]=.08+.84*r();
    const responsiveness=.93+.034*a, sceneBeat=.93+.039*b;
    const mk=i=>{
      const l=level[i], target=(.25+.64*f.motionDemand)*sceneBeat;
      let tracking=0;
      for(let t=0;t<20;t++){
        const u=(t+.5)/20, envelope=Math.sin(Math.PI*u)**(.7+f.holdRatio);
        tracking+=(l*responsiveness*envelope-target*envelope)**2/20;
      }
      const overload=Math.max(0,l*(1+1.8*f.priorMotion*f.continuityCost)-(.62+.5*f.durationRatio));
      return 5*tracking+.65*overload**2+.14*f.overlap*l+(shift? .42*(l-.34)**2:0);
    };
    const costs=level.map((_,i)=>safe(f,i)?mk(i):99);
    return {id:split+'-'+j,sourceId:'synthetic-'+split,features:f,label:costs.indexOf(Math.min(...costs))};
  });
}
function metrics(rows,fn) {
  let correct=0,brier=0,covered=0,veto=0;
  for(const {features:f,label} of rows){const p=fn(f), i=pick(p); correct+=i===label;veto+=!safe(f,i);brier+=p.reduce((s,v,j)=>s+(v-(j===label?1:0))**2,0)/3;covered+=Math.max(...p)>=.58;}
  return {accuracy:correct/rows.length,brier:brier/rows.length,coverage:covered/rows.length,count:rows.length,guardViolations:veto};
}
const nativeProb=f=>sm(prior(f).map(v=>v*9));
export function runBenchmark(){
  const train=fixtures('train',800,3303), validation=fixtures('val',240,983), test=fixtures('test',360,764), shift=fixtures('shift',360,12300,true);
  const partitions=[train,validation,test,shift];
  const disjoint=['rigFamily','sceneFamily'].every(k=>new Set(partitions.flatMap(r=>sets(r,k))).size===partitions.reduce((n,r)=>n+sets(r,k).length,0));
  const linear=fit(train,0), model=candidate(train,12), shuffled=fit(train.map((v,i)=>({...v,label:train[(i+155)%train.length].label})).filter(v=>safe(v.features,v.label)),12);
  const shadow=metrics(test,f=>probs(model.net,f)), baseline=metrics(test,f=>probs(linear,f)), native=metrics(test,nativeProb);
  return {schema:1,trainCount:train.length,validationCount:validation.length,testCount:test.length,baseline,shadow,native,
    validation:{shadow:metrics(validation,f=>probs(model.net,f)),baseline:metrics(validation,f=>probs(linear,f))},
    controls:{familySplitsDisjoint:disjoint,shuffled:metrics(test,f=>probs(shuffled,f)),shift:{shadow:metrics(shift,f=>probs(model.net,f)),baseline:metrics(shift,f=>probs(linear,f)),native:metrics(shift,nativeProb)},liveOutOfSupport:test.every(r=>suggestShadow(r.features,model).status==='fallback')},
    decision:'shadow-only',model};
}
export async function contentHash(x){const b=new TextEncoder().encode(JSON.stringify(x));return [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',b))].map(n=>n.toString(16).padStart(2,'0')).join('');}
// session state. Host persists metadata locally if approved; never default to export/sync.
// The registry accepts only approved source IDs and explicit confirmation for each review.
export function createReviewStore(){
  const grants=new Set(),reviews=new Map(),models=new Map();let active=null;
  return Object.freeze({
    authorize(sourceId,{confirmed=false}={}){if(!id(sourceId)||!confirmed)return false;grants.add(sourceId);return true;},
    recordReview({reviewId,sourceId,features,preferredPreset,confirmed,provenance}={}){
      if(!confirmed||!id(reviewId)||!grants.has(sourceId)||!valid(features)||!provenanceValid(provenance)||reviews.size>=MAX)return false;
      const label=PRESETS.indexOf(preferredPreset);if(label<0||!safe(features,label)||reviews.has(reviewId))return false;
      const copy={rigFamily:features.rigFamily,sceneFamily:features.sceneFamily};for(const k of KEYS)copy[k]=features[k];
      const {schema,origin,virtual,sessionId,seed,receiptSha256}=provenance;
      reviews.set(reviewId,{id:reviewId,sourceId,features:copy,label,provenance:{schema,origin,virtual,sessionId,seed,receiptSha256}});return true;
    },
    async train({parentId=null}={}){
      if(parentId&&(!models.has(parentId)||models.get(parentId).invalid))return null;
      if(reviews.size<36||models.size>=16||new Set([...reviews.values()].map(r=>r.label)).size<2)return null;
      const rows=[...reviews.values()], model=candidate(rows,12);
      const digest=await contentHash({model,parentId,reviews:rows});
      if(model.sources.some(s=>!grants.has(s))||(parentId&&models.get(parentId)?.invalid)||rows.some(r=>reviews.get(r.id)!==r))return null;
      models.set(digest,{model,parentId,invalid:false});return digest;
    },
    selectShadow(digest){if(!models.has(digest)||models.get(digest).invalid)return false;active=digest;return true;},
    rollback(){const parent=models.get(active)?.parentId;active=parent&&models.has(parent)&&!models.get(parent).invalid?parent:null;return active;},
    revoke(sourceId){
      grants.delete(sourceId);for(const [k,r] of reviews)if(r.sourceId===sourceId)reviews.delete(k);
      let changed=true;while(changed){changed=false;for(const entry of models.values())if(!entry.invalid&&(entry.model.sources.includes(sourceId)||(entry.parentId&&models.get(entry.parentId)?.invalid))){entry.invalid=true;entry.model=null;changed=true;}}
      if(active&&models.get(active).invalid)active=null;
    },
    suggest(features){return suggestShadow(features,models.get(active)?.model);},
    status(){return {active,reviewCount:reviews.size,counts:{valid:[...models.values()].filter(v=>!v.invalid).length,invalid:[...models.values()].filter(v=>v.invalid).length},mode:'shadow-only'};}
  });
}
export function verifyGradient(){
  const n=network(3,71), x=[.1,-.2,.3,.7,-.8,.01], eps=1e-5;
  const loss=()=>-Math.log(forward(n,x)[1][2]);const before=n.a[1][2];
  n.a[1][2]=before+eps;const high=loss();n.a[1][2]=before-eps;const low=loss();n.a[1][2]=before;
  const numeric=(high-low)/(2*eps);learn(n,x,2,.001,[true,true,true]);
  const analytic=(before-n.a[1][2])/.001-.0007*before;
  return Math.abs(analytic-numeric);
}


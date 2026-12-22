// Virtual face for fictional avatars. Vocabulary and data deliberately have no sensor/hardware bindings.
const D=(x,y)=>Object.freeze([x,y]);
export const POINTS=Object.freeze({
  bL0:D(.22,.32),bL1:D(.31,.30),bL2:D(.42,.32),bR0:D(.58,.32),bR1:D(.69,.30),bR2:D(.78,.32),
  l0:D(.23,.45),l1:D(.32,.41),l2:D(.42,.45),l3:D(.32,.48),
  r0:D(.58,.45),r1:D(.68,.41),r2:D(.77,.45),r3:D(.68,.48),
  m0:D(.35,.64),m1:D(.50,.61),m2:D(.65,.64),m3:D(.50,.67),jaw:D(.50,.81),
});
const row=(label,region,effect)=>Object.freeze({label,region,effect:Object.freeze(effect)});
export const CHANNELS=Object.freeze({
  mandible:row('Abertura da boca','boca e mandíbula',{m1:D(0,-.025),m3:D(0,.075),jaw:D(0,.09)}),
  smileL:row('Curva da boca E','boca esquerda',{m0:D(-.035,-.065),m1:D(-.005,-.012)}),
  smileR:row('Curva da boca D','boca direita',{m2:D(.035,-.065),m1:D(.005,-.012)}),
  browL:row('Arco da sobrancelha E','sobrancelha esquerda',{bL0:D(0,-.029),bL1:D(0,-.076),bL2:D(0,-.036)}),
  browR:row('Arco da sobrancelha D','sobrancelha direita',{bR0:D(0,-.036),bR1:D(0,-.076),bR2:D(0,-.029)}),
  blinkL:row('Abertura da pálpebra E','olho esquerdo',{l1:D(0,.028),l3:D(0,-.022)}),
  blinkR:row('Abertura da pálpebra D','olho direito',{r1:D(0,.028),r3:D(0,-.022)}),
  focus:row('Direção do olhar','olhos virtuais',{l1:D(.011,0),l3:D(.011,0),r1:D(.011,0),r3:D(.011,0)}),
});
const ids=Object.keys(CHANNELS);
const own=(o,k)=>Object.hasOwn(o,k);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
const good=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function defaultRig(){
  return {schema:'emotion.virtual-face-config.v1',channels:Object.fromEntries(ids.map(id=>[id,{raw:0,weight:1,low:-1,center:0,high:1,calibrated:false}]))};
}
export function validateRig(x){
  if(!exact(x,['schema','channels'])||x.schema!=='emotion.virtual-face-config.v1'||!exact(x.channels,ids))throw Error('Configuração de rig fora do contrato.');
  for(const id of ids){const a=x.channels[id];
    if(!exact(a,['raw','weight','low','center','high','calibrated'])||
      ![a.raw,a.low,a.center,a.high].every(n=>good(n,-1,1))||!good(a.weight,0,1)||!(a.center-a.low>=.05&&a.high-a.center>=.05)||typeof a.calibrated!=='boolean')throw Error('Canal '+id+': informe mínimo, neutro e máximo com separação de pelo menos 0,05, e peso entre 0 e 1.');
  }return x;
}
export function setChannel(config,id,patch){
  validateRig(config);
  if(!ids.includes(id)||!patch||Array.isArray(patch)||typeof patch!=='object'||Object.keys(patch).some(k=>!own(config.channels[id],k)))throw Error('Canal ou alteração fora do contrato.');
  const p=structuredClone(config);p.channels[id]={...p.channels[id],...patch};return validateRig(p);
}
export function tune(c){
  const outside=c.raw<c.low||c.raw>c.high;
  const raw=clamp(c.raw,c.low,c.high),side=raw>=c.center?c.high-c.center:c.center-c.low;
  const normalized=clamp((raw-c.center)/side,-1,1);
  const deadzone=.03, n=Math.abs(normalized)<=deadzone?0:Math.sign(normalized)*(Math.abs(normalized)-deadzone)/(1-deadzone);
  return {weight:c.weight,effective:n*c.weight,uncertainty:outside?'fora_da_faixa':c.calibrated?'marcos_declarados':'sem_marcos',outside};
}
export function deform(config){
  validateRig(config);
  const coords=Object.fromEntries(Object.entries(POINTS).map(([k,v])=>[k,[...v]])),controls={},clipped=[];
  for(const id of ids){
    const t=tune(config.channels[id]);controls[id]=t;
    for(const [k,[x,y]] of Object.entries(CHANNELS[id].effect)){
      coords[k][0]+=x*t.effective;coords[k][1]+=y*t.effective;
    }
  }
  for(const [id,p] of Object.entries(coords)){
    const base=POINTS[id], span=.12;
    for(let c=0;c<2;c++){
      const q=clamp(p[c],Math.max(.02,base[c]-span),Math.min(.98,base[c]+span));
      if(Math.abs(p[c]-q)>1e-12)clipped.push(id);p[c]=q;
    }
  }
  const gaps={left:coords.l3[1]-coords.l1[1],right:coords.r3[1]-coords.r1[1],mouth:coords.m3[1]-coords.m1[1]};
  for(const [g,[top,bottom,min]] of Object.entries({left:['l1','l3',.013],right:['r1','r3',.013],mouth:['m1','m3',.009]})){
    if(gaps[g]<min){coords[bottom][1]=coords[top][1]+min;gaps[g]=min;clipped.push(g);}
  }
  return {points:coords, controls, gaps, clamped:[...new Set(clipped)], mode:'avatar_ficticio'};
}
export function lcdPreview(base,config){
  const r=deform(config),u=id=>r.controls[id].effective;
  return {...base,eye:clamp(base.eye+.27*(r.gaps.left+r.gaps.right-.14)-.23*Math.max(0,u('blinkL'),u('blinkR')),.06,1),
    mouth:clamp(base.mouth+.45*u('mandible')+.22*(u('smileL')+u('smileR')),-1,1),
    asym:clamp(base.asym+.36*(u('smileL')-u('smileR')),-.8,.8),
    brow:clamp(base.brow+.4*(u('browL')+u('browR')),-1,1),
    look:clamp(base.look+.6*u('focus'),-1,1)};
}
export function rigExport(config){
  const d=deform(config);
  return {schema:'emotion.virtual-face-preview.v1',kind:'avatar-ficticio',space:'normalizado-2d',controls:Object.fromEntries(ids.map(id=>[id,{region:CHANNELS[id].region,effective:d.controls[id].effective,uncertainty:d.controls[id].uncertainty}])),points:d.points};
}


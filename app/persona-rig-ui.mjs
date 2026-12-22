import {CHANNELS,defaultRig,validateRig,setChannel,deform,rigExport} from './persona-rig.mjs';
const el=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n;};
const svg=(tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const outline=[['bL0','bL1','bL2'],['bR0','bR1','bR2'],['l0','l1','l2','l3','l0'],['r0','r1','r2','r3','r0'],['m0','m1','m2','m3','m0'],['m0','jaw','m2']];
export function rigImage(config,color='#f8b44e'){
  const d=deform(config),root=svg('svg',{viewBox:'0 0 100 100',role:'img','aria-label':'Malha normalizada de avatar fictício',class:'rig-image'});
  const safe=/^#[a-f0-9]{6}$/i.test(color)?color:'#f8b44e';
  root.append(svg('rect',{x:0,y:0,width:100,height:100,rx:8,fill:'#0c1715'}));
  root.append(svg('ellipse',{cx:50,cy:52,rx:37,ry:39,fill:'#132723',stroke:'#49796c','stroke-width':.5}));
  root.append(svg('path',{d:'M50 13V92 M13 51H87',stroke:'#254139','stroke-width':.34,'stroke-dasharray':'1,2'}));
  for(const ids of outline)root.append(svg('polyline',{points:ids.map(id=>d.points[id].map(x=>x*100).join(',')).join(' '),stroke:safe,'stroke-width':.8,fill:'none','stroke-linejoin':'round'}));
  for(const [x,y] of Object.values(d.points))root.append(svg('circle',{cx:x*100,cy:y*100,r:1.05,fill:'#9ff4de',stroke:'#132723','stroke-width':.16}));
  return root;
}
export function renderRig({desk,project,save,message,canExport}){
  let cfg=structuredClone(project.rig??defaultRig()), selected='mandible', previewText='';
  validateRig(cfg);
  const active=project.versions.find(v=>v.id===project.activeVersion);
  const wrap=el('div');wrap.className='rig-wrap panel';
  const title=el('h2','Malha facial do avatar');
  const copy=el('p','Controles virtuais normalizados, associação à região declarada pelo autor. Sem câmera, biometria ou dispositivo físico. A incerteza indica somente a qualidade dos marcos de calibração informados; não mede emoção.');
  const view=el('div'),controls=el('div');view.className='rig-view';controls.className='rig-controls';
  const grid=el('div');grid.className='rig-grid';grid.append(view,controls);
  const mode=el('output');mode.id='rig-status';
  const exportView=el('pre');exportView.hidden=true;
  const channel=el('select');channel.id='rig-channel';for(const [id,c] of Object.entries(CHANNELS)){const op=el('option',c.label);op.value=id;channel.append(op);}
  function label(name,node){const n=el('label',name);n.append(node);return n;}
  function input(id,type,min,max,step){const b=el('input');b.id=id;b.type=type;b.min=min;b.max=max;b.step=step;return b;}
  function button(id,name){const b=el('button',name);b.id=id;b.type='button';return b;}
  const raw=input('rig-raw','range',-1,1,.01), weight=input('rig-weight','range',0,1,.01),
    low=input('rig-low','number',-1,1,.01),center=input('rig-center','number',-1,1,.01),high=input('rig-high','number',-1,1,.01);
  const info=el('p'),calibrate=button('rig-calibrate','Confirmar marcos deste canal'),clear=button('rig-reset','Restaurar neutro'),commit=button('rig-save','Salvar rig local'),
    prep=button('rig-check-export','Prévia JSON virtual'), download=button('rig-download','Baixar JSON virtual');
  download.disabled=true;
  controls.append(label('Canal virtual',channel),info,label('Entrada virtual (-1 a 1)',raw),label('Peso do canal (0 a 1)',weight),label('Mínimo',low),label('Neutro',center),label('Máximo',high),calibrate,clear,commit,prep,download);
  wrap.append(title,copy,grid,mode,exportView);desk.replaceChildren(wrap);
  const err=e=>message(e.message||String(e),true);
  function paint(){
    const v=cfg.channels[selected], d=deform(cfg),q=d.controls[selected];
    channel.value=selected;raw.value=v.raw;weight.value=v.weight;low.value=v.low;center.value=v.center;high.value=v.high;
    info.textContent='Região declarada: '+CHANNELS[selected].region+'. Vértices: '+Object.keys(CHANNELS[selected].effect).join(', ');
    mode.textContent='Canal '+selected+' · ganho efetivo '+q.effective.toFixed(3)+' · '+({sem_marcos:'calibração não confirmada',fora_da_faixa:'fora dos marcos (limitado)',marcos_declarados:'marcos declarados pelo autor'}[q.uncertainty])+(d.clamped.length?' · limites geométricos aplicados':'');
    view.replaceChildren(rigImage(cfg,active?.color));
  }
  const change=(patch)=>{try{cfg=setChannel(cfg,selected,patch);previewText='';exportView.hidden=true;download.disabled=true;paint();}catch(e){err(e)}};
  channel.onchange=()=>{selected=channel.value;paint()};
  raw.oninput=()=>change({raw:Number(raw.value)});
  weight.oninput=()=>change({weight:Number(weight.value)});
  calibrate.onclick=()=>change({low:Number(low.value),center:Number(center.value),high:Number(high.value),calibrated:true});
  clear.onclick=()=>{cfg=defaultRig();previewText='';exportView.hidden=true;download.disabled=true;paint();};
  commit.onclick=async()=>{try{await save(cfg);message('Rig virtual salvo.');}catch(e){err(e)}};
  prep.onclick=async()=>{try{await canExport();previewText=JSON.stringify(rigExport(cfg),null,2);exportView.textContent=previewText;exportView.hidden=false;download.disabled=false;}catch(e){err(e)}};
  download.onclick=async()=>{try{
    await canExport();if(!previewText)return;
    const u=URL.createObjectURL(new Blob([previewText],{type:'application/json'}));const a=el('a');a.href=u;a.download='emotion-rig-facial-virtual.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),600);
  }catch(e){err(e)}};
  paint();
}


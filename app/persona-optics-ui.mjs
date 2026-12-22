import * as C from './persona-core.mjs';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const select=id=>{const n=el('select');n.id=id;return n;};
function option(n,value,text){const o=el('option',text);o.value=value;n.append(o);}
function label(text,n){const l=el('label',text);l.append(n);if(n.type==='checkbox')l.className='p-check';return l;}
function input(id,type){const i=el('input');i.id=id;i.type=type;return i;}
const btn=(id,t)=>{const b=el('button',t);b.id=id;b.type='button';return b;};
const action=(b,f,on)=>b.addEventListener('click',()=>{Promise.resolve().then(f).catch(e=>on(e.message,true));});
const sec=(t)=>{const s=el('section');s.className='panel';s.append(el('h2',t));return s;};
function dl(text){const u=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=el('a');a.href=u;a.download='emotion-observacoes-tecnicas.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),600);}
export function renderOpticalStudio({desk,state,active,act,notice,manual,assertCurrent}){
 const project=active(), owns=project.sources.filter(s=>s.display&&!s.revoked);
 const first=sec('Biblioteca técnica por personagem');
 first.append(el('p','Só observações de avatar geométrico fictício. Sem captura ou envio de vídeo, rosto/voz de pessoa ou estado mental. Motores nativos rodaram separadamente sobre fixture sintética.'));
 first.append(el('p','OTA: pose da câmera RGB-D virtual calibrada. OCROTA: contorno 2D com abstenção. VOTRA: direção relativa de profundidade, sem unidade física nem ajuste automático.'));
 const a=el('a','Baixar prova Bimo sintético (apenas JSON)');a.href='evidence/bimo-optics-v11/observacoes-bimo.json';a.download='observacoes-bimo.json';
 const manualBtn=btn('op-manual','Abrir Rig Facial manual');action(manualBtn,manual,notice);
 const fields=el('div');fields.className='p-fields';
 const src=select('op-source');option(src,'','Escolha uma fonte ativa');for(const s of owns)option(src,s.id,s.label);
 const file=input('op-file','file'),hash=input('op-hash','text'),auth=input('op-authorized','checkbox');file.accept='.json,application/json';hash.maxLength=64;
 const upload=btn('op-import','Conferir e vincular observações');
 fields.append(label('Fonte autorizada para este personagem',src),label('Arquivo JSON, sem vídeo',file),label('SHA-256 esperado (opcional)',hash),label('Confirmo autorização e fixture geométrica fictícia',auth),upload);
 first.append(a,el('p','Se o contorno estiver ocluído ou ambíguo, mantenha o rig manual.'),manualBtn,fields);
 action(upload,async()=>{
   const f=file.files[0],sourceId=src.value,expected=hash.value.trim().toLowerCase();
   if(!f||f.size>256*1024||!sourceId||!auth.checked)throw Error('Selecione fonte e JSON de até 256 KiB e confirme a autorização.');
   if(expected&&!/^[a-f0-9]{64}$/.test(expected))throw Error('SHA-256 malformado.');
   const t=await f.text();if(active().id!==project.id||!desk.contains(first))return;
   await act(s=>C.attachOpticalEvidence(s,t,sourceId,expected),'Relatório conferido. Repetidos não geram novo vínculo.');
 },notice);
 const second=sec('Revisão da prova e prévia de fusão');const picker=select('op-library'),body=el('div');body.id='op-details';
 const list=C.opticalLibrary(state());option(picker,'','Escolha uma prova vinculada');
 for(const item of list)option(picker,item.id,item.body.runId+' · '+item.sha256.slice(0,12));
 if(list.length)picker.value=list.at(-1).id;
 function draw(){
  body.replaceChildren();const item=list.find(q=>q.id===picker.value);
  if(!item){body.append(el('p','Nenhuma prova selecionada. O rig manual continua disponível.'));return;}
  const info=el('p',item.knownFixture?'Fixture Bimo conhecida: SHA-256 conferido com a prova publicada.':'Integridade conferida; a origem permanece declarada e sem autenticação.');info.id='op-proof-label';body.append(info);
  for(const e of item.body.engines)body.append(el('p',e.id+' · '+(e.executed?'executado no ensaio':'não executado')+' · '+e.mode+' · '+e.commit.slice(0,10)));
  const ok=item.body.observations.filter(x=>x.decision==='accept');
  const stats=el('p',item.body.observations.length+' observações · '+ok.length+' aceitas · '+(item.body.observations.length-ok.length)+' abstenções');stats.id='op-stats';body.append(stats);
  const detail=el('details'), pre=el('pre',JSON.stringify(item.body.observations,null,2));detail.append(el('summary','Revisar quadros, bbox e motivos de abstenção'),pre);body.append(detail);
  const exp=btn('op-export','Exportar prova técnica JSON');action(exp,async()=>{await assertCurrent();dl(await C.exportOpticalEvidence(state(),item.id));},notice);body.append(exp);
  const controls=el('div');controls.className='p-fields';controls.append(el('h3','Variação de altura do olho LCD'),el('p','Selecione dois quadros aprovados e um canal de pálpebra virtual. O braço é somente uma observação; nenhum resultado infere emoção ou controla dispositivo.'));
  const a=select('op-neutral'),b=select('op-target'),channel=select('op-channel'),factor=input('op-scale','number');factor.min=0;factor.max=1;factor.step=.1;factor.value='0.5';
  for(const q of ok.filter(t=>t.region==='olho-lcd'&&t.engine==='OCROTA')){const t='Quadro '+q.frame+' · altura '+q.bbox[3];option(a,String(q.frame),t);option(b,String(q.frame),t);}
  option(channel,'blinkL','Pálpebra virtual E');option(channel,'blinkR','Pálpebra virtual D');
  const preview=btn('op-review','Gerar prévia'),apply=btn('op-apply','Confirmar ajuste virtual'),undo=btn('op-undo','Reverter ajuste óptico'),keep=input('op-keep','checkbox'),diff=el('pre');diff.id='op-overlay';
  undo.disabled=!project.opticalRig;
  let draft;
  function clear(){draft=null;diff.hidden=true;keep.checked=false;keep.disabled=true;apply.disabled=true;}
  clear();for(const node of [a,b,channel,factor])node.addEventListener('input',clear);
  action(preview,()=>{
    clear();draft=C.previewOpticalRig(state(),{evidenceId:item.id,neutralFrame:Number(a.value),targetFrame:Number(b.value),channel:channel.value,scale:Number(factor.value)});
    diff.textContent=JSON.stringify({canal:draft.channel,antes:draft.before,proposta:draft.after,aplicado:false},null,2);diff.hidden=false;keep.disabled=draft.after<=draft.before+1e-8;
    if(keep.disabled)notice('Sem redução de altura. Inverta os quadros ou mantenha o modo manual.');
  },notice);
  keep.onchange=()=>{apply.disabled=!draft||!keep.checked;};
  action(apply,()=>draft&&keep.checked?act(s=>C.confirmOpticalRig(s,draft),'Ajuste técnico confirmado no avatar fictício.'):null,notice);
  action(undo,()=>act(C.rollbackOpticalRig,'Ajuste óptico desfeito.'),notice);
  controls.append(label('Quadro neutro manual',a),label('Quadro de comparação',b),label('Canal virtual',channel),label('Peso do autor (0–1)',factor),preview,diff,label('Revisei a prévia e confirmo o ajuste',keep),apply,undo);
  body.append(controls);
 }
 picker.onchange=draw;draw();second.append(label('Prova autorizada do projeto atual',picker),body);
 desk.replaceChildren(first,second);
}


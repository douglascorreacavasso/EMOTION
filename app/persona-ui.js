import {renderOpticalStudio} from './persona-optics-ui.mjs';
import {renderRig} from './persona-rig-ui.mjs';
import * as core from './persona-core.mjs';
import { CODES16, SIGNS, parseEditorial, proposeEditorial } from './persona-editorial.mjs';
const $=id=>document.getElementById(id);
const desk=$('p-desk'), navigation=$('p-nav'), notice=$('p-notice');
const screens=[
 ['Biblioteca','Escolha o personagem e vincule fontes próprias manualmente.'],
 ['Mídia e gestos','Anote o que é observável, sem inferir emoções ou identidade.'],
 ['Ficha editorial','Consulte os traços autorais e suas versões.'],
 ['Voz e roteiro','Ensaie uma fala em português sem replicar uma voz real.'],
 ['Referências','Mantenha separado o que é referência do que foi declarado para o personagem.'],
 ['Fusão e revisão','Compare base e fragmento, decida conflitos e salve nova versão.'],
 ['Validação técnica','Compare a sombra neural ao baseline sem aplicar recomendações.'],
 ['Ensaio','Converse com um personagem fictício por roteiro local.'],
 ['Export visual','Confira a saída antes de gerar um arquivo local.'],
 ['Fila de experiências','Prepare um plano para o HIP Arena e revise resultados técnicos importados.'],
 ['Evolução da persona','Explore o grafo local, o replay e as versões elegíveis.'],
 ['Rig Facial','Relacione canais normalizados a pontos da malha de um avatar fictício.'],
 ['Óptica técnica','Revise provas de contorno virtual e aplique um ajuste ao rig após confirmação.']
];
let studio,screen=0, fusion=null, fusionDraft=null, bench=null, worldMod, worldRequest=null, worldResult=null, demoResult=false, busy=false, playback=null, exportText='';
const project=()=>core.project(studio.state);
const pv=p=>p.versions?.find(v=>v.id===p.activeVersion)||p.activeVersion;
const sources=p=>(p.sources||[]).filter(s=>!s.revoked&&!s.revokedAt&&s.status!=='revoked');
const val=id=>$(id).value;
function elem(tag,value,cls){const e=document.createElement(tag);if(value!=null)e.textContent=String(value);if(cls)e.className=cls;return e}
function msg(value,error=false){notice.textContent=value;notice.hidden=!value;notice.dataset.error=String(error)}
function option(select,value,name){const e=elem('option',name);e.value=value;select.append(e)}
const form=(id,fn)=>$(id).addEventListener('submit',e=>{e.preventDefault();safe(fn)});
const click=(id,fn)=>$(id).addEventListener('click',()=>safe(fn));
const stopPlayback=()=>{cancelAnimationFrame(playback);playback=null;globalThis.speechSynthesis?.cancel()};
function saveLabel(){$('p-save').textContent=studio.saved?'Registro local (IndexedDB)':'Sessão temporária · sem persistência'}
async function act(fn,message){if(busy)return;busy=true;try{const result=await fn(studio.state);await studio.save();saveLabel();releaseMedia?.();releaseMedia=null;render(false);msg(message);return result}catch(error){$('p-save').textContent='Alteração não confirmada · recarregue antes de tentar novamente';throw error}finally{busy=false}}
function safe(fn){try{Promise.resolve(fn()).catch(e=>msg(e.message||String(e),true))}catch(e){msg(e.message||String(e),true)}}
function row(target,title,detail){const e=elem('article',null,'p-cardline');e.append(elem('strong',title));if(detail)e.append(elem('p',detail));target.append(e);return e}
function list(id,items,renderRow,empty='Nenhum registro nesta bancada.'){const t=$(id);t.replaceChildren();if(!items.length)t.append(elem('p',empty,'p-empty'));for(const item of items)renderRow(t,item)}
function sourceOptions(id,items){for(const s of items)option($(id),s.id,s.label);$(id).disabled=!items.length}
function currentLabel(p){const v=pv(p);return v?.label||v?.profile?.label||v?.data?.label||p.name}
let releaseMedia=null;
const leave=()=>{stopPlayback();releaseMedia?.();releaseMedia=null;exportText=''};
addEventListener('pagehide',()=>releaseMedia?.());
function open(index){leave();screen=index;msg('');render(true);$('p-nav').dataset.open='false';$('p-menu').setAttribute('aria-expanded','false')}
$('p-menu').addEventListener('click',()=>{const on=navigation.dataset.open!=='true';navigation.dataset.open=String(on);$('p-menu').setAttribute('aria-expanded',String(on))});
screens.forEach(([name],i)=>{const b=elem('button');b.type='button';b.append(elem('span',String(i+1).padStart(2,'0'),'p-num'),elem('span',name));b.onclick=()=>safe(()=>open(i));navigation.append(b)});
$('p-project').onchange=()=>safe(()=>{leave();fusion=fusionDraft=null;worldRequest=worldResult=null;demoResult=false;chatLines=[];return act(s=>core.selectProject(s,val('p-project')),'Projeto selecionado.')});
function render(focus){const p=project();if(!p)throw Error('Projeto local não disponível.');
 $('p-project').replaceChildren();const projects=studio.state.projects||[p];for(const [key,v] of Object.entries(projects))if(v?.name)option($('p-project'),v.id||key,v.name);$('p-project').value=p.id;
 $('p-kicker').textContent='BANCADA '+String(screen+1).padStart(2,'0')+' / '+screens.length;$('p-title').textContent=screens[screen][0];$('p-intro').textContent=screens[screen][1];
 $('p-context').textContent=p.name+' · '+((p.name.toLowerCase().includes('bimo'))?'demonstração de personagem fictício.':'projeto de personagem fictício.');
 for(const [i,b] of [...navigation.children].entries())b.setAttribute('aria-current',i===screen?'page':'false');
 [library,media,profile,voice,references,fuse,validation,chat,exportPanel,wild,evolution,facialRig,opticLab][screen](p);
 if(focus)$('bancada').focus();
}
function library(p){
 desk.innerHTML=`<div class="panel"><h2>Projetos locais</h2><form id="p-add-project" class="p-fields"><label>Nome de personagem fictício<input id="name" maxlength="72" required></label><div><button class="primary">Criar projeto</button></div></form></div>
 <div class="panel"><h2>Vincular trecho autorizado</h2><p>No piloto, só texto manual. Não cole nomes, dados privados, diálogos de terceiros ou transcrições sem autorização.</p><form id="p-add-source" class="p-fields"><label>Título da fonte<input id="source-label" maxlength="80" required></label><label>Trecho autorizado<textarea id="source-text" maxlength="1200" required></textarea></label><label class="p-check"><input type="checkbox" id="source-display" required>Confirmo que posso usar este texto neste projeto fictício.</label><label class="p-check"><input type="checkbox" id="source-train">Permito que apenas as anotações técnicas confirmadas sejam elegíveis a avaliação futura; o texto nunca treina o modelo.</label><label class="p-check"><input type="checkbox" id="source-export">Permito exportar configuração visual derivada, sem texto ou mídia da fonte.</label><div><button class="primary">Vincular ao projeto</button></div></form><h3>Fontes</h3><div id="p-sources"></div></div>`;
 form('p-add-project',()=>act(s=>core.addProject(s,{name:val('name')}),'Projeto criado.'));
 form('p-add-source',()=>act(s=>core.addSource(s,{label:val('source-label'),text:val('source-text'),authorized:$('source-display').checked,display:true,train:$('source-train').checked,export:$('source-export').checked}),'Fonte vinculada.'));
 list('p-sources',sources(p),(t,s)=>{const r=row(t,s.label,'Vínculo manual · exclusiva do projeto.');const b=elem('button','Remover fonte','danger');b.type='button';b.onclick=()=>safe(()=>{if(!confirm('Remover esta fonte e invalidar os derivados? Cópias já exportadas não serão removidas.'))return;fusion=fusionDraft=null;worldRequest=worldResult=null;chatLines=[];return act(st=>core.revokeSource(st,s.id),'Fonte removida. As versões dependentes não podem ser restauradas.')});r.append(b)},'Nada vinculado. Para criar anotações ou fundir material, vincule uma fonte própria.');
}
const stage=`<div class="p-stage"><svg viewBox="0 0 400 225" role="img" aria-label="Avatar geométrico original Bimo, sem vídeo de pessoa"><rect width="400" height="225" fill="#101e18"/><path d="M24 35H376M24 190H376" stroke="#30483c"/><text x="24" y="26">BIMO / DEMONSTRAÇÃO SINTÉTICA</text><text x="24" y="210">EMOTION · AVATAR DIGITAL</text><path d="M152 172v-32h96v32" fill="#263b31" stroke="#537165" stroke-width="2"/><rect x="126" y="61" width="148" height="85" rx="27" fill="#1a2a23" stroke="#80decb" stroke-width="3"/><g fill="#80decb"><rect x="154" y="91" width="27" height="18" rx="7"/><rect x="219" y="91" width="27" height="18" rx="7"/></g><path id="p-mouth" d="M187 120Q200 130 213 120" fill="none" stroke="#f6c55d" stroke-width="4" stroke-linecap="round"/><path id="p-hand" d="M255 154l27 0 7-20" fill="none" stroke="#80decb" stroke-width="5" stroke-linecap="round"/></svg><output id="p-stage-status">Sem mídia externa</output></div>`;
function media(p){desk.innerHTML=`<div class="panel"><h2>Vídeo autorizado · somente neste dispositivo</h2>
 <p>Selecione MP4/WebM próprio ou consentido. O arquivo não é enviado nem persistido. Marque movimentos manualmente; não há reconhecimento de rostos ou vozes. OTA não conectado.</p>
 <form id="m-open" class="p-fields"><label>Arquivo de vídeo (MP4 ou WebM, até 96 MiB)<input id="m-file" type="file" accept="video/mp4,video/webm,.mp4,.webm" required></label><label class="p-check"><input type="checkbox" id="m-authorized" required>Tenho direito e autorização para usar esta mídia apenas neste projeto.</label><div><button class="primary">Abrir vídeo local</button></div></form>
 <div id="m-controls" hidden><video id="m-player" controls playsinline preload="metadata" disablepictureinpicture disableremoteplayback controlslist="nodownload noremoteplayback" aria-label="Vídeo autorizado local"></video><p id="m-status" role="status"></p>
 <div class="p-actions"><button id="m-start">Marcar início no quadro</button><button id="m-end">Marcar fim no quadro</button><button id="m-prev">− 100 ms</button><button id="m-next">+ 100 ms</button><button class="danger" id="m-close">Remover clipe e trilhas da aba</button></div>
 <form id="m-tracks" class="p-fields"><label>Marcador do personagem (ex.: Bimo A, sem nomes reais)<input id="m-track-label" maxlength="32" placeholder="Bimo A" required></label><label>Canal da trilha<select id="m-track-kind"><option value="pose">Pose</option><option value="olhos">Olhos</option><option value="boca">Boca</option><option value="gesto">Gesto</option><option value="ritmo">Ritmo</option><option value="expressao">Expressão observável</option></select></label><div><button>Adicionar trilha manual</button></div></form>
 <div id="m-timeline"></div></div></div>
 <div class="panel" id="m-demo"><h2>Sequência original de bancada</h2>${stage}<p>Prévia animada original do exemplo fictício, disponível sem arquivo.</p><label>Posição da prévia (ms)<input id="seek" type="range" min="0" max="3000" step="20" value="0"></label><div class="p-actions"><button id="p-play">▶ Reproduzir 3 s</button><button id="p-pause">Pausar</button></div></div>
 <div class="panel"><h2>Anotar um intervalo da fonte</h2><form id="p-obs" class="p-fields"><label id="m-track-field" hidden>Trilha local do clipe<select id="m-track"></select></label><label>Fonte autorizada<select id="obs-source" required></select></label><div class="p-pair"><label>Início (ms)<input id="obs-start" type="number" min="0" value="1000" required></label><label>Fim (ms)<input id="obs-end" type="number" min="1" value="1500" required></label></div><label id="m-demo-kind">Tipo de observação<select id="obs-kind"><option value="gesto">Gesto</option><option value="ritmo">Ritmo</option><option value="expressao">Expressão observável</option></select></label><label>Observação técnica<textarea id="obs-note" maxlength="240" placeholder="Ex.: eleva a mão durante o aceno" required></textarea></label><label class="p-check" id="m-keep-wrap" hidden><input type="checkbox" id="m-keep">Salvar somente uma cópia da nota técnica no vínculo da fonte. Sem arquivo, rosto, nome de arquivo ou ID do clipe.</label><div><button class="primary" id="p-obs-save">Salvar anotação</button></div></form><div id="p-obs-list"></div></div>`;
 let url='',loaded=false,tracks=[], markerCount=0,serial=0;
 const video=$('m-player'), cap=600000, limit=96*1024*1024;
 function close(){loaded=false;video.pause();video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url='';tracks=[];markerCount=0;serial=0}
 releaseMedia=close;
 function mode(active){for(const id of ['m-controls','m-track-field','m-keep-wrap'])$(id).hidden=!active;for(const id of ['m-demo','m-demo-kind'])$(id).hidden=active;$('m-keep').checked=false;$('m-file').value='';$('m-authorized').checked=false;refresh()}
 function refresh(){
  if(!video.isConnected)return;
  $('obs-source').required=!url||$('m-keep').checked;$('obs-source').disabled=!sources(p).length;
  $('p-obs-save').disabled=url?(!loaded||!tracks.length||($('m-keep').checked&&!sources(p).length)):!sources(p).length;
  const track=$('m-track'), old=track.value;track.replaceChildren();
  for(const t of tracks)option(track,t.id,`${t.label} · ${t.kind}`);
  if(tracks.some(x=>x.id===old))track.value=old;
  $('m-status').textContent=loaded?`Clipe local · ${Math.round(video.duration*1000)/1000} s · ${markerCount} marcações nesta aba`:'Aguardando leitura local do clipe…';
  list('m-timeline',tracks,(t,tr)=>{const r=row(t,`${tr.label} · ${tr.kind}`,tr.notes.length?`${tr.notes.length} marcação(ões) local(is)`:'Sem marcações');for(const n of tr.notes){const line=row(r,`${n.start}–${n.end} ms`,n.note);const b=elem('button','Ir para início '+n.start+' ms');b.type='button';b.onclick=()=>{video.pause();video.currentTime=n.start/1000};line.append(b)}},'Adicione uma ou mais trilhas manuais; nenhum vínculo é automático.');
 }
 function time(){if(!loaded)throw Error('Aguarde um vídeo local válido.');return Math.min(cap,Math.floor(video.duration*1000),Math.round(video.currentTime*1000))}
 video.onloadedmetadata=()=>{if(!url||!video.isConnected)return;if(!Number.isFinite(video.duration)||video.duration<=0||video.duration*1000>cap){close();mode(false);msg('Use um clipe de até 10 minutos com duração válida.',true);return}loaded=true;$('obs-start').value='0';$('obs-end').value=String(Math.min(1000,Math.floor(video.duration*1000)));refresh()};
 video.onerror=()=>{if(!url||!video.isConnected)return;close();mode(false);msg('Não foi possível reproduzir o vídeo neste navegador. Tente outro arquivo WebM ou MP4.',true)};
 form('m-open',()=>{const f=$('m-file').files[0];if(!f||!$('m-authorized').checked)throw Error('Selecione arquivo e declare autorização.');if(f.size===0||f.size>limit||!(/\.(mp4|webm)$/i.test(f.name))||(f.type&&!['video/mp4','video/webm'].includes(f.type)))throw Error('Use arquivo MP4 ou WebM válido, de até 96 MiB.');stopPlayback();close();url=URL.createObjectURL(f);video.src=url;mode(true);msg('Arquivo aberto localmente, sem enviar ou salvar o vídeo.');});
 click('m-close',()=>{close();mode(false);msg('Clipe e trilhas temporárias removidos. As notas que você optou por salvar continuam na fonte.')});
 click('m-start',()=>{$('obs-start').value=String(time())});click('m-end',()=>{$('obs-end').value=String(time())});
 click('m-prev',()=>{video.pause();video.currentTime=Math.max(0,time()-100)/1000});click('m-next',()=>{video.pause();video.currentTime=Math.min(Math.floor(video.duration*1000),time()+100)/1000});
 form('m-tracks',()=>{if(!loaded)throw Error('Aguarde o vídeo carregar.');if(tracks.length>=16)throw Error('Limite de 16 trilhas no clipe.');const label=val('m-track-label').trim(),kind=val('m-track-kind');if(!label||tracks.some(x=>x.label===label&&x.kind===kind))throw Error('Informe um marcador e canal não repetidos.');const id='trilha-'+(++serial);tracks.push({id,label,kind,notes:[]});$('m-track-label').value='';refresh();$('m-track').value=id});
 $('m-keep').onchange=refresh;
 sourceOptions('obs-source',sources(p));refresh();
 function show(ms){const moving=ms>=1000&&ms<=1500;$('seek').value=String(ms);$('p-hand').setAttribute('transform',moving?`rotate(${Math.sin(ms/50)*18} 255 154)`:'');$('p-stage-status').textContent=`${(ms/1000).toFixed(2)} s · ${moving?'Aceno roteirizado':'Quadro sintético'}`}
 $('seek').oninput=()=>{stopPlayback();show(Number(val('seek')))};
 click('p-play',()=>{stopPlayback();const initial=Number(val('seek'));const start=performance.now()-(initial>=3000?0:initial);const tick=now=>{const ms=Math.min(3000,Math.round(now-start));show(ms);playback=ms<3000?requestAnimationFrame(tick):null};playback=requestAnimationFrame(tick)});
 click('p-pause',()=>stopPlayback());show(0);
 function notes(){list('p-obs-list',p.observations||[],(t,o)=>row(t,`${o.startMs}–${o.endMs} ms · ${o.kind}`,o.note),'Nenhuma anotação confirmada.')}
 notes();
 form('p-obs',async()=>{
   const a=Number(val('obs-start')), b=Number(val('obs-end')), n=val('obs-note').trim(), sourceId=val('obs-source');
   if(!n||!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<=a||b>cap)throw Error('Indique um intervalo crescente e uma observação técnica.');
   if(!url)return act(s=>core.addObservation(s,{sourceId,startMs:a,endMs:b,kind:val('obs-kind'),note:n}),'Anotação registrada.');
   const t=tracks.find(tr=>tr.id===val('m-track'));if(!loaded||!t||b>Math.floor(video.duration*1000))throw Error('Selecione uma trilha e um intervalo dentro do clipe.');
   if(markerCount>=80)throw Error('Limite de 80 marcações nesta aba.');
   if($('m-keep').checked){const kind=['gesto','ritmo'].includes(t.kind)?t.kind:'expressao';core.addObservation(studio.state,{sourceId,startMs:a,endMs:b,kind,note:(t.kind+': '+n).slice(0,240)});await studio.save();if(!video.isConnected||!url)return;saveLabel();notes()}
   markerCount++;t.notes.push({start:a,end:b,note:n});$('obs-note').value='';refresh();msg('Marcação técnica adicionada à trilha.');
 });
}
function profile(p){desk.innerHTML=`<div class="panel"><h2>Versão editorial ativa</h2><p>Traços declarados pelo autor, não inferidos de observações.</p><div id="p-profile"></div><h3>Histórico</h3><div id="p-history"></div><button id="p-to-fuse">Abrir revisão de fusão</button></div>
 <div class="panel"><h2>Compor ficha fictícia</h2><p>Tipologias criativas e astrologia são referências de ficção, não avaliação científica. Os pesos são escolhas de roteiro. Aqui não se avaliam pessoas, compatibilidade ou relacionamentos.</p>
 <form id="ed-form" class="p-fields"><label>Fonte de autoria autorizada<select id="ed-source" required></select></label><label>Descrição editorial escrita pelo autor (uma linha, até 84 caracteres)<textarea id="ed-story" maxlength="84" placeholder="Ex.: Robô-guia que apresenta a oficina e oferece ajuda no painel."></textarea></label><label>Traços confirmados (um por linha; revise ou retire antes de salvar)<textarea id="ed-traits" maxlength="780" placeholder="Ex.: fala curto; oferece opções"></textarea></label><div id="ed-fields" class="p-pair"></div><details><summary>Preencher por texto explícito do autor</summary><label>Linhas declaradas<textarea id="ed-declaration" maxlength="3000" placeholder="Fictício: sim&#10;Tipo16: INFP&#10;Traços: acena; enuncia o objetivo"></textarea></label><button id="ed-parse" type="button">Ler somente campos declarados</button><p id="ed-parse-report" role="status"></p></details><label class="p-check"><input id="ed-apply-presets" type="checkbox">Incluir paleta e ritmo propostos na comparação (não inferir traços).</label>
 <h3>Expressão do avatar por decisão do autor</h3><div class="p-pair"><label>Traço da ficha para esta expressão<select id="ed-expr-trait"><option value="">Nenhum vínculo</option></select></label><label>Expressão virtual<select id="ed-expr"><option value="neutra">Neutra</option><option value="sorriso">Sorriso</option><option value="olhos-abertos">Olhos abertos</option><option value="olhos-suaves">Olhos suaves</option></select></label></div>
 <label class="p-check"><input id="ed-fiction" type="checkbox" required>Confirmo que esta ficha é para personagem fictício.</label><div><button id="ed-prepare" class="primary">Calcular combinação e comparar</button></div></form>
 <div id="ed-diff" hidden><h3>Prévia: o que muda</h3><div class="p-pair"><div><strong>Ficha atual</strong><pre id="ed-old"></pre></div><div><strong>Proposta não aplicada</strong><pre id="ed-new"></pre></div></div><p id="ed-weights"></p><p id="ed-warning"></p><div class="p-stage" id="ed-avatar" aria-label="Prévia de expressão fictícia"></div><label class="p-check"><input id="ed-confirm" type="checkbox">Revisei a proposta e a associação da expressão.</label><div class="p-actions"><button class="primary" id="ed-commit" disabled>Salvar nova versão</button><button id="ed-cancel">Descartar proposta</button></div></div></div>`;
 const v=pv(p), fields=v?.profile||v?.data||v?.content||v||{};
 row($('p-profile'),currentLabel(p),p.synthetic?'Demonstração original. Só os elementos declarados pelo autor compõem esta ficha.':'Personagem fictício. Somente características declaradas.');
 for(const trait of fields.traits||[])row($('p-profile'),'Traço autoral',trait);
 if(p.synthetic&&v?.n===1){
   row($('p-profile'),'Papel na história','Robô-guia fictício de bancada. Apresenta o painel e convida o visitante a explorar.');
   row($('p-profile'),'Ações escritas','Cumprimenta, acena no storyboard e espera a próxima fala de ensaio.');
   row($('p-profile'),'Estilo de roteiro','Frases curtas em PT-BR. Na dúvida, oferece duas opções de exploração em vez de adivinhar.');
   row($('p-profile'),'Limites autorais','Não representa pessoa, voz original, estado mental ou controle físico. Detalhes deste bloco são o exemplo editorial original, não leitura da mídia.');
 }
 if(v?.sourceIds?.length){const names=v.sourceIds.map(id=>sources(p).find(s=>s.id===id)?.label).filter(Boolean);row($('p-profile'),'Fontes da versão',names.join(' · '))}
 if(fields.tempo||fields.color)row($('p-profile'),'Configuração de cena',[fields.tempo,fields.color].filter(Boolean).join(' · '));
 list('p-history',p.versions||[],(t,v)=>row(t,v.id,v.id===p.activeVersion?'Versão ativa':'Versão arquivada'));
 click('p-to-fuse',()=>open(5));
 const fieldsBox=$('ed-fields'), types=CODES16, signs=SIGNS;
 const presets=[['type','Tipo de quatro letras',types],['enea','Eneagrama',Array.from({length:9},(_,i)=>String(i+1))],['sun','Sol',signs],['moon','Lua',signs],['asc','Ascendente',signs],['mc','Meio do Céu',signs]];
 sourceOptions('ed-source',sources(p));$('ed-prepare').disabled=!sources(p).length;
 const prior=Array.isArray(fields.traits)?fields.traits:[];
 const narrative=prior.find(t=>t.startsWith('Autoria: '))?.slice(9)||'';
 const priorExpression=prior.find(t=>t.startsWith('Expressão: '))?.slice(11)||'';
 const priorPreset=prior.find(t=>t.startsWith('Ficção: '))?.slice(8)||'';
 $('ed-story').value=narrative;$('ed-traits').value=prior.filter(t=>!['Autoria: ','Ficção: ','Expressão: '].some(k=>t.startsWith(k))).join('\n');
 for(const [i,[key,name,options]] of presets.entries()){const l=elem('label',name+' (opcional)'), sel=elem('select'), weights=elem('label','Peso de '+name+' (%)'), input=elem('input');sel.id='ed-'+key;input.id='ed-'+key+'-weight';input.type='number';input.min=0;input.max=100;input.step=1;input.value='50';option(sel,'','Não usar');for(const t of options)option(sel,t,t);const entry=priorPreset.match(new RegExp('(?:^| )'+i+'=([^@]+)@(\\d+)'));if(entry&&options.includes(entry[1])){sel.value=entry[1];input.value=entry[2]}input.disabled=!sel.value;sel.onchange=()=>{input.disabled=!sel.value};l.append(sel);weights.append(input);fieldsBox.append(l,weights)}
 const readTraits=()=>[...new Set(val('ed-traits').split(/\n/).map(x=>x.trim()).filter(Boolean))];
 function traitMenu(){const sel=$('ed-expr-trait'),current=sel.value||priorExpression.split(' → ')[0];sel.replaceChildren();option(sel,'','Nenhum vínculo');const traits=readTraits();for(const t of traits)option(sel,t,t);if(traits.includes(current))sel.value=current}
 traitMenu();$('ed-traits').oninput=traitMenu;
 const previousFace=priorExpression.split(' → ')[1]?.trim();if([...$('ed-expr').options].some(x=>x.value===previousFace))$('ed-expr').value=previousFace;
 let draft=null;
 const invalidate=()=>{draft=null;$('ed-diff').hidden=true;$('ed-confirm').checked=false;$('ed-commit').disabled=true};
 const editorialOrder=['code16','enneagram','sun','moon','ascendant','midheaven'];
 click('ed-parse',()=>{
   const parsed=parseEditorial(val('ed-declaration')),declaration=parsed.declaration;
   if(!declaration.fictional){$('ed-parse-report').textContent='Entrada ignorada: inclua Fictício: sim e apenas declarações do personagem.';return;}
   $('ed-fiction').checked=true;$('ed-traits').value=declaration.traits.join('\n');
   if(declaration.label&&!val('ed-story'))$('ed-story').value=declaration.label;
   for(const [i,[key]] of presets.entries()){const prop=editorialOrder[i],select=$('ed-'+key),weight=$('ed-'+key+'-weight');
     select.value=String(declaration[prop]??'');weight.value=String(Math.round((declaration.weights[prop]??.5)*100));weight.disabled=!select.value;}
   traitMenu();invalidate();$('ed-parse-report').textContent='Campos explícitos lidos. Revise e salve manualmente. '+parsed.warnings.join(' · ');
 });

 $('ed-form').addEventListener('input',invalidate);
 function previewFace(expression,color){const base=core.recipe(studio.state), props={neutra:{mouth:0},sorriso:{mouth:.76},'olhos-abertos':{eye:1},'olhos-suaves':{eye:.37}}[expression];const recipe={...base,...props,...(color?{color}:{})};const dst=$('ed-avatar');dst.replaceChildren();if(!globalThis.LCD?.valid(recipe))return;const svg=new DOMParser().parseFromString(LCD.svg(recipe,'retangular',[],320,240),'image/svg+xml').documentElement;if(svg.localName==='svg')dst.append(document.importNode(svg,true))}
 form('ed-form',async()=>{
  const traits=readTraits(), story=val('ed-story').trim(), expr=val('ed-expr'), trigger=val('ed-expr-trait'), sourceId=val('ed-source');
  if(!$('ed-fiction').checked)throw Error('Confirme a autoria fictícia.');
  if(traits.some(t=>t.length>96||['Autoria: ','Ficção: ','Expressão: '].some(k=>t.startsWith(k))))throw Error('Use traços de até 96 caracteres. Os prefixos Autoria, Ficção e Expressão são reservados.');
  const selected=presets.map(([key,name],i)=>({i,name,value:val('ed-'+key),weight:Number(val('ed-'+key+'-weight'))})).filter(x=>x.value);
  if(selected.some(x=>!Number.isSafeInteger(x.weight)||x.weight<0||x.weight>100))throw Error('Os pesos devem ser inteiros de 0 a 100.');
  const order=editorialOrder;
  const creative={fictional:true,weights:{}};for(const t of selected){const field=order[t.i];creative[field]=t.value;creative.weights[field]=t.weight/100}
  const cue=proposeEditorial(creative);
  const applyPresets=$('ed-apply-presets').checked&&cue.patch.color;
  const settings=selected.map(x=>x.i+'='+x.value+'@'+x.weight).join(' '), merged=[...traits];
  if(story)merged.push('Autoria: '+story);if(settings)merged.push('Ficção: '+settings);
  if(trigger){const mapping='Expressão: '+trigger+' → '+expr;if(mapping.length>96)throw Error('Resuma o traço associado à expressão.');merged.push(mapping)}
  if(merged.length>12||merged.some(t=>t.length>96))throw Error('Divida a ficha em até 12 entradas de até 96 caracteres.');
  const proposedTempo=cue.patch.tempo<.985?'lento':cue.patch.tempo>1.015?'rapido':'moderado';
  draft={sourceId,proposal:{traits:merged,...(applyPresets?{color:cue.patch.color,tempo:proposedTempo}:{})},choices:applyPresets?{color:'fragment',tempo:'fragment'}:{},replaceTraits:true};
  const preview=core.previewFusion(studio.state,draft);
  $('ed-old').textContent=prior.join('\n')||'Nenhum traço registrado.';
  $('ed-new').textContent=preview.result.traits.join('\n')||'Sem entradas.';
  const total=selected.reduce((sum,t)=>sum+t.weight,0);
  $('ed-weights').textContent=selected.map(t=>`${t.name}: ${t.value} · ${t.weight}/100${total?` (${(t.weight*100/total).toFixed(1)}% da composição criativa)`:''}`).join(' · ')||'Sem presets criativos selecionados.';
  if(applyPresets){$('ed-old').textContent+='\nCor: '+fields.color+' · Ritmo: '+fields.tempo;$('ed-new').textContent+='\nCor: '+preview.result.color+' · Ritmo: '+preview.result.tempo;}
  $('ed-warning').textContent='Os pesos não deduzem traços nem acionam expressões. A correspondência exibida é uma escolha do autor. '+(cue.patch.color?'Prévia de paleta e cadência da composição: '+cue.patch.color+' · '+cue.patch.tempo+'×. '+(applyPresets?'Incluídos na comparação, ainda não salvos.':'Somente para visualizar, não aplicados à ficha.'):'');
  previewFace(expr,cue.patch.color);$('ed-diff').hidden=false;$('ed-confirm').checked=false;$('ed-commit').disabled=true;msg('Prévia calculada. Nenhuma versão foi gravada.');
 });
 $('ed-confirm').onchange=()=>{$('ed-commit').disabled=!draft||!$('ed-confirm').checked};
 click('ed-commit',()=>{if(!draft||!$('ed-confirm').checked)return;const candidate=core.previewFusion(studio.state,draft);if(!candidate.changed)throw Error('Nenhuma alteração de ficha para salvar.');return act(s=>core.commitFusion(s,candidate),'Ficha fictícia revisada e salva como nova versão.')});
 click('ed-cancel',()=>{invalidate();return act(s=>core.cancelFusion(s),'Proposta editorial descartada.')});

}
function voice(){desk.innerHTML=`<div class="panel"><h2>Roteiro em português (Brasil)</h2><div class="p-fields"><label>Fala de ensaio<textarea id="p-script" maxlength="300">Oi, eu sou o Bimo. Quer ver meu painel?</textarea></label><label>Saída<select id="p-voice"><option value="">Somente legenda</option></select></label></div><p>ORFEU não conectado. A voz do sistema, se disponível neste dispositivo, é genérica, local e sintética. Nenhum áudio é enviado.</p><div class="p-actions"><button class="primary" id="p-speak">Ensaiar fala</button><button id="p-mute">Parar áudio</button></div><blockquote id="p-caption"></blockquote></div>`;
 function voices(){if(!$('p-voice'))return;const sel=$('p-voice'), old=sel.value;sel.options.length=1;for(const v of speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.toLowerCase()==='pt-br'))option(sel,v.voiceURI,'Genérica · '+v.name);if([...sel.options].some(x=>x.value===old))sel.value=old}
 if(globalThis.speechSynthesis){voices();speechSynthesis.onvoiceschanged=voices;}
 click('p-speak',()=>{const line=val('p-script').trim();if(!line)throw Error('Escreva a fala primeiro.');$('p-caption').textContent=line;const key=val('p-voice');if(!key)return msg('Ensaio exibido em legenda, sem áudio.');const v=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase()==='pt-br'&&v.voiceURI===key);if(!v)return msg('Voz local indisponível. A legenda continua disponível.');speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(line);u.voice=v;u.lang='pt-BR';u.onerror=()=>msg('Não foi possível tocar a voz local. A legenda continua disponível.',true);speechSynthesis.speak(u);msg('Voz genérica do dispositivo · simulação.')});
 click('p-mute',()=>{stopPlayback();msg('Áudio interrompido.')});
}
function references(p){desk.innerHTML='<div class="panel"><h2>Caderno de consulta</h2><p>Referências só educativas e sem diagnóstico. Nenhuma referência gera traços/editorial, fatos sobre pessoas ou recomendações do modelo.</p><h3>Consulta disponível offline</h3><div id="p-reading"></div><h3>Presets narrativos e limites</h3><div id="p-narrative"></div><h3>Títulos vinculados manualmente ao projeto</h3><div id="p-ref"></div><button id="p-link-source">Vincular nova fonte autorizada</button></div>';
 row($('p-reading'),'Guia Persona Lab · observação ≠ inferência','Descreva ações visíveis e mensuráveis: início, fim, pausa e posição. Separe essa descrição de qualquer intenção que o roteiro declare.');
 row($('p-reading'),'Guia Persona Lab · registro autoral','Declare o que foi escrito para o personagem, o que está disponível para consulta e o que não deve ser reutilizado. Não copie conteúdo sem permissão.');
 list('p-ref',sources(p),(t,s)=>row(t,s.label,'Fonte manual do projeto, não publicada nem tratada como autoridade clínica.'));
 const target=$('p-reading');
 import('./persona-references.mjs').then(({references,narrativeReferences})=>{if(!target.isConnected)return;
 for(const card of [...references,...narrativeReferences]){const bucket=card.use==='education-only'?target:$('p-narrative');const r=row(bucket,card.title,card.description);r.append(elem('p',[card.citation,card.license,card.reliability].filter(Boolean).join(' · ')));
 if(typeof card.url==='string'&&card.url.startsWith('https://')){const a=elem('a','Consultar na fonte');a.href=card.url;a.target='_blank';a.rel='noopener noreferrer';r.append(a)}}}).catch(()=>{if(target.isConnected)row(target,'Catálogo curado indisponível','Os guias internos acima continuam funcionando.')});
 click('p-link-source',()=>open(0));
}
function fuse(p){desk.innerHTML=`<div class="panel"><h2>Comparar base × contribuição</h2><p>Proposta manual, sem ler a ROBOFICINA. A base fica intacta até a confirmação de nova versão.</p><form id="p-fusion" class="p-fields"><label>Fonte autorizada<select id="f-source" required></select></label><label>Rótulo proposto<input id="f-label" maxlength="72"></label><div class="p-pair"><label>Cor proposta<input id="f-color" placeholder="#80decb" maxlength="12"></label><label>Ritmo proposto<select id="f-tempo"><option value="">Sem alteração</option><option value="lento">Lento</option><option value="moderado">Moderado</option><option value="rapido">Rápido</option></select></label></div><label>Traços autorais propostos (um por linha)<textarea id="f-traits" maxlength="400"></textarea></label><div><button class="primary" id="f-review">Gerar prévia</button></div></form><div class="p-fields"><label>Ou abrir ficha declarada (.json)<input id="f-file" type="file" accept=".json,application/json"></label><button id="f-import">Comparar ficha como fragmento</button></div><section id="f-diff" hidden><h3>Prévia diferencial</h3><pre id="f-json"></pre><div id="f-conflicts" class="p-fields"></div><label class="p-check"><input id="f-confirm" type="checkbox">Revisei as alterações e as decisões dos conflitos.</label><div class="p-actions"><button id="f-commit" class="primary">Salvar nova versão</button><button id="f-cancel">Descartar prévia</button></div></section></div>`;
 sourceOptions('f-source',sources(p));$('f-review').disabled=!sources(p).length;
 function diff(){fusion=core.previewFusion(studio.state,fusionDraft);$('f-diff').hidden=false;$('f-json').textContent=JSON.stringify({base:fusion.base,proposta:fusion.result},null,2);const bucket=$('f-conflicts');bucket.replaceChildren();
 for(const conflict of fusion.conflicts||[]){const key=typeof conflict==='string'?conflict:(conflict.field||conflict.key);if(!key)continue;const l=elem('label','Conflito: '+key);const sel=elem('select');l.append(sel);option(sel,'','Escolha…');option(sel,'base','Manter base');option(sel,'fragment','Usar fragmento');sel.value=fusionDraft.choices[key]||'';sel.onchange=()=>safe(()=>{if(sel.value)fusionDraft.choices[key]=sel.value;else delete fusionDraft.choices[key];$('f-confirm').checked=false;diff()});bucket.append(l)}
 $('f-commit').disabled=!fusion.canCommit||!fusion.changed||!$('f-confirm').checked;
 }
 $('f-confirm').onchange=()=>{$('f-commit').disabled=!fusion?.canCommit||!fusion.changed||!$('f-confirm').checked};
 form('p-fusion',()=>{const proposal={traits:val('f-traits').split(/\n/).map(x=>x.trim()).filter(Boolean)};for(const [field,id] of [['label','f-label'],['color','f-color'],['tempo','f-tempo']])if(val(id).trim())proposal[field]=val(id).trim();fusionDraft={sourceId:val('f-source'),proposal,choices:{}};$('f-confirm').checked=false;diff();msg('Prévia criada; nenhuma alteração salva.');});
 if(p.pending){fusionDraft={sourceId:p.pending.sourceId,proposal:p.pending.proposal,choices:{...p.pending.choices},replaceTraits:p.pending.replaceTraits??false};diff()}
 click('f-cancel',()=>{fusion=fusionDraft=null;return act(s=>core.cancelFusion(s),'Prévia descartada.')});
 click('f-import',async()=>{const id=val('f-source'), file=$('f-file').files[0];if(!id||!file||file.size>5000)throw Error('Selecione uma fonte autorizada e uma ficha JSON de até 5 KB.');const text=await file.text();if(screen!==5||project().id!==p.id)return;const preview=core.importDeclaredPersona(studio.state,text,id);fusionDraft={sourceId:id,proposal:preview.proposal,choices:{}};$('f-confirm').checked=false;diff();msg('Ficha lida como contribuição local. Nenhum campo foi aplicado.');});
 click('f-commit',()=>{if(!$('f-confirm').checked||!fusion?.canCommit)throw Error('Revise e resolva os conflitos antes de salvar.');const v=fusion;fusion=fusionDraft=null;return act(s=>core.commitFusion(s,v),'Nova versão salva. A versão anterior foi preservada.')});
}
function validation(){desk.innerHTML='<div class="panel"><h2>Comparação em sombra</h2><p>Somente dados técnicos sintéticos. Não usa imagens, áudio, traços de personagem ou texto do chat. A referência determinística continua no controle.</p><label class="p-check"><input id="p-opt" type="checkbox">Rodar avaliação técnica explícita desta sessão</label><button id="p-bench" class="primary" disabled>Executar comparação</button><div id="p-bench-report"></div></div>';
 $('p-opt').onchange=()=>{$('p-bench').disabled=!$('p-opt').checked};
 function draw(){const t=$('p-bench-report');if(!t||!bench)return;t.replaceChildren();const n=x=>Number.isFinite(x)?x.toFixed(3):'indisponível';row(t,'Divisão por famílias',`Treino: ${bench.trainCount} · validação: ${bench.validationCount} · reserva: ${bench.testCount}`);row(t,'Baseline técnico',`Acurácia ${n(bench.baseline?.accuracy)} · Brier ${n(bench.baseline?.brier)}`);row(t,'Neural em sombra',`Acurácia ${n(bench.shadow?.accuracy)} · Brier ${n(bench.shadow?.brier)} · cobertura ${n(bench.shadow?.coverage)} · não aplicado`)}
 draw();click('p-bench',async()=>{const b=$('p-bench');b.disabled=true;try{const {runBenchmark}=await import('./bimo-learning.mjs');bench=runBenchmark();draw();msg('Comparação concluída. Nenhuma sugestão foi aplicada.')}finally{if(b.isConnected)b.disabled=!$('p-opt').checked}});
}
function opticLab(){return renderOpticalStudio({desk,state:()=>studio.state,active:project,act,notice:msg,manual:()=>open(11),assertCurrent:()=>studio.assertCurrent()});}
function facialRig(p){return renderRig({desk,project:p,save:cfg=>act(s=>core.saveRig(s,cfg),'Rig virtual salvo.'),message:msg,canExport:async()=>{await studio.assertCurrent();return core.exportVisual(studio.state);}});}
function chat(p){desk.innerHTML=`<div class="panel"><h2>Avatar · resposta sintética</h2><div class="p-stage" id="p-native-lcd" aria-label="Avatar LCD renderizado da receita ativa"></div><p>Ensaio por roteiro explícito, sem contato com outras pessoas. CCS não conectado.</p><div id="p-chat-log" aria-live="polite"></div><form id="p-chat-form" class="p-fields"><label>Fala de teste<input id="p-chat-msg" maxlength="220" placeholder="Ex.: Oi, Bimo" required></label><div class="p-actions"><button class="primary">Enviar ao roteiro local</button><button id="p-chat-clear" type="button">Limpar ensaio da tela</button></div></form></div>`;
 const r=core.recipe(studio.state);
 if(globalThis.LCD?.valid(r)){const picture=new DOMParser().parseFromString(LCD.svg(r,'retangular',[],320,240),'image/svg+xml').documentElement;if(picture.localName==='svg')$('p-native-lcd').append(document.importNode(picture,true));}
 const paint=()=>list('p-chat-log',chatLines,(t,r)=>row(t,r.who,r.text),'Nenhuma fala nesta sessão.');
 paint();form('p-chat-form',()=>{const text=val('p-chat-msg').trim();if(!text)return;const r=core.chatReply(studio.state,text);chatLines.push({who:'Ensaio',text},{who:'Personagem fictício · resposta sintética',text:r.text});chatLines=chatLines.slice(-12);$('p-chat-msg').value='';paint()});
 click('p-chat-clear',()=>{chatLines=[];core.clearChat(studio.state);paint();msg('Ensaio removido da tela.')});
}
let chatLines=[];
function exportPanel(){desk.innerHTML='<div class="panel"><h2>Pacote visual EMO-LINK</h2><p>Gera arquivo local. Não envia dados, não abre relay, não chama CCS/ORFEU/ROBOFICINA e não controla dispositivos.</p><div class="p-actions"><button id="p-check-export">Gerar prévia</button><button id="p-download" class="primary" disabled>Baixar JSON visual</button></div><label class="p-check"><input id="p-approve-export" type="checkbox" disabled>Revisei o conteúdo; confirmo o download.</label><pre id="p-export-json" hidden></pre></div>';
 $('p-approve-export').onchange=()=>{$('p-download').disabled=!exportText||!$('p-approve-export').checked};
 click('p-check-export',async()=>{await studio.assertCurrent();exportText='';$('p-approve-export').checked=false;$('p-approve-export').disabled=true;$('p-download').disabled=true;$('p-export-json').hidden=true;exportText=core.exportVisual(studio.state);$('p-export-json').textContent=JSON.stringify(JSON.parse(exportText),null,2);$('p-export-json').hidden=false;$('p-approve-export').disabled=false;msg('Prévia pronta. Nenhuma transmissão iniciada.')});
 click('p-download',async()=>{await studio.assertCurrent();if(!exportText||!$('p-approve-export').checked)return;const url=URL.createObjectURL(new Blob([exportText],{type:'application/json'}));const a=elem('a');a.href=url;a.download='emotion-emolink-visual.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);msg('Arquivo visual gerado; nenhuma conexão aberta.')});
}
function downloadJSON(value,name){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=elem('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
function wild(p){desk.innerHTML=`<div class="panel"><h2>Fila de experiências · HIP Arena</h2><p>EMOTION prepara e revisa arquivos. O HIP Arena orquestra; o mundo roda na ROBOFICINA. Ambos estão não conectados nesta versão. Não há botões de executar, pausar ou parar: essas ações pertencem ao HIP Arena.</p><form id="w-plan" class="p-fields"><div class="p-pair"><label>Seed<input id="w-seed" type="number" min="0" max="4294967295" value="42" required></label><label>Orçamento de ações<input id="w-steps" type="number" min="4" max="64" value="12" required></label></div><label>Limite de tempo (ms)<input id="w-limit" type="number" min="1000" max="120000" value="30000" required></label><p>Cenário de contrato: Bimo · exploração virtual. O plano não contém comandos físicos nem inicia o cenário.</p><div class="p-actions"><button class="primary">Preparar plano</button><button id="w-download" type="button" disabled>Baixar plano JSON</button></div></form><pre id="w-plan-preview" hidden></pre></div>
<div class="panel"><h2>Revisar relatório recebido</h2><p id="w-result-note">Nenhum resultado analisado. O exemplo disponível nesta mesa é uma fixture, não uma sessão executada.</p><div class="p-fields"><label>Relatório técnico JSON<input id="w-file" type="file" accept=".json,application/json"></label><div class="p-actions"><button id="w-read">Validar relatório</button><button id="w-example">Abrir exemplo sintético</button></div><pre id="w-result" hidden></pre><label class="p-check"><input id="w-verify" type="checkbox" disabled>Revisei este resumo e quero vinculá-lo ao grafo local.</label><div><button id="w-attach" class="primary" disabled>Vincular resumo técnico</button></div></div></div><div class="panel"><h2>Prova virtual ROBOFICINA</h2><p>Importação passiva de uma prova WebGL sintética conhecida, com integridade verificada. HIP orquestração ainda não conectada. Nenhum cenário vai rodar aqui.</p><div class="p-fields"><a download href="evidence/persona-integration/roboficina-webgl-observation.json">Baixar arquivo de prova fornecido</a><label>Resultado virtual ROBOFICINA JSON<input id="w-native-file" type="file" accept=".json,application/json"></label><button id="w-native-read">Verificar prova de navegador</button></div><p id="w-native-status" role="status">Nenhuma prova verificada nesta aba.</p><pre id="w-native-preview" hidden></pre><label class="p-check"><input id="w-native-ok" type="checkbox" disabled>Confirmo o vínculo somente com o grafo técnico deste projeto.</label><button id="w-native-attach" disabled>Vincular prova passiva</button></div>`;
 function draw(){if(worldRequest){$('w-plan-preview').hidden=false;$('w-plan-preview').textContent=JSON.stringify(worldRequest,null,2);$('w-download').disabled=false}if(worldResult){$('w-result').hidden=false;$('w-result').textContent=JSON.stringify(worldMod.worldReport(worldResult),null,2);$('w-result-note').textContent=demoResult?'Relatório de exemplo sintético. Não foi executado pelo EMOTION e não será anexado ao histórico.':worldRequest?'Arquivo importado e validado para o plano da sessão. Isso não autentica seu emissor.':'Arquivo importado e validado. Sem plano local para comparação ou prova de autoria.';$('w-verify').disabled=demoResult;}}
 const load=async()=>worldMod ||= await import('./persona-world.mjs');
 const still=()=>screen===9&&project().id===p.id;
 draw();
 form('w-plan',async()=>{const data={seed:Number(val('w-seed')),scenarioId:'bimo-exploracao',maxSteps:Number(val('w-steps')),timeLimitMs:Number(val('w-limit'))};await load();if(!still())return;worldRequest=worldMod.buildWorldRequest(data);worldResult=null;$('w-result').hidden=true;$('w-result-note').textContent='Aguardando relatório correspondente a este plano.';$('w-verify').disabled=true;$('w-verify').checked=false;$('w-attach').disabled=true;draw();msg('Plano preparado. Nenhum cenário foi iniciado.')});
 click('w-download',()=>{if(worldRequest)downloadJSON(worldRequest,'emotion-hip-arena-plano.json')});
 click('w-read',async()=>{const file=$('w-file').files[0];if(!file||file.size>65536)throw Error('Selecione relatório JSON de até 64 KB.');await load();const data=await file.text();if(!still())return;worldResult=worldMod.importWorldResult(data,worldRequest||undefined);demoResult=worldResult.origin==='synthetic-fixture';$('w-verify').checked=false;$('w-attach').disabled=true;draw();msg('Relatório validado localmente. Revise antes de vincular.')});
 click('w-example',async()=>{await load();if(!still())return;worldResult=worldMod.demoWorldResult(worldRequest||undefined);demoResult=true;$('w-verify').checked=false;$('w-attach').disabled=true;draw();msg('Exemplo sintético carregado; não é evidência de execução.')});
 let native=null;
 click('w-native-read',async()=>{
   msg('');native=null;$('w-native-preview').hidden=true;$('w-native-ok').checked=false;$('w-native-ok').disabled=true;$('w-native-attach').disabled=true;
   const f=$('w-native-file').files[0];if(!f||f.size>28000)throw Error('Selecione o arquivo JSON da prova de navegador.');
   $('w-native-status').textContent='Conferindo schema e SHA-256…';
   try{
     const m=await import('./persona-robo-observation.mjs');
     const proof=await m.importNativeBmoArtifact(await f.arrayBuffer());if(!still())return;native=proof;
     $('w-native-status').textContent='Resultado virtual ROBOFICINA verificado em navegador · importação passiva. HIP orquestração ainda não conectada.';
     $('w-native-preview').textContent=JSON.stringify({observacoes:proof.actions,ticks:proof.ticks,sha256:proof.hash,origem:proof.provenance,execucaoNoEmotion:false},null,2);
     $('w-native-preview').hidden=false;$('w-native-ok').disabled=false;msg('Integridade da prova conferida. Nenhum cenário foi executado.');
   }catch(e){if(still())$('w-native-status').textContent='Prova não vinculada: '+e.message;throw e}
 });
 $('w-native-ok').onchange=()=>{$('w-native-attach').disabled=!native||!$('w-native-ok').checked};
 click('w-native-attach',()=>{
   if(!native||!$('w-native-ok').checked)return;
   if(project().worldSessions.some(w=>w.hash===native.hash))return msg('Esta prova já está no grafo; nenhum registro duplicado.');
   const toSave=native;native=null;worldResult=null;return act(s=>core.attachNativeBmo(s,toSave),'Prova de navegador vinculada. O mundo e o HIP não foram acionados.');
 });
 $('w-verify').onchange=()=>{$('w-attach').disabled=!worldResult||demoResult||!$('w-verify').checked};
 click('w-attach',()=>{if(!worldResult||demoResult||!$('w-verify').checked)return;const report=worldMod.worldReport(worldResult);worldResult=null;return act(s=>core.attachWorldRun(s,report),'Resumo técnico vinculado; o arquivo bruto não foi persistido.')});
}
function evolution(p){desk.innerHTML='<div class="panel"><h2>Grafo local e retenção</h2><p>O grafo liga registros reais do projeto. O treinamento técnico é separado e nunca promove resultados automaticamente. A remoção de fonte invalida versões dependentes.</p><div id="e-graph"></div><details><summary>Ver nós e relações</summary><pre id="e-json"></pre></details></div><div class="panel"><h2>Versões e rollback</h2><div id="e-versions"></div></div><div class="panel"><h2>Replay do relatório da sessão</h2><button id="e-replay" disabled>Inspecionar sequência de eventos</button><pre id="e-replay-summary" hidden></pre></div>';
 const g=core.graph(studio.state);row($('e-graph'),'Conexões registradas',`${g.nodes.length} nós · ${g.edges.length} ligações`);$('e-json').textContent=JSON.stringify(g,null,2);
 list('e-versions',p.versions||[],(t,v)=>{const active=v.id===p.activeVersion||v.id===p.activeVersion?.id;const invalid=v.revoked||v.invalid||v.eligible===false;const r=row(t,v.id,active?'Ativa':invalid?'Indisponível · fonte revogada':'Versão arquivada');if(active||invalid)return;const b=elem('button','Voltar para '+v.id);b.onclick=()=>safe(()=>{if(!confirm('Restaurar esta versão do personagem?'))return;fusion=fusionDraft=null;return act(s=>core.rollback(s,v.id),'Versão restaurada.')});r.append(b)});
 const stored=p.worldSessions?.at(-1), replaySource=worldResult||stored?.report;$('e-replay').disabled=!replaySource;
 click('e-replay',async()=>{
   if(!worldResult&&stored?.kind==='roboficina-browser-receipt'){
     const m=await import('./persona-robo-observation.mjs');if(screen!==10||project().id!==p.id)return;
     const proof=m.checkStoredNativeBmo(stored),e=$('e-replay-summary');e.hidden=false;e.textContent=JSON.stringify(proof.events,null,2);
     return msg('Replay de 6 observações da prova de navegador ROBOFICINA, importação passiva. HIP ainda não conectado.');
   }
   worldMod ||= await import('./persona-world.mjs');if(screen!==10||project().id!==p.id)return;
   const e=$('e-replay-summary');e.hidden=false;e.textContent=JSON.stringify(worldMod.replayWorld(replaySource,24),null,2);
   msg(replaySource.origin==='synthetic-fixture'?'Sequência do exemplo sintético, sem executar o cenário.':'Sequência lida do relatório; o cenário não foi executado.');
 });
}
try{studio=await core.openStudio();saveLabel();render(false);if(studio.warning)msg(studio.warning,true)}catch(e){msg('Não foi possível abrir Persona Lab: '+e.message,true)}

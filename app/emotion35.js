'use strict';
const ROUTES=[
['P�gina inicial','In�cio','index.html','home'],['Est�dio de express�es','Est�dio','lcd.html','face'],['Receitas e geometria','Est�dio','vector.html','face'],['Estados ao vivo','Laborat�rio','laboratorio.html','live'],['Est�mulos e estados','Laborat�rio','laboratorio.html','live'],['Corpos virtuais','Laborat�rio','laboratorio.html','body'],['Biblioteca e quarentena','Laborat�rio','lcd.html','library'],['Receitas vetoriais','Est�dio','vector.html','face'],['Mundo 3D','Laborat�rio','laboratorio.html','body'],['Juntas e calibra��o','Laborat�rio','laboratorio.html','body'],['Placa EMO-P','Hardware','integration.html','hardware'],['Personalidade regional','Laborat�rio','laboratorio.html','region'],['Aprendizado','Laborat�rio','laboratorio.html','learn'],['Consolidar experi�ncias','Laborat�rio','laboratorio.html','learn'],['Teste cego','Laborat�rio','laboratorio.html','blind'],['Configura��es e privacidade','Configura��es','laboratorio.html','settings'],['Instru��o','Configura��es','laboratorio.html','guide'],['Sequ�ncias sociais','Anima��o','advanced.html','timeline'],['Est�dio de anima��o','Anima��o','advanced.html','timeline'],['Scanner de v�deo e mimetismo','Scanner de v�deo','persona.html','scanner'],['Vetores e geometria','Est�dio','vector.html','face'],['Central de integra��o','Integra��o','integration.html','integration'],['Conex�o de dispositivos','Integra��o','network.html','integration'],['Central de diagn�stico','Integra��o','diagnostico.html','diagnosis'],['Visor limpo','Hardware','display.html','visor'],['Evolu��o de repert�rio','Laborat�rio','evolution.html','learn'],['Microexpress�es aut�nomas','Hardware','advanced.html','micro'],['Voz, fonemas e lip-sync','Anima��o','advanced.html','lip'],['Simulador de hardware e �ptica','Hardware','persona.html','hardware'],['�rvore de comportamento','Laborat�rio','advanced.html','tree'],['Camadas, part�culas e VFX','Est�dio','lcd.html','vfx'],['Transi��es e curvas','Anima��o','advanced.html','curve'],['Arena de cen�rios e estresse','Hardware','diagnostico.html','stress'],['Exportador de firmware e sprites','Hardware','integration.html','export'],['Pele sint�tica e atuadores faciais','Hardware','persona.html','humanoid']
].map(([name,category,legacy,kind],i)=>({id:i+1,name,category,legacy,kind}));
if(typeof module!=='undefined')module.exports={ROUTES};
if(typeof document!=='undefined'){
const $=s=>document.querySelector(s), stage=$('#stage');
let roiResult=null,ripReceipt=null,roiSelected="visor",roi=EMO35ROI.defaultROI();let scannerLegacy=false, route=1, recipe=LCD.recipe('alegria',4), shape='retangular',mode='LCD',step=0,feedback=[],running=false,clock=null;
const btn=(label,act,cls='')=>'<button class="'+cls+'" data-act="'+act+'">'+label+'</button>';
const buttons=(arr)=>'<div class="controls">'+arr.map(([a,b,c])=>btn(a,b,c)).join('')+'</div>';
const panel=(title,content,cls='')=>'<section class="panel '+cls+'"><h3>'+title+'</h3><div class="contents">'+content+'</div></section>';
const entry=(a,b='')=>'<div class="entry"><b>'+a+'</b><br>'+b+'</div>';
const slider=(label,key,min,max,step,val)=>'<div class="control"><label>'+label+' <output>'+val+'</output></label><input aria-label="'+label+'" data-param="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></div>';
const select=(label,key,values,chosen='')=>'<div class="control"><label>'+label+'</label><select aria-label="'+label+'" data-select="'+key+'">'+values.map(v=>'<option '+(v===chosen?'selected':'')+'>'+v+'</option>').join('')+'</select></div>';
const list=(arr)=>arr.map(x=>entry(x)).join('');
const chart=(points='0,112 55,90 110,104 165,43 220,62 280,25 340,39 400,10')=>'<svg class="chart" viewBox="0 0 400 135" role="img" aria-label="Curva de demonstra��o"><polyline points="'+points+'" fill="none" stroke="#59dcf2" stroke-width="3"/><path d="M0 103 Q100 40 180 82 T400 55" stroke="#d49c64" fill="none" opacity=".65"/></svg>';
const metrics=(arr)=>'<div class="metrics">'+arr.map(([a,b,c])=>'<div class="metric"><b>'+a+'</b><h3>'+b+'</h3><small>'+c+'</small></div>').join('')+'</div>';
const bars=()=>'<div class="bars">'+['�nimo','Estresse','Curiosidade','Cansa�o'].map((a,i)=>'<label>'+a+' � demo<progress value="'+[84,12,78,18][i]+'" max="100"></progress></label>').join('')+'</div>';
const head=(human=false)=>EMO35Art.render(recipe,shape,human);
const preview=()=>'<div class="preview" data-preview>'+head(mode==='Humanoide simulado')+'</div>';
const players=()=>buttons([['? Reproduzir','play'],['? Pausar','pause'],['? Reiniciar','reset'],['Salvar JSON','save']]);
const modeSelect=()=>select('Modo de opera��o','mode',['LCD','Humanoide simulado'],mode);
const family=()=>select('Fam�lia da express�o','family',Object.keys(LCD.families),recipe.family);
const params=()=>[['Abertura dos olhos','eye',.06,1,.01],['Inclina��o dos olhos','tilt',-45,45,1],['Dilata��o da pupila','pupil',0,1,.01],['Curvatura da boca','mouth',-1,1,.01],['�ngulo da sobrancelha','brow',-45,45,1],['Dura��o da transi��o','duration',.2,30,.1],['Frequ�ncia de piscadas','blink',0,10,.1]].map(([a,b,c,d,e])=>slider(a,b,c,d,e,recipe[b])).join('');
const timeline=()=>'<div class="timeline">'+['Express�o','Olhos','Boca / visemas','VFX','�udio'].map((a,i)=>'<div>'+a+'</div>'+Array.from({length:8},(_,j)=>'<div>'+(j%2===0?'?':'')+' '+(i===0?j*4:'')+'</div>').join('')).join('')+'</div>';
const native=(r)=>'<a href="'+r.legacy+'">Abrir bancada existente ?</a>';
const common=()=>entry('Ambiente de desenvolvimento','Somente visualiza��o e dados sint�ticos; nenhuma ativa��o de dispositivo.');
function render(){
let r=ROUTES[route-1];document.body.dataset.route=route;document.title='EMOTION - '+r.id+'. '+r.name;
let cats=[...new Set(ROUTES.map(x=>x.category))];$('#categories').innerHTML=cats.map(c=>'<button data-route="'+ROUTES.find(x=>x.category===c).id+'" class="'+(c===r.category?'active':'')+'">'+c.toUpperCase()+'</button>').join('');$('#routes').innerHTML=ROUTES.map(x=>'<button data-route="'+x.id+'" title="'+x.name+'" class="'+(x.id===route?'active':'')+'">'+String(x.id).padStart(2,'0')+' '+(x.id===route?x.name:'')+'</button>').join('');
if(r.kind==="scanner"&&!scannerLegacy&&globalThis.EMOScannerR5){EMOScannerR5.mount(stage);return;}if(globalThis.EMOScannerR5)EMOScannerR5.dispose();let m=metrics([[String(route).padStart(2,'0'),'BANCADA',r.name],['LOCAL','MODO','Sem aquisi��o de c�mera'],[String(LCD.catalog().length),'RECEITAS LCD','Cat�logo real do motor existente'],['SIMULADO','DISPOSITIVOS','Sem m�tricas f�sicas']]), left='',middle='',right='',bottom='';
if(r.kind==='home'){
 m=metrics([['120','PERSONALIDADES','Cat�logo original'],[String(LCD.catalog().length),'EXPRESS�ES-BASE','Cat�logo LCD existente'],['1.920','REA��ES & EST�MULOS','Meta do cat�logo original'],['1.440','SEQU�NCIAS & ANIMA��ES','Meta do cat�logo original']]);
 left=panel('Perfil do rob� � contexto',entry('EXPLORADOR ACOLHEDOR','Sess�o de demonstra��o')+buttons([['Iniciar nova sess�o','reset'],['Scanner de v�deo','20'],['Hist�rico de receitas','7'],['Dispositivos','23']])+chart());
 middle=panel('Simulador de tela LCD � preview em tempo real',preview()+bars());
 right=panel('S�ntese de comportamento',entry('Base tripla','Arqu�tipo � perfil � temperamento (exemplo)')+list(['Elogio  alegria','Estudo � ativo','Olhar � foco central'])+buttons([['Testar est�mulo','play'],['N�s vetoriais','21']]));
 bottom='<div class="cards">'+[['?','Est�dio de express�es',2],['?','Laborat�rio 3D',9],['?','Scanner de v�deo',20],['?','Est�dio de anima��o',19],['?','Hardware e exporta��o',34],['?','Matriz de aprendizado',13]].map(([a,b,c])=>'<button data-route="'+c+'"><b>'+a+'</b>'+b+'</button>').join('')+'</div>';
}else if(r.kind==='face'){
 left=panel('01. Arqu�tipos de personalidade',family()+list(['Acolhedor Delicado','Explorador','Guardi�o','Brincalh�o','Anal�tico'])+chart()+slider('Acolhimento','demo',0,100,1,84)+slider('Energia','demo',0,100,1,75));
 middle=panel('02. Monitor de simula��o LCD',select('Formato da tela','shape',LCD.shapes.slice(0,7),shape)+preview()+players());
 right=panel('03. Par�metros da express�o',params()+buttons([['Salvar receita','save'],['Biblioteca','7']]));
}else if(r.kind==='library'){
 left=panel('Busca e categorias',family()+entry('Quarentena','Sem arquivos importados nesta sess�o')+'<a href="roboficina-face-bank.html">Banco local ROBOFICINA  importar express�es</a>'+native(r));
 middle=panel('Biblioteca de receitas � motor LCD','<div class="gallery">'+LCD.catalog().filter(v=>v.family===recipe.family).map(v=>'<button data-recipe="'+v.id+'">'+LCD.svg(v)+'<span>'+v.name+'</span></button>').join('')+'</div>', 'wide');
 right='';
}else if(r.kind==='scanner'){
 bottom='<section class="panel"><h3>Linha do tempo de anota��o sint�tica</h3><div class="contents">'+timeline()+'</div></section>';
 m='<div class="scanner-steps">'+['1. �ncora','2. Rastreamento (manual)','3. Galeria de refino','4. Olhar e contexto','5. Persona fict�cia'].map((x,i)=>btn(x,'step'+i,i===step?'active':'')).join('')+'</div>';
 left=panel('Ferramentas � anota��o demonstrativa',list(['La�o magn�tico � refer�ncia','ROI facial / tela','Pincel de sele��o','�ncoras faciais','Vetor de olhar'])+slider('Sensibilidade do la�o','demo',0,100,1,82)+slider('Suaviza��o de borda','demo',0,100,1,65)+common());
 middle=panel('Alvo sint�tico: rob� fict�cio � etapa '+(step+1),'<div class="preview roi-preview"><canvas id="roi-canvas" width="160" height="100" aria-label="Quadro sint�tico efetivamente analisado com ret�ngulos anotados"></canvas></div>'+select('Regi�o anotada','roi-region',['body','visor','leftEye','rightEye','mouth'],roiSelected)+'<div class="roi-grid">'+['x','y','w','h'].map(k=>'<label>'+k.toUpperCase()+'<input aria-label="ROI '+k+'" type="number" data-roi="'+k+'" value="'+roi[roiSelected][k]+'" min="0" max="160"></label>').join('')+'</div>'+buttons([['Anterior','prevstep'],['Pr�ximo','nextstep'],['Exportar apontamentos','save']]));
 right=panel('Inspe��o e refino',entry('APENAS PERSONAGEM FICT�CIO','Geometria anotada de quadro sint�tico; n�o infere pessoas.')+(roiResult?entry('Resultado geom�trico',roiResult.decision+' � '+roiResult.stable+'/3 regi�es est�veis'):'')+(ripReceipt?entry('Evid�ncia RIP importada',ripReceipt.wholeTracks+'  '+ripReceipt.roiTracks+' regi�es; '+ripReceipt.decision):'')+buttons([['Voltar ao scanner R5','scanner-r5'],['Analisar 2 quadros sint�ticos','roi-test','bright'],['Testar oclus�o / absten��o','roi-abstain']])+'<label>Importar recibo RIP (JSON local)<input id="rip-evidence" type="file" accept="application/json,.json"></label><p><a href="fictional-anchor.html">Ancora e rastreamento local em dois quadros (experimental)</a></p><p><a href="fictional-display-review.html">Importar geometria fict�cia revisada (modo candidato)</a></p>'+buttons([['Aprovar anota��o','approve'],['Rever anota��o','review']])+entry('Avalia��es da sess�o',String(feedback.length))+native(r));
}else if(r.kind==='visor'){stage.innerHTML='<div class="visor">'+LCD.svg(recipe)+'</div>';return;}
else if(r.kind==='diagnosis'){
 left=panel('01. Testes automatizados de sistema',list(['Renderizador SVG','Cat�logo local','Valida��o de receita','Rede: desligada','Captura: desligada','Controlador f�sico: n�o testado'])+btn('Verificar motor local','diagnose','bright')+entry('Resultado','Aguardando teste'));
 middle=panel('02. Valida��o manual',list(['Orienta��o de tela','Persist�ncia e recupera��o','Sincronia entre m�dulos','Servo humanoide: n�o homologado','Sincronia de �udio: n�o homologada'])+native(r),'wide');right='';
}else if(r.kind==='tree'){
 left=panel('Biblioteca de n�s',list(['Est�mulo','Condi��o','L�gica e mem�ria','A��o e express�o'])+btn('Simular est�mulo','play'));
 middle=panel('Editor de �rvore de comportamento','<div class="nodegrid">'+['Barulho s�bito','Cansa�o > 70%','Prioridade','Repouso','Mem�ria','Susto','Noite','Toque','Irrita��o leve'].map(x=>btn(x,'node')).join('')+'</div>'+common());
 right=panel('Depurador simulado',preview()+bars()+players());
}else if(['timeline','lip'].includes(r.kind)){
 left=panel(r.kind==='lip'?'01. Voz e fonemas':'01. Sequ�ncias e onion skinning',list(r.kind==='lip'?['A � vogal aberta','E � m�dia','I � fechada','O � arredondada','U � labial','M/B/P','F/V','S/Z']:['Boas-vindas','Susto','Risada','Sono'])+slider('Suaviza��o','demo',0,100,1,42)+modeSelect());
 middle=panel('02. Pr�via e sincroniza��o',preview()+players());
 right=panel('03. Propriedades',family()+params().slice(0,params().length)+native(r));
 bottom=panel('04. Linha do tempo multitrilha � ilustra��o de layout',timeline());
}else if(['body','humanoid','micro','live','hardware','vfx','curve','stress','export','integration','learn','blind','region','settings','guide'].includes(r.kind)){
const cfg={
body:['Estados internos & est�mulos','Perspectiva 3D � esquema de rob�','Calibra��o de juntas � somente simula��o',['�nimo','Estresse','Curiosidade','Cansa�o','�ngulo de cabe�a','Bra�o esquerdo','Bra�o direito']],
humanoid:['Mapeamento FACS e pele sint�tica','Vista esquem�tica de cabe�a sint�tica','Grupos de atua��o (sem comando f�sico)',['Sobrancelhas','Orbicular','Zigom�tico','Mand�bula','Tens�o demonstrativa']],
micro:['Motor de piscadas e respira��o','Microexpress�es � simula��o','Sacadas oculares e foco',['Intervalo de piscada','Probabilidade dupla','Pulso','Respira��o','Microtremor']],
live:['Estados internos & est�mulos','Simulador de estados','Avalia��o r�pida',['�nimo','Estresse','Curiosidade','Cansa�o']],
hardware:['Perfis de display e �ptica','Simula��o de tela LCD','M�tricas te�ricas � sem hardware',['Reflexo','Difus�o','Brilho','Dist�ncia']],
vfx:['Ordem de camadas VFX','Composi��o de camadas','Propriedades do emissor',['Fa�scas','Cora��es','Suor','Rubor','Glitch','Sono']],
curve:['Matriz de transi��es e atrasos','Editor de curvas � demonstra��o','Preview da transi��o',['Antecipa��o','Suaviza��o','Overshoot','Amortecimento']],
stress:['Roteiros de estresse','Gr�fico de estabilidade demonstrativo','Relat�rio de cen�rio',['Ambiente ruidoso','Noite silenciosa','Falhas consecutivas','Sobrecarga']],
export:['Alvo de hardware e compress�o','Pr�via de configura��o JSON','Pacote de configura��o (n�o firmware)',['Espa�o te�rico','Compress�o RLE','Vetores','Tabela FACS']],
integration:['Transmissor de express�es','Pr�via local da express�o','Configura��o de protocolo (n�o transmitida)',['Intensidade','Dura��o','Prioridade','Destino simulado']],
learn:['Conex�es est�mulo  express�o','Grafo de aprendizado � demonstra��o','Hist�rico e avalia��es',['Elogio','Carinho','Barulho','Novidade','Descanso']],
blind:['Op��es de resposta','Teste cego local','Avalia��o da sess�o',['Alegria','Surpresa','Medo','Tristeza','Raiva','Neutro']],
region:['Estilo regional','Par�metros de comportamento','Modo de intera��o',['Mineiro','Paulista','Carioca','Nordestino','Neutro']],
settings:['Prefer�ncias de voz e �udio','Privacidade e armazenamento','Backup e restaura��o',['C�mera desligada','Microfone desligado','Rede desligada']],
guide:['01. Explorar','02. Criar e aprender','03. Seguran�a',['Abrir laborat�rio','Modelar express�es','Avaliar rea��o','Opera��o offline']]
}[r.kind];
 left=panel(cfg[0],list(cfg[3])+modeSelect()+family());
 let vis=['curve','stress','learn'].includes(r.kind)?chart()+chart():r.kind==='export'?'<pre class="code" id="jsonpreview">'+JSON.stringify(recipe,null,2)+'</pre>':preview();
 if(r.kind==='humanoid'&&mode==='LCD')vis='<div class="preview" data-preview>'+head(true)+'</div>';
 middle=panel(cfg[1],vis+bars()+players());
 right=panel(cfg[2],cfg[3].slice(0,5).map((a,i)=>slider(a,'demo',0,100,1,42+i*9)).join('')+buttons([['Gostei','approve'],['Rever','review']])+common()+native(r));
}
stage.innerHTML=m+'<div class="work">'+left+middle+right+'</div>'+bottom;if(route===20)drawROI();
}
function drawROI(){const canvas=document.getElementById('roi-canvas');if(!canvas)return;const f=EMO35ROI.fixture(0),ctx=canvas.getContext('2d');ctx.putImageData(new ImageData(new Uint8ClampedArray(f.rgba),f.width,f.height),0,0);for(const [k,r] of Object.entries(roi)){ctx.strokeStyle=k===roiSelected?'#ffce7a':'#70f0ff';ctx.lineWidth=k===roiSelected?1.4:.7;ctx.strokeRect(r.x,r.y,r.w,r.h)}}
function navigate(n){if(n<1||n>35)return;route=n;history.replaceState(null,'','#'+n);render();}
function update(){document.querySelectorAll('[data-preview]').forEach(e=>e.innerHTML=head(mode==='Humanoide simulado'||route===35));const c=$('#jsonpreview');if(c)c.textContent=JSON.stringify(recipe,null,2)}
function status(t){$('#status').textContent=t+' � Simula��o local | Sem hardware f�sico'}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.route){navigate(+b.dataset.route);return}if(b.dataset.recipe){recipe=LCD.catalog().find(v=>v.id===b.dataset.recipe);navigate(2);return}let a=b.dataset.act;if(!a)return;if(/^\d+$/.test(a)){navigate(+a);return}if(a==='scanner-legacy'){scannerLegacy=true;render();return}else if(a==='scanner-r5'){scannerLegacy=false;render();return}else if(a.startsWith('step')){step=+a.slice(4);render()}else if(a==='nextstep'||a==='prevstep'){step=Math.max(0,Math.min(4,step+(a==='nextstep'?1:-1)));render()}else if(a==='approve'||a==='review'){feedback.push({route,step,verdict:a});status('Avalia��o registrada em mem�ria: '+feedback.length);if(route===20)render()}else if(a==='play'){clearInterval(clock);running=true;let phase=0;clock=setInterval(()=>{if(!running)return;recipe.eye=.5+Math.sin(phase+=.2)*.2;update()},100);status('Pr�via animada')}else if(a==='pause'){running=false;clearInterval(clock);status('Pausado')}else if(a==='reset'){running=false;clearInterval(clock);recipe=LCD.recipe('alegria',4);render()}else if(a==='roi-test'||a==='roi-abstain'){const f=EMO35ROI.fixture(0),g=EMO35ROI.fixture(3);if(a==='roi-abstain'){for(let y=27;y<40;y++)for(let x=55;x<70;x++)g.rgba.set([190,232,202,255],(y*g.width+x)*4)}try{roiResult=EMO35ROI.analyze([f,g],roi,'synthetic-fictional-robot');render();status(roiResult.decision)}catch(err){status(err.message)}}else if(a==='diagnose'){status('Valida��o local: receita '+(LCD.valid(recipe)?'v�lida':'inv�lida')+'; cat�logo '+LCD.catalog().length+'; hardware n�o testado')}else if(a==='save'){let blob=new Blob([JSON.stringify({route,recipe,mode,feedback,roi,roiResult,ripReceipt},null,2)],{type:'application/json'});let link=document.createElement('a');link.download='emotion35-sessao.json';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);status('JSON de sess�o exportado')}else if(a==='node'){status('N� demonstrativo selecionado: '+b.textContent)}});
document.addEventListener('input',e=>{let x=e.target,k=x.dataset.param;if(x.dataset.roi){roi[roiSelected][x.dataset.roi]=Number(x.value);drawROI();return}if(!k)return;x.parentElement.querySelector('output').textContent=x.value;if(k!=='demo'){recipe[k]=Number(x.value);update()}});
document.addEventListener('change',async e=>{let x=e.target,k=x.dataset.select;if(x.id==='rip-evidence'){try{const f=x.files[0];if(!f||f.size>65000)throw Error('Recibo inv�lido');ripReceipt=EMO35ROI.receipt(JSON.parse(await f.text()));render();status('Evid�ncia RIP importada; sem reexecutar nem certificar origem criptogr�fica')}catch(err){status(err.message)}return}if(k==='roi-region'){roiSelected=x.value;render()}else if(k==='family'){recipe=LCD.recipe(x.value,4);render()}else if(k==='shape'){shape=x.value;update()}else if(k==='mode'){mode=x.value;update()}});
navigate(Number(location.hash.slice(1))||1);
}

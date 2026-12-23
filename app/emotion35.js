'use strict';
const ROUTES=[
['Página inicial','Início','index.html','home'],['Estúdio de expressões','Estúdio','lcd.html','face'],['Receitas e geometria','Estúdio','vector.html','face'],['Estados ao vivo','Laboratório','laboratorio.html','live'],['Estímulos e estados','Laboratório','laboratorio.html','live'],['Corpos virtuais','Laboratório','laboratorio.html','body'],['Biblioteca e quarentena','Laboratório','lcd.html','library'],['Receitas vetoriais','Estúdio','vector.html','face'],['Mundo 3D','Laboratório','laboratorio.html','body'],['Juntas e calibração','Laboratório','laboratorio.html','body'],['Placa EMO-P','Hardware','integration.html','hardware'],['Personalidade regional','Laboratório','laboratorio.html','region'],['Aprendizado','Laboratório','laboratorio.html','learn'],['Consolidar experiências','Laboratório','laboratorio.html','learn'],['Teste cego','Laboratório','laboratorio.html','blind'],['Configurações e privacidade','Configurações','laboratorio.html','settings'],['Instrução','Configurações','laboratorio.html','guide'],['Sequências sociais','Animação','advanced.html','timeline'],['Estúdio de animação','Animação','advanced.html','timeline'],['Scanner de vídeo e mimetismo','Scanner de vídeo','persona.html','scanner'],['Vetores e geometria','Estúdio','vector.html','face'],['Central de integração','Integração','integration.html','integration'],['Conexão de dispositivos','Integração','network.html','integration'],['Central de diagnóstico','Integração','diagnostico.html','diagnosis'],['Visor limpo','Hardware','display.html','visor'],['Evolução de repertório','Laboratório','evolution.html','learn'],['Microexpressões autônomas','Hardware','advanced.html','micro'],['Voz, fonemas e lip-sync','Animação','advanced.html','lip'],['Simulador de hardware e óptica','Hardware','persona.html','hardware'],['Árvore de comportamento','Laboratório','advanced.html','tree'],['Camadas, partículas e VFX','Estúdio','lcd.html','vfx'],['Transições e curvas','Animação','advanced.html','curve'],['Arena de cenários e estresse','Hardware','diagnostico.html','stress'],['Exportador de firmware e sprites','Hardware','integration.html','export'],['Pele sintética e atuadores faciais','Hardware','persona.html','humanoid']
].map(([name,category,legacy,kind],i)=>({id:i+1,name,category,legacy,kind}));
if(typeof module!=='undefined')module.exports={ROUTES};
if(typeof document!=='undefined'){
const $=s=>document.querySelector(s), stage=$('#stage');
let route=1, recipe=LCD.recipe('alegria',4), shape='retangular',mode='LCD',step=0,feedback=[],running=false,clock=null;
const btn=(label,act,cls='')=>'<button class="'+cls+'" data-act="'+act+'">'+label+'</button>';
const buttons=(arr)=>'<div class="controls">'+arr.map(([a,b,c])=>btn(a,b,c)).join('')+'</div>';
const panel=(title,content,cls='')=>'<section class="panel '+cls+'"><h3>'+title+'</h3><div class="contents">'+content+'</div></section>';
const entry=(a,b='')=>'<div class="entry"><b>'+a+'</b><br>'+b+'</div>';
const slider=(label,key,min,max,step,val)=>'<div class="control"><label>'+label+' <output>'+val+'</output></label><input aria-label="'+label+'" data-param="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></div>';
const select=(label,key,values,chosen='')=>'<div class="control"><label>'+label+'</label><select aria-label="'+label+'" data-select="'+key+'">'+values.map(v=>'<option '+(v===chosen?'selected':'')+'>'+v+'</option>').join('')+'</select></div>';
const list=(arr)=>arr.map(x=>entry(x)).join('');
const chart=(points='0,112 55,90 110,104 165,43 220,62 280,25 340,39 400,10')=>'<svg class="chart" viewBox="0 0 400 135" role="img" aria-label="Curva de demonstração"><polyline points="'+points+'" fill="none" stroke="#59dcf2" stroke-width="3"/><path d="M0 103 Q100 40 180 82 T400 55" stroke="#d49c64" fill="none" opacity=".65"/></svg>';
const metrics=(arr)=>'<div class="metrics">'+arr.map(([a,b,c])=>'<div class="metric"><b>'+a+'</b><h3>'+b+'</h3><small>'+c+'</small></div>').join('')+'</div>';
const bars=()=>'<div class="bars">'+['Ânimo','Estresse','Curiosidade','Cansaço'].map((a,i)=>'<label>'+a+' · demo<progress value="'+[84,12,78,18][i]+'" max="100"></progress></label>').join('')+'</div>';
const head=(human=false)=>human?'<svg viewBox="0 0 500 370" width="90%" role="img" aria-label="Esquema sintético de cabeça robótica, não humano real"><defs><linearGradient id="skin" x2="1" y2="1"><stop stop-color="#b9d1d9"/><stop offset="1" stop-color="#355b70"/></linearGradient></defs><g stroke="#426982" fill="none"><path d="M0 320H500M250 0V370M30 200H470"/><ellipse cx="250" cy="320" rx="140" ry="28"/></g><path d="M155 140Q152 32 250 25Q350 32 345 140L325 240Q300 286 250 291Q198 286 175 240Z" fill="url(#skin)" stroke="#90d8ec" stroke-width="3"/><g stroke="#21475e" stroke-width="5" fill="#17364c"><ellipse cx="210" cy="140" rx="27" ry="'+Math.max(3,15*recipe.eye)+'"/><ellipse cx="290" cy="140" rx="27" ry="'+Math.max(3,15*recipe.eye)+'"/><path d="M215 222 Q250 '+(222+recipe.mouth*35)+' 285 222" stroke-linecap="round" fill="none"/><path d="M250 145L235 195 264 195" fill="none"/></g><g fill="#56e5fc" stroke="#277c90">'+[[183,116],[235,112],[265,112],[317,116],[181,178],[319,178],[213,220],[287,220],[250,252]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5"/>').join('')+'</g><path d="M210 290L190 340H310L290 290" fill="#34576c" stroke="#73b4c8"/><text x="250" y="362" fill="#79cce5" text-anchor="middle" font-size="12">ESQUEMA DE ATUADORES · SIMULAÇÃO</text></svg>':'<div class="bezel">'+LCD.svg(recipe,shape,[],320,240)+'</div>';
const preview=()=>'<div class="preview" data-preview>'+head(mode==='Humanoide simulado')+'</div>';
const players=()=>buttons([['▶ Reproduzir','play'],['Ⅱ Pausar','pause'],['↻ Reiniciar','reset'],['Salvar JSON','save']]);
const modeSelect=()=>select('Modo de operação','mode',['LCD','Humanoide simulado'],mode);
const family=()=>select('Família da expressão','family',Object.keys(LCD.families),recipe.family);
const params=()=>[['Abertura dos olhos','eye',.06,1,.01],['Inclinação dos olhos','tilt',-45,45,1],['Dilatação da pupila','pupil',0,1,.01],['Curvatura da boca','mouth',-1,1,.01],['Ângulo da sobrancelha','brow',-45,45,1],['Duração da transição','duration',.2,30,.1],['Frequência de piscadas','blink',0,10,.1]].map(([a,b,c,d,e])=>slider(a,b,c,d,e,recipe[b])).join('');
const timeline=()=>'<div class="timeline">'+['Expressão','Olhos','Boca / visemas','VFX','Áudio'].map((a,i)=>'<div>'+a+'</div>'+Array.from({length:8},(_,j)=>'<div>'+(j%2===0?'◆':'•')+' '+(i===0?j*4:'')+'</div>').join('')).join('')+'</div>';
const native=(r)=>'<a href="'+r.legacy+'">Abrir bancada existente ↗</a>';
const common=()=>entry('Ambiente de desenvolvimento','Somente visualização e dados sintéticos; nenhuma ativação de dispositivo.');
function render(){
let r=ROUTES[route-1];document.title='EMOTION — '+r.id+'. '+r.name;
let cats=[...new Set(ROUTES.map(x=>x.category))];$('#categories').innerHTML=cats.map(c=>'<button data-route="'+ROUTES.find(x=>x.category===c).id+'" class="'+(c===r.category?'active':'')+'">'+c.toUpperCase()+'</button>').join('');$('#routes').innerHTML=ROUTES.map(x=>'<button data-route="'+x.id+'" title="'+x.name+'" class="'+(x.id===route?'active':'')+'">'+String(x.id).padStart(2,'0')+' '+(x.category===r.category?x.name:'')+'</button>').join('');
let m=metrics([[String(route).padStart(2,'0'),'BANCADA',r.name],['LOCAL','MODO','Sem aquisição de câmera'],[String(LCD.catalog().length),'RECEITAS LCD','Catálogo real do motor existente'],['SIMULADO','DISPOSITIVOS','Sem métricas físicas']]), left='',middle='',right='',bottom='';
if(r.kind==='home'){
 m=metrics([['120','PERSONALIDADES','Catálogo original'],[String(LCD.catalog().length),'EXPRESSÕES-BASE','Catálogo LCD existente'],['1.920','REAÇÕES & ESTÍMULOS','Meta do catálogo original'],['1.440','SEQUÊNCIAS & ANIMAÇÕES','Meta do catálogo original']]);
 left=panel('Perfil do robô · contexto',entry('EXPLORADOR ACOLHEDOR','Sessão de demonstração')+buttons([['Iniciar nova sessão','reset'],['Scanner de vídeo','20'],['Histórico de receitas','7'],['Dispositivos','23']])+chart());
 middle=panel('Simulador de tela LCD · preview em tempo real',preview()+bars());
 right=panel('Síntese de comportamento',entry('Base tripla','Arquétipo · perfil · temperamento (exemplo)')+list(['Elogio → alegria','Estudo · ativo','Olhar · foco central'])+buttons([['Testar estímulo','play'],['Nós vetoriais','21']]));
 bottom='<div class="cards">'+[['♧','Estúdio de expressões',2],['◇','Laboratório 3D',9],['◎','Scanner de vídeo',20],['▤','Estúdio de animação',19],['▣','Hardware e exportação',34],['⌘','Matriz de aprendizado',13]].map(([a,b,c])=>'<button data-route="'+c+'"><b>'+a+'</b>'+b+'</button>').join('')+'</div>';
}else if(r.kind==='face'){
 left=panel('01. Arquétipos de personalidade',family()+list(['Acolhedor Delicado','Explorador','Guardião','Brincalhão','Analítico'])+chart()+slider('Acolhimento','demo',0,100,1,84)+slider('Energia','demo',0,100,1,75));
 middle=panel('02. Monitor de simulação LCD',select('Formato da tela','shape',LCD.shapes.slice(0,7),shape)+preview()+players());
 right=panel('03. Parâmetros da expressão',params()+buttons([['Salvar receita','save'],['Biblioteca','7']]));
}else if(r.kind==='library'){
 left=panel('Busca e categorias',family()+entry('Quarentena','Sem arquivos importados nesta sessão')+native(r));
 middle=panel('Biblioteca de receitas · motor LCD','<div class="gallery">'+LCD.catalog().filter(v=>v.family===recipe.family).map(v=>'<button data-recipe="'+v.id+'">'+LCD.svg(v)+'<span>'+v.name+'</span></button>').join('')+'</div>', 'wide');
 right='';
}else if(r.kind==='scanner'){
 bottom='<section class="panel"><h3>Linha do tempo de anotação sintética</h3><div class="contents">'+timeline()+'</div></section>';
 m='<div class="scanner-steps">'+['1. Âncora','2. Rastreamento (manual)','3. Galeria de refino','4. Olhar e contexto','5. Persona fictícia'].map((x,i)=>btn(x,'step'+i,i===step?'active':'')).join('')+'</div>';
 left=panel('Ferramentas · anotação demonstrativa',list(['Laço magnético · referência','ROI facial / tela','Pincel de seleção','Âncoras faciais','Vetor de olhar'])+slider('Sensibilidade do laço','demo',0,100,1,82)+slider('Suavização de borda','demo',0,100,1,65)+common());
 middle=panel('Alvo sintético: robô fictício · etapa '+(step+1),'<div class="preview"><svg viewBox="0 0 580 320" width="100%" role="img" aria-label="Robô fictício anotado"><rect width="580" height="320" fill="#294252"/><path d="M0 250H580M100 0V250M480 0V250" stroke="#52758b"/><rect x="160" y="35" width="220" height="235" rx="25" fill="#538887" stroke="#60edff" stroke-width="4"/><rect x="184" y="60" width="172" height="113" rx="12" fill="#b3e7d8"/><circle cx="233" cy="111" r="7" fill="#172d37"/><circle cx="306" cy="111" r="7" fill="#172d37"/><path d="M250 142Q270 158 289 142" fill="none" stroke="#172d37" stroke-width="4"/><g fill="#5de4f5"><circle cx="233" cy="111" r="5"/><circle cx="306" cy="111" r="5"/><circle cx="270" cy="147" r="5"/></g><rect x="184" y="60" width="172" height="113" fill="none" stroke="#58f1ff" stroke-dasharray="9 5"/><path d="M270 115L460 165" stroke="#5ce7fa" stroke-width="3"/><text x="160" y="25" fill="#85f1ff">ROI · MARCAÇÃO DE EXEMPLO</text><text x="390" y="155" fill="#85f1ff">Alvo fictício</text></svg></div>'+buttons([['Anterior','prevstep'],['Próximo','nextstep'],['Exportar apontamentos','save']]));
 right=panel('Inspeção e refino',entry('APENAS PERSONAGEM FICTÍCIO','Ilustração sintética. Não executa detector nem inferência de pessoas.')+buttons([['Aprovar anotação','approve'],['Rever anotação','review']])+entry('Avaliações da sessão',String(feedback.length))+native(r));
}else if(r.kind==='visor'){stage.innerHTML='<div class="visor">'+LCD.svg(recipe)+'</div>';return;}
else if(r.kind==='diagnosis'){
 left=panel('01. Testes automatizados de sistema',list(['Renderizador SVG','Catálogo local','Validação de receita','Rede: desligada','Captura: desligada','Controlador físico: não testado'])+btn('Verificar motor local','diagnose','bright')+entry('Resultado','Aguardando teste'));
 middle=panel('02. Validação manual',list(['Orientação de tela','Persistência e recuperação','Sincronia entre módulos','Servo humanoide: não homologado','Sincronia de áudio: não homologada'])+native(r),'wide');right='';
}else if(r.kind==='tree'){
 left=panel('Biblioteca de nós',list(['Estímulo','Condição','Lógica e memória','Ação e expressão'])+btn('Simular estímulo','play'));
 middle=panel('Editor de árvore de comportamento','<div class="nodegrid">'+['Barulho súbito','Cansaço > 70%','Prioridade','Repouso','Memória','Susto','Noite','Toque','Irritação leve'].map(x=>btn(x,'node')).join('')+'</div>'+common());
 right=panel('Depurador simulado',preview()+bars()+players());
}else if(['timeline','lip'].includes(r.kind)){
 left=panel(r.kind==='lip'?'01. Voz e fonemas':'01. Sequências e onion skinning',list(r.kind==='lip'?['A · vogal aberta','E · média','I · fechada','O · arredondada','U · labial','M/B/P','F/V','S/Z']:['Boas-vindas','Susto','Risada','Sono'])+slider('Suavização','demo',0,100,1,42)+modeSelect());
 middle=panel('02. Prévia e sincronização',preview()+players());
 right=panel('03. Propriedades',family()+params().slice(0,params().length)+native(r));
 bottom=panel('04. Linha do tempo multitrilha · ilustração de layout',timeline());
}else if(['body','humanoid','micro','live','hardware','vfx','curve','stress','export','integration','learn','blind','region','settings','guide'].includes(r.kind)){
const cfg={
body:['Estados internos & estímulos','Perspectiva 3D · esquema de robô','Calibração de juntas · somente simulação',['Ânimo','Estresse','Curiosidade','Cansaço','Ângulo de cabeça','Braço esquerdo','Braço direito']],
humanoid:['Mapeamento FACS e pele sintética','Vista esquemática de cabeça sintética','Grupos de atuação (sem comando físico)',['Sobrancelhas','Orbicular','Zigomático','Mandíbula','Tensão demonstrativa']],
micro:['Motor de piscadas e respiração','Microexpressões · simulação','Sacadas oculares e foco',['Intervalo de piscada','Probabilidade dupla','Pulso','Respiração','Microtremor']],
live:['Estados internos & estímulos','Simulador de estados','Avaliação rápida',['Ânimo','Estresse','Curiosidade','Cansaço']],
hardware:['Perfis de display e óptica','Simulação de tela LCD','Métricas teóricas · sem hardware',['Reflexo','Difusão','Brilho','Distância']],
vfx:['Ordem de camadas VFX','Composição de camadas','Propriedades do emissor',['Faíscas','Corações','Suor','Rubor','Glitch','Sono']],
curve:['Matriz de transições e atrasos','Editor de curvas · demonstração','Preview da transição',['Antecipação','Suavização','Overshoot','Amortecimento']],
stress:['Roteiros de estresse','Gráfico de estabilidade demonstrativo','Relatório de cenário',['Ambiente ruidoso','Noite silenciosa','Falhas consecutivas','Sobrecarga']],
export:['Alvo de hardware e compressão','Prévia de configuração JSON','Pacote de configuração (não firmware)',['Espaço teórico','Compressão RLE','Vetores','Tabela FACS']],
integration:['Transmissor de expressões','Prévia local da expressão','Configuração de protocolo (não transmitida)',['Intensidade','Duração','Prioridade','Destino simulado']],
learn:['Conexões estímulo → expressão','Grafo de aprendizado · demonstração','Histórico e avaliações',['Elogio','Carinho','Barulho','Novidade','Descanso']],
blind:['Opções de resposta','Teste cego local','Avaliação da sessão',['Alegria','Surpresa','Medo','Tristeza','Raiva','Neutro']],
region:['Estilo regional','Parâmetros de comportamento','Modo de interação',['Mineiro','Paulista','Carioca','Nordestino','Neutro']],
settings:['Preferências de voz e áudio','Privacidade e armazenamento','Backup e restauração',['Câmera desligada','Microfone desligado','Rede desligada']],
guide:['01. Explorar','02. Criar e aprender','03. Segurança',['Abrir laboratório','Modelar expressões','Avaliar reação','Operação offline']]
}[r.kind];
 left=panel(cfg[0],list(cfg[3])+modeSelect()+family());
 let vis=['curve','stress','learn'].includes(r.kind)?chart()+chart():r.kind==='export'?'<pre class="code" id="jsonpreview">'+JSON.stringify(recipe,null,2)+'</pre>':preview();
 if(r.kind==='humanoid'&&mode==='LCD')vis='<div class="preview" data-preview>'+head(true)+'</div>';
 middle=panel(cfg[1],vis+bars()+players());
 right=panel(cfg[2],cfg[3].slice(0,5).map((a,i)=>slider(a,'demo',0,100,1,42+i*9)).join('')+buttons([['Gostei','approve'],['Rever','review']])+common()+native(r));
}
stage.innerHTML=m+'<div class="work">'+left+middle+right+'</div>'+bottom;
}
function navigate(n){if(n<1||n>35)return;route=n;history.replaceState(null,'','#'+n);render();}
function update(){document.querySelectorAll('[data-preview]').forEach(e=>e.innerHTML=head(mode==='Humanoide simulado'||route===35));const c=$('#jsonpreview');if(c)c.textContent=JSON.stringify(recipe,null,2)}
function status(t){$('#status').textContent=t+' · Simulação local | Sem hardware físico'}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.route){navigate(+b.dataset.route);return}if(b.dataset.recipe){recipe=LCD.catalog().find(v=>v.id===b.dataset.recipe);navigate(2);return}let a=b.dataset.act;if(!a)return;if(/^\d+$/.test(a)){navigate(+a);return}if(a.startsWith('step')){step=+a.slice(4);render()}else if(a==='nextstep'||a==='prevstep'){step=Math.max(0,Math.min(4,step+(a==='nextstep'?1:-1)));render()}else if(a==='approve'||a==='review'){feedback.push({route,step,verdict:a});status('Avaliação registrada em memória: '+feedback.length);if(route===20)render()}else if(a==='play'){clearInterval(clock);running=true;let phase=0;clock=setInterval(()=>{if(!running)return;recipe.eye=.5+Math.sin(phase+=.2)*.2;update()},100);status('Prévia animada')}else if(a==='pause'){running=false;clearInterval(clock);status('Pausado')}else if(a==='reset'){running=false;clearInterval(clock);recipe=LCD.recipe('alegria',4);render()}else if(a==='diagnose'){status('Validação local: receita '+(LCD.valid(recipe)?'válida':'inválida')+'; catálogo '+LCD.catalog().length+'; hardware não testado')}else if(a==='save'){let blob=new Blob([JSON.stringify({route,recipe,mode,feedback},null,2)],{type:'application/json'});let link=document.createElement('a');link.download='emotion35-sessao.json';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);status('JSON de sessão exportado')}else if(a==='node'){status('Nó demonstrativo selecionado: '+b.textContent)}});
document.addEventListener('input',e=>{let x=e.target,k=x.dataset.param;if(!k)return;x.parentElement.querySelector('output').textContent=x.value;if(k!=='demo'){recipe[k]=Number(x.value);update()}});
document.addEventListener('change',e=>{let x=e.target,k=x.dataset.select;if(k==='family'){recipe=LCD.recipe(x.value,4);render()}else if(k==='shape'){shape=x.value;update()}else if(k==='mode'){mode=x.value;update()}});
navigate(Number(location.hash.slice(1))||1);
}

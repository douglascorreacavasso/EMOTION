// Marcadores de direção criativa para personagens fictícios. Não é teste de pessoa.
export const SIGNS=Object.freeze(['Áries','Touro','Gêmeos','Câncer','Leão','Virgem','Libra','Escorpião','Sagitário','Capricórnio','Aquário','Peixes']);
export const CODES16=Object.freeze([...('EI')].flatMap(a=>[...('SN')].flatMap(b=>[...('TF')].flatMap(c=>[...('JP')].map(d=>a+b+c+d)))));
const sources=['code16','enneagram','sun','moon','ascendant','midheaven'];
const key=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
const fields=new Map(Object.entries({'ficticio':'fictional','nome':'label','tipo16':'code16','eneagrama':'enneagram','sol':'sun','lua':'moon','ascendente':'ascendant','meio ceu':'midheaven','tracos':'traits'}));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const safeChars=/^[\p{L}\p{M}\p{N} .,'’!?_-]+$/u;
const safeText=(s,max)=>typeof s==='string'&&s.length<=max&&safeChars.test(s.trim())?s.trim():undefined;
const parseWeight=n=>typeof n==='number'?n:(typeof n==='string'&&/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(n.trim())?Number(n.replace(',','.')):NaN);
export function parseEditorial(text){
 const warnings=[],raw={weights:{}}, seen=new Set();
 if(typeof text!=='string'||text.length>8192)return {declaration:{fictional:false},warnings:['entrada inválida ou longa']};
 for(const line of text.split(/\r?\n/)){
  if(!line.trim())continue;
  const pos=line.indexOf(':'); const a=pos>=0?key(line.slice(0,pos)):'';const v=pos>=0?line.slice(pos+1).trim():'';
  const isWeight=a.startsWith('peso '), field=fields.get(isWeight?a.slice(5):a);
  if(!field||(isWeight&&!sources.includes(field))){warnings.push('linha ignorada: use campo explícito');continue;}
  if(seen.has(a)){warnings.push('campo duplicado: '+a);if(field==='fictional')raw.fictional=false;continue;}
  seen.add(a);
  if(isWeight)raw.weights[field]=parseWeight(v);
  else if(field==='fictional')raw[field]=key(v)==='sim';
  else if(field==='traits')raw[field]=v.split(';');
  else raw[field]=v;
 }
 const normalized=proposeEditorial(raw);
 return {declaration:normalized.declaration,warnings:[...warnings,...normalized.warnings]};
}
const palette=['#dc715f','#c1a169','#78bda8','#719fc5','#e7af59','#8eb39b','#cf91ae','#8879b5','#dc9463','#8b9b9a','#6dabc6','#9699d2'];
const glyph=['recorte','base','alternância','eco','acento','ordem','simetria','contraste','abertura','marcação','variação','mistura'];
const role={sun:'acento principal',moon:'transição interna da cena',ascendant:'entrada do avatar',midheaven:'fecho de cena'};
function rgb(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));}
export function proposeEditorial(raw) {
 const warnings=[],trace=[];
 if(!raw||raw.fictional!==true)return {patch:{traits:[]},declaration:{fictional:false},trace,warnings:['restrito a personagens explicitamente fictícios']};
 const declaration={fictional:true,weights:{},traits:[]};
 const seenTraits=new Set();let invalidTraits=0,duplicateTraits=0;
 const addTrait=(s)=>{const v=safeText(s,56);if(!v){invalidTraits++;return;}const normalized=key(v);if(seenTraits.has(normalized)){duplicateTraits++;return;}seenTraits.add(normalized);declaration.traits.push(v);};
 if(Array.isArray(raw.traits))for(const s of raw.traits)addTrait(s);
 if(invalidTraits)warnings.push('traços inválidos: '+invalidTraits);
 if(duplicateTraits)warnings.push('traços duplicados: '+duplicateTraits);
 if(raw.label!==undefined){const v=safeText(raw.label,64);if(v)declaration.label=v;else warnings.push('nome inválido');}
 if(raw.code16!==undefined){const v=String(raw.code16).trim().toUpperCase();if(CODES16.includes(v))declaration.code16=v;else warnings.push('código autoral inválido');}
 if(raw.enneagram!==undefined){const v=typeof raw.enneagram==='number'?raw.enneagram:(/^[1-9]$/.test(raw.enneagram)?Number(raw.enneagram):0);if(Number.isInteger(v)&&v>=1&&v<=9)declaration.enneagram=v;else warnings.push('categoria criativa inválida');}
 for(const k of ['sun','moon','ascendant','midheaven'])if(raw[k]!==undefined){const v=SIGNS.find(x=>key(x)===key(raw[k]));if(v)declaration[k]=v;else warnings.push('marcador ausente ou inválido: '+k);}
 let total=0, delta=0, cols=[0,0,0];const traits=[...declaration.traits],traitKeys=new Set(seenTraits);
 for(const k of sources)if(declaration[k]!==undefined){
  const w=parseWeight(raw.weights?.[k]??1);
  if(!Number.isFinite(w)||w<0||w>1)warnings.push('peso inválido: '+k);
  declaration.weights[k]=Number.isFinite(w)?clamp(w,0,1):0;
  const impact=declaration.weights[k];if(!impact)continue;
  const val=declaration[k], i=k==='code16'?CODES16.indexOf(val)%12:k==='enneagram'?val-1:SIGNS.indexOf(val);
  const term=((i%5)-2)*.075;
  const mark=glyph[i], scope=role[k]??'composição de cena';
  trace.push({field:k,declared:val,weight:impact,rule:'paleta-e-cadência-editoriais-v1',scope,mark,color:palette[i],tempoDelta:term});
  total+=impact;delta+=impact*term;rgb(palette[i]).forEach((v,j)=>cols[j]+=impact*v);
  if(!traitKeys.has(key(mark))){traitKeys.add(key(mark));traits.push(mark);}
 }
 // Preserve the existing bounded patch/application contract. The authorial exploration is not truncated.
 const patch={traits:traits.slice(0,8)};
 if(traits.length>patch.traits.length)warnings.push('prévia limitada a 8; '+(traits.length-patch.traits.length)+' alternativas disponíveis na exploração paginada');
 if(declaration.label)patch.label=declaration.label;
 if(total){
   // Um peso baixo reduz o efeito; várias categorias não somam sem limite.
   const scale=Math.max(1,total),neutral=rgb('#94a4bd');
   patch.color='#'+cols.map((v,i)=>Math.round((v+(scale-total)*neutral[i])/scale).toString(16).padStart(2,'0')).join('');
   patch.tempo=Math.round(clamp(1+delta/scale,.85,1.15)*1000)/1000;
 }
 return {patch,declaration,trace,warnings,exploration:{traits,total:traits.length,previewCount:patch.traits.length,remaining:traits.length-patch.traits.length}};
}


// A page is an analytical preview, not an authorization to apply or promote it.
export function exploreEditorialTraits(raw,{offset=0,pageSize=8}={}){
 if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(pageSize)||pageSize<1||pageSize>1000)throw Error('Paginação inválida: offset inteiro não negativo, pageSize de 1 a 1000.');
 const result=proposeEditorial(raw),all=result.exploration?.traits??[];
 const start=Math.min(offset,all.length),end=Math.min(start+pageSize,all.length);
 return {status:result.declaration.fictional?'analytical-preview':'blocked-nonfictional',items:all.slice(start,end),total:all.length,offset:start,pageSize,nextOffset:end<all.length?end:null,warnings:result.warnings};
}

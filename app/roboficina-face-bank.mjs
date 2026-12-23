
/* Imports rendered ROBOFICINA face recipes as local-only PNG data with original IDs.
   Does not evaluate JS, follow URLs, infer expressions, or overwrite native LCD recipes. */
const ID=/^[\p{L}\p{N}_-]{1,64}$/u,HEX=/^[a-f0-9]{64}$/;
const KEYS=new Set(['abertura','escala','incl','olharX','olharY','boca','bocaAberta','pupila','arco','tremor','cor','efeito','assim','coracao','espiral','bochecha','falar']);
function pngBytes(data,w,h){
 if(typeof data!=='string'||!data.startsWith('data:image/png;base64,')||data.length>400000)throw Error('Imagem PNG local obrigatória');
 const bytes=Uint8Array.from(atob(data.slice(22)),x=>x.charCodeAt(0));
 if(bytes.length<33||[137,80,78,71,13,10,26,10].some((v,i)=>bytes[i]!==v))throw Error('Assinatura PNG inválida');
 const dv=new DataView(bytes.buffer);if(dv.getUint32(8)!==13||String.fromCharCode(...bytes.slice(12,16))!=='IHDR'||dv.getUint32(16)!==w||dv.getUint32(20)!==h)throw Error('Dimensões PNG divergentes');
 return bytes;
}
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
export async function importRoboFaces(input,{confirmed=false}={}){
 if(confirmed!==true)throw Error('Confirme catálogo próprio autorizado e uso local');
 if(!input||input.schema!=='emotion.roboficina-face-bank.v1'||input.scope!=='local-authorized-catalog-only'||!Array.isArray(input.rows)||!input.rows.length||input.rows.length>300||!input.source||!Object.values(input.source).every(v=>HEX.test(v)))throw Error('Catálogo inválido');
 const ids=new Set(),hashes=new Set(),rows=[];
 for(const r of input.rows){
  if(!['bmo','emo'].includes(r.group)||!ID.test(r.id)||r.sourceId!==r.group+':'+r.id||ids.has(r.sourceId)||typeof r.label!=='string'||r.label.length>140||!HEX.test(r.pngSha256)||!Number.isInteger(r.width)||!Number.isInteger(r.height)||r.width<16||r.height<16||r.width>512||r.height>512)throw Error('ID, rótulo, imagem ou tamanho inválidos');
  ids.add(r.sourceId);const b=pngBytes(r.data,r.width,r.height);if(await sha(b)!==r.pngSha256)throw Error('Integridade PNG não confere');if(typeof createImageBitmap==='function'){let bmp;try{bmp=await createImageBitmap(new Blob([b],{type:'image/png'}));if(bmp.width!==r.width||bmp.height!==r.height)throw Error('Dimensoes decodificadas divergentes')}finally{bmp?.close()}}hashes.add(r.pngSha256);
  const params={};if(r.params&&typeof r.params==='object'&&!Array.isArray(r.params))for(const [k,v] of Object.entries(r.params)){if(KEYS.has(k)&&(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=5||typeof v==='string'&&/^[#a-zA-Z0-9_]{1,40}$/.test(v)))params[k]=v}
  rows.push({id:'roboficina:'+r.sourceId,sourceId:r.sourceId,group:r.group,label:r.label,width:r.width,height:r.height,pngSha256:r.pngSha256,data:r.data,params})
 }
 return {schema:'emotion.imported-face-bank.v1',source:input.source,rows,uniquePNG:hashes.size,applied:false,automaticTraining:false,scope:'local-static-previews-only'};
}


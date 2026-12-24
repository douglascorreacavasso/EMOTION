'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os');
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.wasm':'application/wasm','.task':'application/octet-stream'};
const pages=new Set(['index.html','emotion35.html','fictional-display-review.html','fictional-anchor.html','persona-r21.html','roboficina-face-bank.html','persona.html','laboratorio.html','lcd.html','vision.html','advanced.html','vector.html','evolution.html','integration.html','display.html','network.html','diagnostico.html','sw.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png']);
function allowed(relative){return pages.has(relative)||/^app\/[A-Za-z0-9_-]+\.(js|css|mjs)$/.test(relative)||/^docs\/screenshots\/[A-Za-z0-9_-]+\.png$/.test(relative)||/^vendor\/mediapipe\/(vision_bundle\.mjs|face_landmarker\.task|wasm\/vision_wasm_(nosimd_)?internal\.(js|wasm))$/.test(relative);}
function createRelay(validate,{clock=Date.now,token=crypto.randomBytes(16).toString('hex')}={}){
 let rev=0,message=null,expiry=0;const seq=new Map();
 return {token,authorize(value){const expected=Buffer.from('Bearer '+token),provided=Buffer.from(value||'');return expected.length===provided.length&&crypto.timingSafeEqual(expected,provided)},write(m){if(!validate(m))return false;const now=clock();for(const [k,v]of seq)if(now-v.time>=3600000)seq.delete(k);const prev=seq.get(m.session);if(prev&&m.sequence<=prev.sequence||!prev&&seq.size>=128)return false;seq.set(m.session,{sequence:m.sequence,time:now});message=m;rev++;expiry=now+30000;return true},read(){return {revision:rev,message:clock()<expiry?message:null}}};
}
function addresses(){return Object.values(os.networkInterfaces()).flat().filter(x=>x&&x.family==='IPv4'&&!x.internal).map(x=>x.address)}
function createServer(root,relay,{lan=false}={}){
 root=path.resolve(root);const hostnames=new Set(['127.0.0.1','localhost',...(lan?addresses():[])]);
 const server=http.createServer(async(req,res)=>{
  const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store','X-Frame-Options':'DENY'};
  function send(status,body,type='application/json; charset=utf-8'){if(res.destroyed)return;const bytes=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body));res.writeHead(status,{...headers,'Content-Type':type,'Content-Length':bytes.length});res.end(req.method==='HEAD'?undefined:bytes)}
  try{
   const host=(req.headers.host||'').replace(/:\d+$/,'');if(!hostnames.has(host))return send(403,{error:'Host não autorizado'});
   const raw=req.url||'/';let rel;try{rel=decodeURIComponent(raw.split('?')[0]);}catch{return send(400,{error:'Endereço inválido'})}if(rel.includes('\\')||rel.includes('\0')||rel.split('/').some(v=>v==='..'||v==='.'))return send(404,{error:'Não encontrado'});
   if(rel==='/api/frame'){
    if(!relay.authorize(req.headers.authorization))return send(401,{error:'Código inválido'});
    if(req.method==='GET')return send(200,relay.read());
    if(req.method!=='POST')return send(405,{error:'Método inválido'});
    const length=Number(req.headers['content-length']);if(!Number.isSafeInteger(length)||length<=0||length>65536||req.headers['transfer-encoding'])return send(413,{error:'Tamanho inválido'});
    const parts=[];let n=0;for await(const chunk of req){n+=chunk.length;if(n>65536)return send(413,{error:'Tamanho inválido'});parts.push(chunk)}if(n!==length)return send(400,{error:'Mensagem incompleta'});
    let m;try{m=JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{return send(400,{error:'JSON inválido'})}return relay.write(m)?send(200,{ok:true}):send(422,{error:'Mensagem inválida ou repetida'});
   }
   if(!['GET','HEAD'].includes(req.method))return send(405,{error:'Método inválido'});
   rel=rel==='/'?'index.html':rel.replace(/^\//,'');if(!allowed(rel))return send(404,{error:'Não encontrado'});
   const full=path.resolve(root,rel);if(!full.startsWith(root+path.sep))return send(404,{error:'Não encontrado'});
   const data=await fs.readFile(full);return send(200,data,MIME[path.extname(full)]||'application/octet-stream');
  }catch(e){return send(e.code==='ENOENT'?404:500,{error:e.code==='ENOENT'?'Não encontrado':'Falha local'})}
 });server.requestTimeout=10000;server.headersTimeout=5000;server.keepAliveTimeout=1000;return server;
}
function listen(server,port,host){return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,()=>{server.removeListener('error',reject);resolve(server)})})}
module.exports={allowed,createRelay,createServer,listen,addresses};


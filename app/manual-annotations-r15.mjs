export const ROLES=['body','visor','leftEye','rightEye','mouth'], STATUS=['visible','occluded','ambiguous','abstain'];
export const clamp=n=>Math.min(1,Math.max(0,n));
const copy=x=>JSON.parse(JSON.stringify(x)), finite=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1;
export function normalizedPoint(x,y,rect){if(!rect.width||!rect.height)throw Error('viewport vazio');return [clamp((x-rect.left)/rect.width),clamp((y-rect.top)/rect.height)]}
export function validateEntry(a){if(!a||!ROLES.includes(a.role)||!STATUS.includes(a.status)||!['rect','polygon','none'].includes(a.shape)||!Array.isArray(a.points))throw Error('anotação inválida');
 if(a.shape==='none'){if(a.points.length||a.status==='visible')throw Error('região visível exige geometria');}
 else{if(a.status==='abstain'||a.points.length<(a.shape==='rect'?2:3)||a.points.length>(a.shape==='rect'?2:32)||a.points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(finite)))throw Error('geometria inválida');
  const xs=a.points.map(p=>p[0]),ys=a.points.map(p=>p[1]);if(Math.max(...xs)-Math.min(...xs)<.0001||Math.max(...ys)-Math.min(...ys)<.0001)throw Error('região vazia');
  if(a.shape==='polygon'){let area=0;for(let i=0;i<a.points.length;i++){const p=a.points[i],q=a.points[(i+1)%a.points.length];area+=p[0]*q[1]-q[0]*p[1]}if(Math.abs(area)<.000001)throw Error('polígono degenerado')}
 }if(a.method!==undefined&&a.method!=='operator-confirmed-anchored-pattern-r17')throw Error('método da anotação inválido');return {role:a.role,status:a.status,shape:a.shape,points:copy(a.points),...(a.method?{method:a.method}:{})};
}
function validateSource(s){if(!s||typeof s.name!=='string'||s.name.length>255||!Number.isSafeInteger(s.bytes)||s.bytes<=0||!Number.isSafeInteger(s.width)||s.width<=0||!Number.isSafeInteger(s.height)||s.height<=0||!Number.isFinite(s.duration)||s.duration<=0||!/^[a-f0-9]{64}$/.test(s.sha256))throw Error('origem local sem hash');return {name:s.name,bytes:s.bytes,width:s.width,height:s.height,duration:s.duration,sha256:s.sha256}}
export class AnnotationSession{
 constructor(source){this.source=validateSource(source);this.frames={};this.past=[];this.future=[]}
 timestamp(t){const ms=Math.round(t*1000);if(!Number.isSafeInteger(ms)||ms<0||ms>Math.round(this.source.duration*1000))throw Error('tempo inválido');return ms}
 current(t){return copy(this.frames[this.timestamp(t)]||[])}
 change(next){this.past.push(copy(this.frames));if(this.past.length>100)this.past.shift();this.frames=next;this.future=[]}
 set(t,annotation){let ms=this.timestamp(t),v=validateEntry(annotation),next=copy(this.frames);let row=next[ms]||[];next[ms]=[...row.filter(x=>x.role!==v.role),v].sort((a,b)=>ROLES.indexOf(a.role)-ROLES.indexOf(b.role));this.change(next)}
 remove(t,role){let ms=this.timestamp(t),next=copy(this.frames);if(!next[ms]?.some(a=>a.role===role))return false;next[ms]=next[ms].filter(a=>a.role!==role);if(!next[ms].length)delete next[ms];this.change(next);return true}
 undo(){if(!this.past.length)return false;this.future.push(copy(this.frames));this.frames=this.past.pop();return true}
 redo(){if(!this.future.length)return false;this.past.push(copy(this.frames));this.frames=this.future.pop();return true}
 export(){return {schema:'emotion.manual-annotations.v1',scope:'fictional-authorized-local',source:copy(this.source),coordinateSystem:'normalized-video-xy',timeUnit:'ms',provenance:'operator-manual-keyframes',automaticDetection:false,automaticTraining:false,personaInferred:false,frames:Object.entries(this.frames).sort((a,b)=>Number(a[0])-Number(b[0])).map(([ms,annotations])=>({timeMs:Number(ms),annotations:copy(annotations)}))}}
 static load(data,source){const a=new AnnotationSession(source);if(data?.schema!=='emotion.manual-annotations.v1'||data.coordinateSystem!=='normalized-video-xy'||data.timeUnit!=='ms'||data.scope!=='fictional-authorized-local'||data.automaticDetection!==false||data.automaticTraining!==false||data.personaInferred!==false||data.provenance!=='operator-manual-keyframes'||JSON.stringify(validateSource(data.source))!==JSON.stringify(a.source)||!Array.isArray(data.frames)||data.frames.length>10000)throw Error('origem/manifesto incompatível');for(const frame of data.frames){const t=frame.timeMs;if(!Number.isSafeInteger(t)||a.timestamp(t/1000)!==t||a.frames[t]||!Array.isArray(frame.annotations)||frame.annotations.length>ROLES.length)throw Error('keyframe inválido');const rows=frame.annotations.map(validateEntry);if(new Set(rows.map(x=>x.role)).size!==rows.length)throw Error('rótulo duplicado');a.frames[t]=rows}return a}
}


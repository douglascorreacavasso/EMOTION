/* Independent line-pair / local-interior guard. Synthetic geometry only. */
import{suggestLCD,confirmDraft as confirmedR18,iou}from'./prelocalize-r18.mjs';
const SUBJECT='synthetic-fictional-lcd';
export const GUARD=Object.freeze({edgeFloor:13,gapMax:2,rowSupport:.72,minWidth:16,minHeight:11,verticalSupport:.55,maxSegments:380,maxPairs:60000,maxBoxes:96,markContrast:16});
const diff=(a,i,j)=>Math.max(Math.abs(a[i]-a[j]),Math.abs(a[i+1]-a[j+1]),Math.abs(a[i+2]-a[j+2]));
function lineSegments(f){
 const {width:w,height:h,data:a}=f,rows=[];
 for(let y=2;y<h-2;y++){
  let start=-1,last=-1,n=0;
  function close(){
   if(start<0)return;
   const width=last-start+1;
   if(width>=GUARD.minWidth&&width<=w*.74&&n/width>=GUARD.rowSupport)rows.push({y,x:start,w:width});
   start=-1;last=-1;n=0;
  }
  for(let x=2;x<w-2;x++){
   const i=(y*w+x)*4;
   if(diff(a,i,i-w*4)>=GUARD.edgeFloor){if(start<0){start=x;last=x;n=1}else if(x-last<=GUARD.gapMax+1){last=x;n++}else{close();start=x;last=x;n=1}}
   else if(start>=0&&x-last>GUARD.gapMax)close();
  }
  close();if(rows.length>GUARD.maxSegments)return null;
 }
 return rows;
}
function sides(f,b){
 const [x,y,w,h]=b,a=f.data,W=f.width;let l=0,r=0;
 for(let yy=y+1;yy<y+h;yy++){
   let u=0,v=0;
   for(let k=-1;k<=1;k++){let i=(yy*W+x+k)*4,j=(yy*W+x+w+k)*4;u=Math.max(u,diff(a,i,i-4));v=Math.max(v,diff(a,j,j-4))}
   if(u>=GUARD.edgeFloor)l++;if(v>=GUARD.edgeFloor)r++;
 }
 return Math.min(l,r)/(h-1)
}
function rects(f,chosen){
 const lines=lineSegments(f);if(!lines)return null;
 let pairCount=0,boxes=[];
 for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){
  if(++pairCount>GUARD.maxPairs)return null;
  const a=lines[i],b=lines[j],h=b.y-a.y;
  if(h<GUARD.minHeight||h>f.height*.58||a.w/h<1.02||a.w/h>3.0)continue;
  if(Math.abs(a.x-b.x)>Math.max(3,a.w*.08)||Math.abs(a.w-b.w)>Math.max(4,a.w*.10))continue;
  let q=[Math.round((a.x+b.x)/2),a.y,Math.round((a.w+b.w)/2),h];
  if(q[0]<3||q[1]<3||q[0]+q[2]>=f.width-3||q[1]+q[3]>=f.height-3||iou(q,chosen)>.48)continue;
  // A second nearby rectangle must not simply be a tiny edge fragment of chosen.
  const center=[q[0]+q[2]/2,q[1]+q[3]/2];
  if(center[0]>=chosen[0]&&center[0]<=chosen[0]+chosen[2]&&center[1]>=chosen[1]&&center[1]<=chosen[1]+chosen[3])continue;
  if(sides(f,q)<GUARD.verticalSupport||boxes.some(v=>iou(v,q)>.70))continue;
  boxes.push(q);if(boxes.length>GUARD.maxBoxes)return null;
 }
 return boxes;
}
function marks(f,b){
 const [x,y,w,h]=b,W=f.width,a=f.data,mw=w-4,mh=h-4;
 if(mw<10||mh<7)return false;
 const samples=[[],[],[]];
 for(let yy=y+2;yy<y+h-2;yy+=2)for(const xx of [x+2,x+w-3])for(let k=0;k<3;k++)samples[k].push(a[(yy*W+xx)*4+k]);
 for(let xx=x+2;xx<x+w-2;xx+=2)for(const yy of [y+2,y+h-3])for(let k=0;k<3;k++)samples[k].push(a[(yy*W+xx)*4+k]);
 const med=samples.map(v=>v.sort((a,b)=>a-b)[v.length>>1]),n=mw*mh,m=new Uint8Array(n),q=new Int32Array(n),parts=[];
 for(let yy=0;yy<mh;yy++)for(let xx=0;xx<mw;xx++){
  const i=((y+2+yy)*W+x+2+xx)*4;
  if(Math.max(...med.map((v,k)=>Math.abs(a[i+k]-v)))>=GUARD.markContrast)m[yy*mw+xx]=1;
 }
 for(let i=0;i<n;i++){
  if(m[i]!==1)continue;
  let t=0,e=1,x0=mw,y0=mh,x1=0,y1=0;q[0]=i;m[i]=2;
  while(t<e){const k=q[t++],xx=k%mw,yy=k/mw|0;x0=Math.min(x0,xx);y0=Math.min(y0,yy);x1=Math.max(x1,xx);y1=Math.max(y1,yy);
   for(const j of [xx? k-1:-1,xx<mw-1?k+1:-1,yy?k-mw:-1,yy<mh-1?k+mw:-1])if(j>=0&&m[j]===1){m[j]=2;q[e++]=j}
  }
  const ww=x1-x0+1,hh=y1-y0+1,cx=(x0+x1+4)/2/w,cy=(y0+y1+4)/2/h;
  if(x0===0||y0===0||x1===mw-1||y1===mh-1||e<4||ww/w<.035||ww/w>.28||hh/h<.045||hh/h>.37||cy<.12||cy>.64)continue;
  parts.push({cx,cy,ww,hh});
  if(parts.length>24)return true; // local uncertainty = conservative veto
 }
 for(const p of parts)for(const q of parts)if(p.cx>=.10&&p.cx<=.47&&q.cx>=.53&&q.cx<=.91&&q.cx-p.cx>=.20&&Math.abs(p.cy-q.cy)<=.17&&Math.max(p.ww,q.ww)/Math.min(p.ww,q.ww)<=3&&Math.max(p.hh,q.hh)/Math.min(p.hh,q.hh)<=3)return true;
 return false;
}
export function ambiguityGuard(frame,chosen){
 const candidates=rects(frame,chosen);
 if(candidates===null)return {veto:true,reason:'limite de busca independente',rectangles:null};
 for(const b of candidates)if(marks(frame,b))return{veto:true,reason:'segunda região LCD plausível por linhas e marcas locais',rectangles:candidates.length};
 return{veto:false,rectangles:candidates.length}
}
export function suggestLCD19(frame,{subject}={}){
 const r=suggestLCD(frame,{subject});
 if(r.decision!=='candidate')return {...r,schema:'emotion.lcd.prelocalization/2',guard:'not-needed'};
 const g=ambiguityGuard(frame,r.visor);
 if(g.veto)return{schema:'emotion.lcd.prelocalization/2',subject:SUBJECT,decision:'abstain',reason:g.reason,guard:'veto',rectangles:g.rectangles,requiresConfirmation:true};
 return{...r,schema:'emotion.lcd.prelocalization/2',guard:'no-secondary-evidence',rectangles:g.rectangles};
}
export function confirmDraft19(frame,proposal,{confirmed=false,subject}={}){
 if(confirmed!==true||proposal?.decision!=='candidate')throw Error('Confirmação explícita necessária');
 const fresh=suggestLCD19(frame,{subject});
 if(fresh.decision!=='candidate'||JSON.stringify(fresh.body)!==JSON.stringify(proposal.body)||JSON.stringify(fresh.visor)!==JSON.stringify(proposal.visor))throw Error('Proposta desatualizada ou ambígua');
 return confirmedR18(frame,fresh,{confirmed:true,subject});
}

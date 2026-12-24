/* Experimental axis-aligned contour geometry only. No identity/emotion inference. */
export const POLICY=Object.freeze({edgeThresholds:Object.freeze([18,32,52]),sideMin:.67,maxBoxes:96,minBodyWidth:30,minBodyHeight:28,minVisorWidth:18,minVisorHeight:13,ambiguityMargin:.10,maxPixels:262144});
const SUB='synthetic-fictional-lcd';
const area=b=>b[2]*b[3];
const contains=(a,b,m=0)=>b[0]>=a[0]+m&&b[1]>=a[1]+m&&b[0]+b[2]<=a[0]+a[2]-m&&b[1]+b[3]<=a[1]+a[3]-m;
export function iou(a,b){const s=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));return s/(area(a)+area(b)-s)}
function valid(frame,subject){if(subject!==SUB||!frame||!Number.isInteger(frame.width)||!Number.isInteger(frame.height)||frame.width<48||frame.height<48||frame.width>640||frame.height>640||frame.width*frame.height>POLICY.maxPixels||!(frame.data instanceof Uint8Array||frame.data instanceof Uint8ClampedArray)||frame.data.length!==frame.width*frame.height*4)throw Error('Somente quadro RGBA sintético local autorizado e limitado');}
const abstain=(reason,n=0)=>({schema:'emotion.lcd.prelocalization/1',decision:'abstain',reason,alternatives:n,requiresConfirmation:true,subject:SUB});
function gradients(f){
 const W=f.width,H=f.height,n=W*H,a=f.data,dx=new Uint8Array(n),dy=new Uint8Array(n);let transparent=0;
 const delta=(i,j)=>Math.max(Math.abs(a[i]-a[j]),Math.abs(a[i+1]-a[j+1]),Math.abs(a[i+2]-a[j+2]));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const k=y*W+x,i=k*4;if(a[i+3]<250)transparent++;
   if(x&&a[i+3]>=250&&a[i-1]>=250)dx[k]=delta(i,i-4);
   if(y&&a[i+3]>=250&&a[i-W*4+3]>=250)dy[k]=delta(i,i-W*4);
 }
 return {W,H,n,dx,dy,transparent}
}
function boundaries(g,b,t){
 const {W,H,dx,dy}=g,[x,y,w,h]=b;
 let l=0,r=0,u=0,d=0;
 for(let j=y+1;j<y+h;j++){
   if(Math.max(dx[j*W+x],dx[j*W+x-1],dx[j*W+x+1])>=t)l++;
   if(Math.max(dx[j*W+x+w],dx[j*W+x+w-1],dx[j*W+x+w+1])>=t)r++;
 }
 for(let i=x+1;i<x+w;i++){
   if(Math.max(dy[y*W+i],dy[(y-1)*W+i],dy[(y+1)*W+i])>=t)u++;
   if(Math.max(dy[(y+h)*W+i],dy[(y+h-1)*W+i],dy[(y+h+1)*W+i])>=t)d++;
 }
 return [l/(h-1),r/(h-1),u/(w-1),d/(w-1)]
}
function components(g,t){
 const {W,H,n,dx,dy}=g,m=new Uint8Array(n),q=new Int32Array(n),out=[];
 for(let i=0;i<n;i++)if(dx[i]>=t||dy[i]>=t)m[i]=1;
 for(let i=0;i<n;i++){
  if(m[i]!==1)continue;
  let a=0,e=1,x0=W,y0=H,x1=0,y1=0;q[0]=i;m[i]=2;
  while(a<e){const j=q[a++],x=j%W,y=j/W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   for(let yy=Math.max(0,y-1);yy<=Math.min(H-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(W-1,x+1);xx++){const k=yy*W+xx;if(m[k]===1){m[k]=2;q[e++]=k}}
  }
  const b=[x0,y0,x1-x0,y1-y0];if(b[2]<3||b[3]<2||x0<2||y0<2||x1>W-3||y1>H-3||e<7)continue;
  const sides=boundaries(g,b,t),support=sides.reduce((x,y)=>x+y,0)/4;
  if(Math.min(...sides)<POLICY.sideMin)continue;
  out.push({box:b,support,threshold:t});if(out.length>POLICY.maxBoxes)return null;
 }
 return out;
}
function markEvidence(visor,boxes){
 const [x,y,w,h]=visor;
 const parts=boxes.filter(p=>contains(visor,p.box,2)&&p.box[2]/w>=.035&&p.box[2]/w<=.28&&p.box[3]/h>=.055&&p.box[3]/h<=.32)
  .map(p=>{const b=p.box;return {x:(b[0]+b[2]/2-x)/w,y:(b[1]+b[3]/2-y)/h,w:b[2]/w,h:b[3]/h,support:p.support}});
 if(parts.length>18)return null;
 let best=0;
 for(const a of parts)for(const b of parts){
  if(a.x<.12||a.x>.46||b.x<.54||b.x>.88||a.y<.12||a.y>.61||b.y<.12||b.y>.61||b.x-a.x<.22||Math.abs(a.y-b.y)>.13||Math.max(a.w,b.w)/Math.min(a.w,b.w)>2.3||Math.max(a.h,b.h)/Math.min(a.h,b.h)>2.3)continue;
  for(const m of parts){
   if(m===a||m===b||m.x<.30||m.x>.70||m.y<Math.max(a.y,b.y)+.15||m.y>.94||m.w/m.h<.75)continue;
   best=Math.max(best,.85*(a.support+b.support+m.support)/3+.15*(1-Math.abs(a.y-b.y)/.13))
  }
 }
 return best>0?best:null;
}
export function suggestLCD(frame,{subject}={}){
 valid(frame,subject);const g=gradients(frame);
 if(g.transparent>g.n*.01)return abstain('transparência / quadro incompleto');
 const groups=[];
 for(const t of POLICY.edgeThresholds){const c=components(g,t);if(!c)return abstain('contornos demais / ambíguo');for(const p of c){const j=groups.findIndex(q=>iou(q.box,p.box)>.85);if(j<0)groups.push(p);else if(p.support>groups[j].support)groups[j]=p;if(groups.length>POLICY.maxBoxes)return abstain('contornos demais / ambíguo')}}
 const candidates=[];
 for(const B of groups){
   const a=B.box;if(a[2]<POLICY.minBodyWidth||a[3]<POLICY.minBodyHeight||a[2]/a[3]<.70||a[2]/a[3]>2.15)continue;
   for(const V of groups){
    const b=V.box;if(!contains(a,b,3)||b[2]<POLICY.minVisorWidth||b[3]<POLICY.minVisorHeight)continue;
    const rw=b[2]/a[2],rh=b[3]/a[3],top=(b[1]-a[1])/a[3],cx=(b[0]+b[2]*.5-a[0])/a[2];
    if(rw<.44||rw>.88||rh<.25||rh>.66||top<.055||top>.43||cx<.36||cx>.64||b[2]/b[3]<1.05||b[2]/b[3]>2.8)continue;
    const m=markEvidence(b,groups);if(m===null)continue;
    const score=.36*B.support+.36*V.support+.28*m;
    candidates.push({body:a,visor:b,score});
   }
 }
 candidates.sort((a,b)=>b.score-a.score);
 if(!candidates.length)return abstain('sem hierarquia corpo/visor e três marcas compatíveis');
 const best=candidates[0],other=candidates.find(c=>iou(c.body,best.body)<.75||iou(c.visor,best.visor)<.75);
 if(other&&best.score-other.score<POLICY.ambiguityMargin)return abstain('hipóteses concorrentes',candidates.length);
 return {schema:'emotion.lcd.prelocalization/1',decision:'candidate',subject:SUB,body:[...best.body],visor:[...best.visor],score:best.score,alternatives:candidates.length,requiresConfirmation:true,scope:'Geometria retangular em quadro sintético; não identificação nem emoção.'}
}
export function confirmDraft(frame,proposal,{confirmed=false,subject}={}){
 if(confirmed!==true||proposal?.decision!=='candidate')throw Error('Confirmação explícita da proposta necessária');
 const again=suggestLCD(frame,{subject});
 if(again.decision!=='candidate'||JSON.stringify(again.body)!==JSON.stringify(proposal.body)||JSON.stringify(again.visor)!==JSON.stringify(proposal.visor))throw Error('Proposta desatualizada ou alterada');
 return ['body','visor'].map(role=>{const [x,y,w,h]=again[role];return{role,status:'visible',shape:'rect',points:[[x/frame.width,y/frame.height],[(x+w)/frame.width,(y+h)/frame.height]]}})
}

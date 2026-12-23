
/* Local opt-in tracker for annotated fictional displays. No semantic emotion/identity.
   Evidence score is correlation, not probability. The browser algorithm is distinct from the offline OpenCV R4 experiment. */
const roles=['leftEye','rightEye','mouth'];
const fail=reason=>({decision:'abstain',reason});
const rectOK=(r,W,H)=>Array.isArray(r)&&r.length===4&&r.every(Number.isInteger)&&r[0]>=0&&r[1]>=0&&r[2]>=8&&r[3]>=8&&r[0]+r[2]<=W&&r[1]+r[3]<=H;
const contains=(a,b)=>b[0]>=a[0]&&b[1]>=a[1]&&b[0]+b[2]<=a[0]+a[2]&&b[1]+b[3]<=a[1]+a[3];
function iou(a,b){const z=Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));return z/(a[2]*a[3]+b[2]*b[3]-z);}
function grayscale(f){
 if(!f||!Number.isInteger(f.width)||!Number.isInteger(f.height)||Math.min(f.width,f.height)<16||Math.max(f.width,f.height)>512||!(f.data instanceof Uint8ClampedArray||f.data instanceof Uint8Array)||f.data.length!==f.width*f.height*4)throw Error('Quadro RGBA limitado a 512 px');
 const x=new Float32Array(f.width*f.height);for(let i=0;i<x.length;i++)x[i]=.299*f.data[4*i]+.587*f.data[4*i+1]+.114*f.data[4*i+2];return x;
}
function match(a,b,rect,W,H){
 const [x,y,w,h]=rect,radius=Math.max(12,Math.min(64,Math.round(Math.max(w,h)*.9))),N=10;
 const vals=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++)vals.push(a[(y+Math.round(j*(h-1)/(N-1)))*W+x+Math.round(i*(w-1)/(N-1))]);
 const mu=vals.reduce((q,v)=>q+v,0)/vals.length;const centered=vals.map(v=>v-mu),variance=centered.reduce((s,v)=>s+v*v,0);
 if(variance/vals.length<100)return fail('contraste da ancora insuficiente');
 let found=[];
 for(const sc of [.85,.95,1.,1.05,1.15]){
  const ww=Math.max(8,Math.round(w*sc)),hh=Math.max(8,Math.round(h*sc));
  const minX=Math.max(0,x-radius),maxX=Math.min(W-ww,x+radius),minY=Math.max(0,y-radius),maxY=Math.min(H-hh,y+radius);
  if(maxX<minX||maxY<minY)continue;
  const offsets=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++)offsets.push(Math.round(j*(hh-1)/(N-1))*W+Math.round(i*(ww-1)/(N-1)));
  function score(xx,yy){let s=0,sq=0,dot=0,base=yy*W+xx;for(let i=0;i<offsets.length;i++){const v=b[base+offsets[i]];s+=v;sq+=v*v;dot+=v*centered[i];}let varB=sq-s*s/offsets.length;return varB<.001?0:dot/Math.sqrt(variance*varB);}
  const hits=[];
  for(let yy=minY;yy<=maxY;yy+=2)for(let xx=minX;xx<=maxX;xx+=2){let s=score(xx,yy);if(s>.40)hits.push({s,box:[xx,yy,ww,hh]});}
  hits.sort((a,b)=>b.s-a.s);
  const top=[];
  for(const hit of hits){if(top.some(q=>iou(q.box,hit.box)>.4))continue;let best=hit;
   for(let yy=Math.max(minY,hit.box[1]-2);yy<=Math.min(maxY,hit.box[1]+2);yy++)for(let xx=Math.max(minX,hit.box[0]-2);xx<=Math.min(maxX,hit.box[0]+2);xx++){const s=score(xx,yy);if(s>best.s)best={s,box:[xx,yy,ww,hh]};}
   top.push(best);if(top.length===4)break;
  }found.push(...top);
 }
 found.sort((a,b)=>b.s-a.s);if(!found.length)return fail('sem correspondencia local');
 const best=found[0],second=found.find(v=>iou(v.box,best.box)<.4),margin=best.s-(second?.s??-1);
 if(best.s<.78||margin<.09)return fail('correlacao fraca ou ambigua');
 return {decision:'candidate',box:best.box,score:Math.min(1,best.s),margin};
}
function bidir(a,b,rect,W,H){const s=match(a,b,rect,W,H);if(s.decision!=='candidate')return s;const z=match(b,a,s.box,W,H);if(z.decision!=='candidate')return fail('sem verificacao reversa: '+z.reason);const back=iou(rect,z.box);if(back<.65)return fail('retorno inconsistente');return {...s,score:Math.min(s.score,z.score),margin:Math.min(s.margin,z.margin),roundTrip:back};}
function parts(im,W,visor){
 const [x,y,w,h]=visor;const full=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++)full.push(im[(y+j)*W+x+i]);full.sort((a,b)=>a-b);const bg=full[Math.floor(.75*full.length)],thr=bg-Math.max(20,bg*.2);
 const bounds={leftEye:[.08,.10,.48,.62],rightEye:[.52,.10,.92,.62],mouth:[.16,.50,.84,.90]},out={};
 for(const k of roles){const [xa,ya,xb,yb]=bounds[k];const X=Math.floor(xa*w),Y=Math.floor(ya*h),X1=Math.ceil(xb*w),Y1=Math.ceil(yb*h),bw=X1-X,bh=Y1-Y,visited=new Uint8Array(bw*bh),rows=[];
  for(let j=0;j<bh;j++)for(let i=0;i<bw;i++){
   const at=j*bw+i;if(visited[at]||im[(y+Y+j)*W+x+X+i]>=thr)continue;
   let todo=[at],n=0,l=bw,t=bh,r=-1,b=-1,edge=false;visited[at]=1;
   while(todo.length){const idx=todo.pop(),u=idx%bw,v=Math.floor(idx/bw);n++;l=Math.min(l,u);t=Math.min(t,v);r=Math.max(r,u);b=Math.max(b,v);edge ||= u===0||v===0||u===bw-1||v===bh-1;
    for(const [du,dv] of [[-1,0],[1,0],[0,-1],[0,1]]){let xx=u+du,yy=v+dv,z=yy*bw+xx;if(xx<0||yy<0||xx>=bw||yy>=bh||visited[z]||im[(y+Y+yy)*W+x+X+xx]>=thr)continue;visited[z]=1;todo.push(z);}
   }
   if(!edge&&n>=2&&n<=.07*w*h)rows.push({n,box:[x+X+l,y+Y+t,r-l+1,b-t+1]})
  }
  rows.sort((a,b)=>b.n-a.n);out[k]=!rows.length||rows[1]&&rows[1].n>=.8*rows[0].n?fail('contraste ausente ou concorrente'):{decision:'geometry',box:rows[0].box,ink:rows[0].n};
 }
 const L=out.leftEye,R=out.rightEye,M=out.mouth;const cy=q=>q.box[1]+q.box[3]/2;
 if(L.decision==='geometry'&&R.decision==='geometry'&&Math.abs(cy(L)-cy(R))>.25*h)out.leftEye=out.rightEye=fail('linha dos olhos inconsistente');
 const eyes=[out.leftEye,out.rightEye].filter(q=>q.decision==='geometry');
 if(M.decision==='geometry'&&eyes.length&&cy(M)<Math.max(...eyes.map(cy))+.04*h)out.mouth=fail('ordem vertical inconsistente');
 return out;
}
export function trackAnchors(previous,current,annotation,{confirmed=false,subject=null}={}){
 if(confirmed!==true||subject!=='fictional-screen-only')throw Error('Confirme somente personagem ficticio com visor e material autorizado.');
 const a=grayscale(previous),b=grayscale(current),W=previous.width,H=previous.height;
 if(current.width!==W||current.height!==H)throw Error('Quadros devem ter mesmas dimensoes');
 if(!annotation||!rectOK(annotation.visor,W,H)||annotation.body&&(!rectOK(annotation.body,W,H)||!contains(annotation.body,annotation.visor)))throw Error('Ancora invalida ou visor fora do corpo');
 const visor=bidir(a,b,annotation.visor,W,H);let body=annotation.body?bidir(a,b,annotation.body,W,H):fail('corpo nao anotado');
 if(visor.decision==='candidate'&&body.decision==='candidate'&&!contains(body.box,visor.box))body=fail('corpo nao contem visor rastreado');
 const landmarks=visor.decision==='candidate'?parts(b,W,visor.box):Object.fromEntries(roles.map(k=>[k,fail('visor ausente')]));
 return {schema:'emotion.browser-anchor.v1',engine:'browser correlation bidirectional',scope:'fictional-screen-only',visor,body,landmarks,applied:false,automaticTraining:false,humanReviewRequired:true};
}


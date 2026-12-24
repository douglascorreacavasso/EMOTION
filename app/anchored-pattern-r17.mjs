/* Local user-anchored pattern correlation. No global detection. */
export const TRACK_POLICY=Object.freeze({minScore:.83,ambiguityMargin:.043,minStd:12,gradientWeight:.30,scales:[.90,1,1.10],searchMax:32});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=v=>Number.isFinite(v);
function pixels(frame){if(!frame||!Number.isInteger(frame.width)||!Number.isInteger(frame.height)||frame.width<40||frame.height<40||frame.width>640||frame.height>640||frame.data?.length!==frame.width*frame.height*4)throw Error('Quadro RGBA local inválido');const a=new Float32Array(frame.width*frame.height);for(let i=0;i<a.length;i++)a[i]=.299*frame.data[4*i]+.587*frame.data[4*i+1]+.114*frame.data[4*i+2];return {w:frame.width,h:frame.height,a}}
function box(points,W,H){if(!Array.isArray(points)||points.length!==2||points.some(p=>p.length!==2||p.some(v=>!finite(v)||v<0||v>1)))throw Error('Âncoras retangulares manuais exigidas');const x=Math.min(...points.map(p=>p[0]))*W,y=Math.min(...points.map(p=>p[1]))*H,w=Math.abs(points[1][0]-points[0][0])*W,h=Math.abs(points[1][1]-points[0][1])*H;if(w<14||h<12)throw Error('Âncora pequena demais');return [x,y,w,h]}
function descriptor(g,b){const [x,y,w,h]=b;if(x<0||y<0||x+w>g.w||y+h>g.h||w<10||h<10)return null;const n=16,a=new Float32Array(n*n);let mean=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const col=clamp(Math.floor(x+(i+.5)*w/n),0,g.w-1),row=clamp(Math.floor(y+(j+.5)*h/n),0,g.h-1);const v=g.a[row*g.w+col];a[j*n+i]=v;mean+=v}mean/=a.length;let varsum=0;for(let i=0;i<a.length;i++)varsum+=(a[i]-mean)**2;let std=Math.sqrt(varsum/a.length);if(std<TRACK_POLICY.minStd)return null;for(let i=0;i<a.length;i++)a[i]=(a[i]-mean)/std;const edges=new Float32Array(2*(n-1)*(n-1));let k=0,energy=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const q=j*n+i;const dx=a[q+1]-a[q],dy=a[q+n]-a[q];edges[k++]=dx;edges[k++]=dy;energy+=dx*dx+dy*dy}if(energy<5)return null;energy=Math.sqrt(energy);for(let i=0;i<edges.length;i++)edges[i]/=energy;return {a,edges,std}}
function similarity(t,d){if(!d||d.std/t.std<.5||d.std/t.std>2)return -1;let l=0,e=0;for(let i=0;i<t.a.length;i++)l+=t.a[i]*d.a[i];for(let i=0;i<t.edges.length;i++)e+=t.edges[i]*d.edges[i];return .7*(l/t.a.length)+.3*e}
const centers=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
function locate(g,t,previous){const radius=clamp(Math.round(.40*Math.min(previous[2],previous[3])),8,TRACK_POLICY.searchMax),[cx,cy]=centers(previous),cand=[];function probe(dx,dy,scale){const w=previous[2]*scale,h=previous[3]*scale,b=[cx+dx-w/2,cy+dy-h/2,w,h],s=similarity(t,descriptor(g,b));if(s>-.99)cand.push({b,s,dx,dy,scale})}
 for(let dy=-radius;dy<=radius;dy+=3)for(let dx=-radius;dx<=radius;dx+=3)for(const sc of TRACK_POLICY.scales)probe(dx,dy,sc);probe(0,0,1);
 cand.sort((a,b)=>b.s-a.s);const coarse=cand.slice(0,5);for(const c of coarse)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)probe(c.dx+dx,c.dy+dy,c.scale);
 cand.sort((a,b)=>b.s-a.s);const top=cand[0];if(!top||top.s<TRACK_POLICY.minScore)return {decision:'abstain',reason:'padrão fraco ou oclusão',score:top?.s??0};
 const c=centers(top.b);const rival=cand.find(x=>{const p=centers(x.b);return Math.hypot(c[0]-p[0],c[1]-p[1])>=Math.max(6,.24*Math.min(top.b[2],top.b[3]))});const margin=top.s-(rival?.s??-1);
 if(margin<TRACK_POLICY.ambiguityMargin)return {decision:'abstain',reason:'padrões concorrentes semelhantes',score:top.s,margin};
 return {decision:'candidate',box:top.b,score:top.s,margin}
}
const normal=(b,w,h)=>[[b[0]/w,b[1]/h],[(b[0]+b[2])/w,(b[1]+b[3])/h]];
export function makePatternAnchor(frame,manual){const g=pixels(frame),boxes={},templates={};for(const k of ['body','visor']){const r=manual?.find(a=>a.role===k&&a.status==='visible'&&a.shape==='rect');if(!r)throw Error('Marque corpo e visor visíveis com caixas manuais');const b=box(r.points,g.w,g.h),d=descriptor(g,b);if(!d)throw Error('Padrão insuficiente para '+k);boxes[k]=b;templates[k]=d}return {w:g.w,h:g.h,boxes,templates}}
export function suggestPattern(anchor,frame,previous=anchor.boxes){const g=pixels(frame);if(g.w!==anchor.w||g.h!==anchor.h)return {decision:'abstain',reason:'resolução alterada'};const result={};for(const k of ['body','visor']){result[k]=locate(g,anchor.templates[k],previous[k]);if(result[k].decision!=='candidate')return {decision:'abstain',reason:k+': '+result[k].reason,metrics:result}}
 const b=result.body.box,t=result.visor.box,bc=centers(b),tc=centers(t),a=anchor.boxes.body,z=anchor.boxes.visor,ac=centers(a),zc=centers(z);const rel=[(tc[0]-bc[0])/b[2],(tc[1]-bc[1])/b[3]],ref=[(zc[0]-ac[0])/a[2],(zc[1]-ac[1])/a[3]];
 const containment=t[0]>=b[0]-.05*b[2]&&t[1]>=b[1]-.05*b[3]&&t[0]+t[2]<=b[0]+1.05*b[2]&&t[1]+t[3]<=b[1]+1.05*b[3],ratio=(t[2]/b[2])/(z[2]/a[2]);
 if(!containment||Math.hypot(rel[0]-ref[0],rel[1]-ref[1])>.19||ratio<.73||ratio>1.37)return {decision:'abstain',reason:'corpo/visor incompatíveis',metrics:result};
 return {decision:'candidate',boxes:{body:b,visor:t},annotations:['body','visor'].map(role=>({role,status:'visible',shape:'rect',points:normal(result[role].box,g.w,g.h)})),metrics:{body:{score:result.body.score,margin:result.body.margin},visor:{score:result.visor.score,margin:result.visor.margin}}}
}


/* Fresh authorial geometric machines, not a character or source video. */
const clip=v=>Math.max(0,Math.min(255,Math.round(v)));
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function draw(data,W,H,b,color){const [x,y,w,h]=b;for(let j=Math.max(0,y);j<Math.min(H,y+h);j++)for(let i=Math.max(0,x);i<Math.min(W,x+w);i++){const q=(j*W+i)*4;data.set([...color,255],q)}}
export function fixture(seed,family,negative=null){
 const r=rng(seed);let W=240,H=170,data=new Uint8ClampedArray(W*H*4);
 const palettes=[
 [[37,67,83],[115,163,177],[207,223,195],[40,61,70]],
 [[103,57,90],[169,118,89],[44,80,116],[224,214,173]],
 [[77,105,68],[136,148,192],[216,189,113],[38,42,65]],
 [[34,37,56],[83,126,104],[184,111,112],[244,212,208]],
 [[113,99,92],[149,148,123],[95,74,133],[223,198,235]],
 [[34,86,107],[86,117,148],[135,159,200],[25,41,68]]
 ];
 let [bg,body,visor,marks]=palettes[seed%palettes.length];
 const noise=family==='texture'?5:family==='lighting'?2:1;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const delta=family==='lighting'?Math.round(22*(x/W-.5)+18*(y/H-.5)):family==='texture'?Math.round(8*Math.sin(x*.08)+6*Math.cos(y*.09)):0;
   data.set([...bg.map(v=>clip(v+delta+(r()-.5)*noise)),255],(y*W+x)*4);
 }
 // independently posed rectangle chassis and recessed display.
 const bw=76+Math.floor(r()*38),bh=66+Math.floor(r()*29),bx=24+Math.floor(r()*(W-bw-48)),by=18+Math.floor(r()*(H-bh-36));
 const B=[bx,by,bw,bh],V=[bx+Math.round(bw*.16),by+Math.round(bh*.17),Math.round(bw*.68),Math.round(bh*.47)];
 // Decoy signage, disjoint from primary chassis, no face geometry.
 if(family==='texture'||family==='position'){
   let x=bx>56?5:W-30;draw(data,W,H,[x,7,24,34],bg.map(v=>clip(v+47)));
   draw(data,W,H,[x+5,14,14,10],bg.map(v=>clip(v-40)));
 }
 function machine(b,v,withVisor=true,withMarks=true){
  draw(data,W,H,b,body);if(!withVisor)return;draw(data,W,H,v,visor);if(!withMarks)return;
  const [x,y,w,h]=v;let mw=Math.max(4,Math.round(w*.12)),mh=Math.max(3,Math.round(h*.17));
  draw(data,W,H,[x+Math.round(w*.28)-Math.floor(mw/2),y+Math.round(h*.33)-Math.floor(mh/2),mw,mh],marks);
  draw(data,W,H,[x+Math.round(w*.72)-Math.floor(mw/2),y+Math.round(h*.35)-Math.floor(mh/2),mw,mh],marks);
  const ww=Math.max(5,Math.round(w*.20));draw(data,W,H,[x+Math.floor((w-ww)/2),y+Math.round(h*.72),ww,Math.max(3,Math.round(h*.09))],marks);
 }
 if(negative==='empty')machine(B,V,true,false);
 else if(negative==='missing')machine(B,V,false);
 else if(negative==='double'){
  machine([12,28,88,76],[26,40,60,35]);machine([139,29,88,76],[153,41,60,35]);
 }else if(negative==='truncated'){
  machine([-17,32,96,80],[-2,45,65,37]);
 }else if(negative==='lowcontrast'){
  body=bg.map(v=>clip(v+5));visor=bg.map(v=>clip(v+9));marks=bg.map(v=>clip(v+2));machine(B,V);
 }else if(negative==='random'){
  for(let i=0;i<W*H;i++){let c=Math.floor(r()*256);data.set([c,255-c,c>>1,255],i*4)}
 }else machine(B,V);
 // Photometric gain, independent from geometry, all pixels globally transformed.
 if(family==='lighting')for(let i=0;i<data.length;i+=4){const x=(i/4)%W,y=Math.floor(i/4/W),gain=.69+.17*x/W;for(let k=0;k<3;k++)data[i+k]=clip(data[i+k]*gain+12+8*y/H)}
 return {frame:{width:W,height:H,data},truth:negative?null:{body:B,visor:V},seed,family,negative};
}

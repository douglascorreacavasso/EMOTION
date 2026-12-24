/* New independently authored axis-aligned machines and non-robotic distractors. */
const clip=v=>Math.min(255,Math.max(0,Math.round(v)));
const rng=seed=>{let a=(seed*2654435761)>>>0;return()=>{a^=a<<13;a^=a>>>17;a^=a<<5;return(a>>>0)/4294967296}};
const color=(a,k)=>a.map(v=>clip(v+k));
function draw(D,W,H,b,c){const[x,y,w,h]=b;for(let yy=Math.max(0,y);yy<Math.min(H,y+h);yy++)for(let xx=Math.max(0,x);xx<Math.min(W,x+w);xx++)D.set([...c,255],(yy*W+xx)*4)}
export function case19(seed,type){
 const r=rng(seed),W=240,H=180,D=new Uint8ClampedArray(W*H*4);
 const schemes=[[[42,57,75],[132,108,161],[207,211,143],[37,58,64]],[[67,97,67],[142,155,117],[71,92,167],[238,205,142]],[[110,70,54],[179,119,162],[230,203,177],[60,44,99]],[[43,93,101],[98,139,196],[166,202,219],[37,60,73]],[[96,85,151],[147,127,97],[58,116,141],[210,229,193]],[[61,58,84],[123,154,139],[204,178,102],[61,39,72]]];
 let [bg,chassis,lcd,ink]=schemes[seed%6];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const drift=type==='lighting'||type==='partial'?Math.sin(x*.06)*8+Math.cos(y*.055)*7:Math.sin(x*.09)*3;D.set([...bg.map(v=>clip(v+drift+(r()-.5)*3)),255],(y*W+x)*4)}
 const bw=72+Math.floor(r()*35),bh=66+Math.floor(r()*31);
 const side=seed%2, bx=side?132+Math.floor(r()*9):18+Math.floor(r()*9),by=24+Math.floor(r()*24);
 const B=[Math.min(bx,W-bw-5),by,bw,bh];
 function visorOf(b){return[b[0]+Math.round(b[2]*.14),b[1]+Math.round(b[3]*.19),Math.round(b[2]*.71),Math.round(b[3]*.46)]}
 const V=visorOf(B);function machine(b,v,opts={}){
   if(!opts.nobody)draw(D,W,H,b,opts.c??chassis);
   if(opts.novisor)return;
   draw(D,W,H,v,opts.v??lcd);
   if(opts.empty)return;
   const [x,y,w,h]=v,mw=Math.max(4,Math.round(w*.105)),mh=Math.max(3,Math.round(h*.19)),c=opts.ink??ink;
   draw(D,W,H,[x+Math.round(w*.28)-Math.floor(mw/2),y+Math.round(h*.31),mw,mh],c);
   draw(D,W,H,[x+Math.round(w*.68)-Math.floor(mw/2),y+Math.round(h*.33),mw,mh],c);
   if(!opts.two)draw(D,W,H,[x+Math.round(w*.4),y+Math.round(h*.73),Math.max(5,Math.round(w*.19)),Math.max(3,Math.round(h*.085))],c);
 }
 const dx=side?10:151, db=[dx,31,77,73],dv=visorOf(db);
 if(type==='frame'||type==='window'||type==='graphics'||type==='controls'){
   // Real non-face geometric distractor: no aligned pair inside a plausible rectangle.
   draw(D,W,H,[dx,17,75,64],color(bg,52));draw(D,W,H,[dx+5,22,65,54],color(bg,-29));
   if(type==='window'){
    draw(D,W,H,[dx+33,22,5,54],color(bg,70));draw(D,W,H,[dx+5,46,65,4],color(bg,70));
   }else if(type==='graphics'){
    draw(D,W,H,[dx+19,31,8,17],color(bg,100));draw(D,W,H,[dx+47,53,9,14],color(bg,95));
   }else if(type==='controls'){
    draw(D,W,H,[dx+12,24,7,9],color(bg,100));draw(D,W,H,[dx+17,43,7,9],color(bg,100));draw(D,W,H,[dx+52,61,7,9],color(bg,100));
   }
 }
 if(type==='double'||type==='two_marks'||type==='partial'||type==='low_body'){
   machine(B,V);
   if(type==='partial')machine([dx-18,31,95,73],[dx+4,45,57,36],{nobody:true,two:true});
   else if(type==='low_body')machine(db,dv,{c:color(bg,6),two:true});
   else machine(db,dv,{two:type==='two_marks'});
 }else if(type==='empty')machine(B,V,{empty:true});
 else if(type==='missing')machine(B,V,{novisor:true});
 else if(type==='truncated')machine([-22,28,90,78],[-7,44,61,35]);
 else if(type==='noise')for(let i=0;i<W*H;i++){const z=Math.floor(r()*256);D.set([z,(z*3)%256,255-z,255],i*4)}
 else machine(B,V);
 if(type==='lighting'||type==='partial')for(let i=0;i<D.length;i+=4){const x=(i/4)%W,gain=.72+.18*x/W;for(let k=0;k<3;k++)D[i+k]=clip(D[i+k]*gain+10)}
 const positive=['frame','window','graphics','controls','clean','lighting','color','position'].includes(type);
 return{seed,type,frame:{width:W,height:H,data:D},truth:positive?{body:B,visor:V}:null}
}

'use strict';
// Offline, opt-in adjustments to an authored LCD geometry scalar. No image or person input.
const E=require('./evolution'), L=require('./lcd');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function fit(feedback) {
  if(!Array.isArray(feedback)||feedback.length>500)throw Error('Amostra inválida');
  let log=[];
  for(const x of feedback) {
    if(!x || x.autorizado!==true || !L.valid(x.base) || !L.valid(x.revisada))throw Error('Revisão de receita inválida');
    log=E.learn(log,x.id,x.context,x.base,x.revisada);
  }
  const graph=E.graph(log), nodes=new Map(graph.nodes.map(n=>[n.id,n]));
  const groups=new Map();
  for(const edge of graph.edges.filter(e=>e.type==='em_contexto')) {
    const index=Number(edge.from.slice(4)), event=feedback[index], delta=nodes.get(edge.from).variables.eye;
    if(!groups.has(event.context))groups.set(event.context,[]);
    groups.get(event.context).push({x:event.base.eye,y:delta,id:event.id});
  }
  const model={};
  for(const [ctx,rows] of groups) {
    const n=rows.length, x=rows.reduce((s,r)=>s+r.x,0)/n, y=rows.reduce((s,r)=>s+r.y,0)/n;
    const lo=Math.min(...rows.map(r=>r.x)), hi=Math.max(...rows.map(r=>r.x));
    if(n<18||new Set(rows.map(r=>r.id)).size<6||hi-lo<.08)continue;
    const cov=rows.reduce((s,r)=>s+(r.x-x)*(r.y-y),0);
    const varx=rows.reduce((s,r)=>s+(r.x-x)**2,0);
    const a=clamp(cov/(varx+.015),-1,1);
    const error=rows.map(r=>Math.abs(r.y-y-a*(r.x-x))).sort((a,b)=>a-b)[Math.floor(n*.9)];
    if(error<=.08)model[ctx]={n,x,y,a,lo,hi,error,rows:rows.map(r=>[r.x,r.y])};
  }
  return {model,graph};
}
function suggest(fitted,context,base) {
  if(!L.valid(base))throw Error('Receita inválida');
  const m=Object.hasOwn(fitted.model,context)?fitted.model[context]:null;
  if(!m||base.eye<m.lo||base.eye>m.hi)return {recipe:{...base},mode:'abstain'};
  const delta=clamp(m.y+m.a*(base.eye-m.x),-.235,.235);
  const recipe={...base,eye:clamp(base.eye+delta,.06,1)};
  if(!L.valid(recipe))return {recipe:{...base},mode:'abstain'};
  return {recipe,mode:'suggest',n:m.n,trainResidue90:m.error};
}
module.exports={fit,suggest};

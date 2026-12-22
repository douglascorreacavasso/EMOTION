'use strict';
const assert=require('node:assert/strict'), P=require('../app/personas'), E=require('../app/evolution'), L=require('../app/lcd');
const {fit,suggest}=require('../app/recipe-review-r09');
const contexts=Object.keys(E.contexts).slice(0,6);
const hold=new Set(P.catalog.filter(p=>p.index%30>=20).map(p=>p.archetype));
const clip=x=>Math.max(.06,Math.min(1,x));
function sample(p,ctx,i) {
  const base=E.sequence(p,ctx)[i%4].recipe;
  // A planted correction for the vertical opening of a fictional LCD element.
  const center=.48+contexts.indexOf(ctx)*.014;
  const wiggle=Math.sin(p.index*1.371+i*2.07)*.014;
  return {autorizado:true,id:p.id,context:ctx,base,revisada:{...base,eye:clip(base.eye+.46*(center-base.eye)+wiggle)}};
}
const train=[],test=[];
for(const p of P.catalog) for(const [i,c] of contexts.entries()) {
  const x=sample(p,c,i);
  if(hold.has(p.archetype))test.push(x);
  else train.push(x);
}
assert.equal(train.length,480);
assert.equal(test.length,240);
const fitted=fit(train), before=JSON.stringify(test);
assert.ok(fitted.graph.edges.length===960);
const absent=Object.keys(E.contexts).find(c=>!contexts.includes(c));
assert.equal(suggest(fitted,absent,test[0].base).mode,'abstain');
assert.equal(suggest(fitted,'toString',test[0].base).mode,'abstain');
assert.throws(()=>fit([{...train[0],autorizado:false}]));
let scores={native:0,contextMean:0,nearest5:0,learned:0},n=0;
for(const x of test){
  assert.ok(L.valid(x.base)&&L.valid(x.revisada));
  const r=suggest(fitted,x.context,x.base);
  if(r.mode==='abstain')continue;
  n++;
  const m=fitted.model[x.context];
  const nearby=[...m.rows].sort((a,b)=>Math.abs(a[0]-x.base.eye)-Math.abs(b[0]-x.base.eye)).slice(0,5);
  const top=nearby.reduce((s,a)=>s+a[1],0)/5;
  const refs={native:E.apply([],x.id,x.context,x.base).eye,contextMean:clip(x.base.eye+m.y),
              nearest5:clip(x.base.eye+top),learned:r.recipe.eye};
  for(const [k,p] of Object.entries(refs))scores[k]+=Math.abs(p-x.revisada.eye);
  assert.ok(L.valid(r.recipe));assert.equal(r.recipe.mouth,x.base.mouth);
}
assert.equal(JSON.stringify(test),before);
assert.ok(n>0);
console.log(JSON.stringify({train:train.length,holdout:test.length,holdoutArchetypes:[...hold],
  covered:n,abstained:test.length-n,mae:Object.fromEntries(Object.entries(scores).map(([k,s])=>[k,s/n])),
  tool:'Evolution.sequence/learn/graph/apply + LCD.valid',matrix:'synthetic only'},null,2));

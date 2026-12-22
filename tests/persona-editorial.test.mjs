import test from 'node:test';
import assert from 'node:assert/strict';
import {parseEditorial,proposeEditorial,CODES16,SIGNS} from '../app/persona-editorial.mjs';
test('campos explícitos somente e fluxo exige ficção',()=>{
 assert.equal(parseEditorial('Sol: Leão').declaration.fictional,false);
 assert.equal(parseEditorial('Fictício: sim\nFictício: não\nSol: Leão').declaration.fictional,false);
 const p=parseEditorial('Fictício: sim\nBimo parece tímido e ansioso\nSol: Leao\nPeso Sol: 0,25\nTipo16: infp\nEneagrama: 4');
 assert.equal(p.declaration.sun,'Leão'); assert.equal(p.declaration.code16,'INFP');assert.equal(p.declaration.weights.sun,.25);assert.equal(p.declaration.enneagram,4); assert.ok(p.warnings.length);
 assert.deepEqual(proposeEditorial({label:'Não fictício',sun:'Touro'}).patch,{traits:[]});
});
test('resultados limitados, dedupe, pesos e determinismo',()=>{
 assert.equal(new Set(CODES16).size,16);assert.equal(new Set(SIGNS).size,12);
 const d={fictional:true,label:'Bimo',sun:'Gêmeos',moon:'Câncer',ascendant:'Virgem',midheaven:'Peixes',traits:['Eco','eco','<tag>'],weights:{sun:0,moon:99,ascendant:'x'}};
 const a=proposeEditorial(d);
 assert.deepEqual(a,proposeEditorial(d));assert.match(a.patch.color,/^#[0-9a-f]{6}$/);assert.ok(a.patch.tempo>=.85&&a.patch.tempo<=1.15);
 assert.equal(a.patch.traits.filter(t=>t.toLowerCase()==='eco').length,1);
 assert.equal(a.trace.some(e=>e.field==='sun'||e.field==='ascendant'),false);assert.ok(a.warnings.length>=2);
 assert.deepEqual(proposeEditorial({fictional:true,sun:'Câncer',weights:{sun:0}}).patch,{traits:[]});
});

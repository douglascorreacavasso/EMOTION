import test from 'node:test';
import assert from 'node:assert/strict';
import {parseEditorial,proposeEditorial,exploreEditorialTraits} from '../app/persona-editorial.mjs';
const data={fictional:true,traits:Array.from({length:125},(_,i)=>'Traço '+i),sun:'Leão'};
test('all distinct traits survive the 40-input and 8-preview legacy ceilings',()=>{
 const p=proposeEditorial(data);
 assert.equal(p.declaration.traits.length,125);
 assert.equal(p.patch.traits.length,8);
 assert.equal(p.exploration.total,126);
 assert.equal(p.exploration.remaining,118);
 assert.ok(p.warnings.some(x=>x.includes('118')));
 assert.equal(p.exploration.traits[124],'Traço 124');
});
test('pagination is complete, stable and visits editorial suggestions after manual traits',()=>{
 let cursor=0,all=[];
 while(cursor!==null){const p=exploreEditorialTraits(data,{offset:cursor,pageSize:17});all.push(...p.items);cursor=p.nextOffset;}
 assert.deepEqual(all,proposeEditorial(data).exploration.traits);
 assert.equal(new Set(all).size,126);
 assert.equal(all.at(-1),'acento');
});
test('text parser preserves all valid declared traits, explicit 8192-byte-ish character guard remains',()=>{
 const r=parseEditorial('Fictício: sim\nTraços: '+data.traits.join(';'));
 assert.equal(r.declaration.traits.length,125);
 assert.equal(parseEditorial('Fictício: sim\nTraços: '+('a'.repeat(8200))).declaration.fictional,false);
});
test('duplicates, malformed traits and invalid code are reported; valid later candidates remain',()=>{
 const p=proposeEditorial({fictional:true,traits:[...data.traits,'traço 0','x'.repeat(57),'<script>','novo'],code16:'unknown'});
 assert.equal(p.declaration.traits.length,126);
 assert.equal(p.declaration.traits.at(-1),'novo');
 assert.ok(p.warnings.some(x=>x.includes('duplicados: 1')));
 assert.ok(p.warnings.some(x=>x.includes('inválidos: 2')));
 assert.ok(p.warnings.some(x=>x.includes('código autoral inválido')));
});
test('nonfictional access refused, invalid cursors rejected, item count is honest',()=>{
 assert.equal(exploreEditorialTraits({fictional:false,traits:['x']}).status,'blocked-nonfictional');
 assert.deepEqual(exploreEditorialTraits({fictional:false,traits:['x']}).items,[]);
 for(const opt of [{offset:-1},{offset:Infinity},{pageSize:0},{pageSize:1001}]) assert.throws(()=>exploreEditorialTraits(data,opt));
 const p=exploreEditorialTraits(data,{offset:999,pageSize:5});
 assert.equal(p.total,126);assert.deepEqual(p.items,[]);assert.equal(p.nextOffset,null);
});
test('pure exploration leaves frozen author input unchanged and no application is executed',()=>{
 const input=Object.freeze({...data,traits:Object.freeze([...data.traits])});
 const p=proposeEditorial(input);p.exploration.traits[0]='changed';
 assert.equal(input.traits[0],'Traço 0');
 assert.equal(exploreEditorialTraits(input).items[0],'Traço 0');
});

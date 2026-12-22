const test=require('node:test'),assert=require('node:assert/strict'),criar=require('../app/aprendizado.js');
test('teste cego registra, reabre, sugere e exporta',()=>{
 const m=new Map(),loja={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},a=criar(loja);
 a.palpite('medo','surpresa');a.palpite('medo','surpresa');a.palpite('medo','medo');a.palpite('alegria','alegria');a.palpite('raiva','nojo');for(let i=0;i<4;i++)a.palpite('raiva','raiva');
 const b=criar(loja);
 assert.deepEqual(b.dificeis(),[{expressao:'medo',acertos:1,erros:2,confundeCom:'surpresa'},{expressao:'raiva',acertos:4,erros:1,confundeCom:'nojo'}]);
 const e=b.exportarMnemos();assert.equal(e.length,9);for(const k of ['project','task','schema_id','x','y','event_id','source'])assert.ok(k in e[0]);assert.equal(e[0].y,false);
});

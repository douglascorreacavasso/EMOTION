/* Teste cego: expressão mostrada --palpite--> acertou ou errou. Fica só neste aparelho. */
(function(raiz,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./grafo_aprendizado.js'));else raiz.AprendizadoEmotion=f(raiz.GrafoAprendizado)})(typeof self!=='undefined'?self:this,function(Grafo){'use strict';
return function criar(armazenamento){
 const g=new Grafo('EMOTION',armazenamento===undefined?{}:{armazenamento});
 return {
  palpite(mostrada,resposta){try{g.registrar('expressao:'+mostrada,'palpite:'+resposta,mostrada===resposta?'acertou':'errou',mostrada===resposta)}catch(e){}},
  // expressões que mais confundem, com a resposta errada mais comum
  dificeis(n=3){
   const por={};for(const a of g.arestas()){const p=por[a.origem]??={expressao:a.origem.slice(10),acertos:0,erros:0,confundeCom:'',pior:0};p.acertos+=a.acertos;p.erros+=a.erros;if(a.erros>p.pior){p.pior=a.erros;p.confundeCom=a.acao.slice(8)}}
   return Object.values(por).filter(p=>p.erros).sort((a,b)=>b.erros/(b.erros+b.acertos)-a.erros/(a.erros+a.acertos)||b.erros-a.erros).slice(0,n).map(({pior,...p})=>p)},
  exportarMnemos:()=>g.exportarMnemos()};
};});

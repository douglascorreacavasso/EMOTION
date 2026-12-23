import {importDisplayReviews} from './fictional-display-review.mjs';
const q=id=>document.getElementById(id);
q('go').addEventListener('click',async()=>{
 const out=q('result');try{
  const file=q('source').files[0];if(!file||file.size>4*1024*1024)throw Error('Selecione JSON local até 4 MB');
  const data=JSON.parse(await file.text());
  const result=importDisplayReviews(data,{confirmed:q('confirm').checked});
  out.textContent=JSON.stringify({schema:result.schema,counts:result.counts,applied:result.applied,automaticTraining:result.automaticTraining,message:'Candidatos em memória; sem promoção automática'},null,2)
 }catch(e){out.textContent='Recusado: '+e.message}
})

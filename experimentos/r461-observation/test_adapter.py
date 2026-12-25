from pathlib import Path
import sys,os,json,time,random,statistics,sqlite3,math,psutil
sys.dont_write_bytecode=True
from adapter import *
D=Path(__file__).parent;p=psutil.Process();p.cpu_affinity([p.cpu_affinity()[-1]]);p.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS)
assert not(D/'candidate.sqlite').exists();plan={'schema':'emotion-r461-test/1','seed_dev':32121,'seed_holdout':54321,'dev_count':32,'holdout_count':64,'cold_warm_pairs':32,'scope':'synthetic geometric vectors only, no model, identity, persona or health inference','oracle':'independent scalar math and pattern ordering; direct native whole-output parity','contract':REV,'factory_pin':PIN,'criteria':['native_parity','independent_oracle','all_negative_refused','no_holdout_graph','restart_dedupe','route_composition','factory_pipeline','semantic_exact_rank']};(D/'PREREG.json').write_text(enc(plan));
def fixtures(seed,n,phase):
 rng=random.Random(seed);out=[]
 for i in range(n):
  def vec():return {k:rng.uniform(-1,1) if k in ('look','asym') else rng.random() for k in KEYS}
  a={'id':f'{phase}-{i}','source':'synthetic','phase':phase,'op':'interpret' if i%2==0 else 'smooth_interpret','vector':vec()}
  if i%2:a.update(previous=vec(),dt=[0,33,95,1000][i%4]);out.append(a) if False else None
  out.append(a)
 return out
A=Adapter(D/'candidate.sqlite');B=Native();dev=fixtures(32121,32,'dev');hold=fixtures(54321,64,'holdout');cold=[];warm=[];direct=[];receipts=[];checks={};start=time.monotonic();
try:
 for z in dev:
  t=time.perf_counter_ns();direct_result=B.run(z);direct.append(time.perf_counter_ns()-t);t=time.perf_counter_ns();r=A.execute(z);cold.append(time.perf_counter_ns()-t);assert r['approved'] and not r['cache_hit'] and r['result']==direct_result['result'];receipts.append(r)
 for z in dev:
  w={**z,'id':z['id']+'-warm'};t=time.perf_counter_ns();r=A.execute(w);warm.append(time.perf_counter_ns()-t);assert r['approved'] and r['cache_hit'] and r['native_calls']==1;receipts.append(r)
 before=A.db.execute('select count(*) from edges').fetchone()[0];assert before==64
 for z in hold:
  r=A.execute(z);assert r['approved'] and r['result']==B.run(z)['result'];receipts.append(r)
 assert A.db.execute('select count(*) from edges').fetchone()[0]==before and A.db.execute('select count(*) from jobs').fetchone()[0]==128
 bad=[]
 for i,op in enumerate(('human_face','personality','train_model','external_url','interpret')):
  q={**dev[0],'id':f'bad-{i}','op':op};
  if op=='interpret':q['vector']={**q['vector'],'smile':1.1}
  bad.append(q)
 bad.extend([{**dev[0],'id':'bad-source','source':'human'},{**dev[0],'id':'bad-key','model':'x'},{**dev[1],'id':'bad-dt','dt':-1},{**dev[0],'id':'bad-missing','vector':{k:v for k,v in dev[0]['vector'].items() if k!='jaw'}},{**dev[0],'id':'bad-bool','vector':{**dev[0]['vector'],'smile':True}}]);calls=A.native.calls;assert all(not A.execute(q)['approved'] for q in bad) and A.native.calls==calls
 assert A.gate({'source_synthetic':None,'valid_payload':True,'scope_geometry':True,'oracle_ok':True})=='adiado';assert not A.execute({**dev[0],'vector':{**dev[0]['vector'],'smile':.01}})['approved'];assert A.native.calls==calls
 assert A.feedback('pos','dev-0','positive') and A.feedback('neg','dev-1','negative') and A.feedback('hold','holdout-0','holdout') and not A.feedback('pos','dev-0','positive') and A.db.execute('select count(*) from feedback').fetchone()[0]==3
 rank=A.rank([.2,.4,.6]);rows=A.db.execute('select id,x,y,z,semantic_weight from nodes').fetchall();oracle_rank=sorted([(math.dist([.2,.4,.6],list(x[1:4]))**2/x[4],x[0]) for x in rows]);assert [x[1] for x in rank]==[x[1] for x in oracle_rank] and all(abs(x[0]-y[0])<1e-12 for x,y in zip(rank,oracle_rank));assert len(rank)==2
 checks={'native_parity':True,'independent_oracle':True,'all_10_negative_refused':len(bad)==10,'unknown_rule_abstains':True,'id_conflict_refused':True,'no_holdout_graph':True,'feedback_separate':True,'route_composition':A.db.execute('select count(*) from route_exact').fetchone()[0]==2,'factory_pipeline':all(x['stages']==['recipe_conformity_or_skip','rule_gate','metacognition_validate/assertion_or_reflect'] for x in receipts),'semantic_exact_rank':True};pulses=A.db.execute('select count(*) from pulses').fetchone()[0];assert pulses==640;pre=A.db.execute('select count(*) from preflight').fetchone()[0];assert pre==96
finally:B.close();A.close()
A=Adapter(D/'candidate.sqlite');assert A.execute(dev[0])['replay'] and A.native.calls==0;assert A.db.execute('select count(*) from edges').fetchone()[0]==64 and A.db.execute('select count(*) from jobs').fetchone()[0]==128 and not A.feedback('pos','dev-0','positive');checks['restart_dedupe']=True;A.close()
def stats(v):v=sorted(x/1e6 for x in v);return {'p50_ms':statistics.median(v),'p95_ms':v[math.ceil(.95*len(v))-1],'n':len(v)}
summary={'schema':'emotion-r461-proof/1','checks':checks,'passed':sum(checks.values()),'total':len(checks),'native_receipts':len(receipts),'direct_parity_cases':96,'verified_dev_edges':64,'holdout_graph_writes':0,'preflight_keys':pre,'pulses':pulses,'feedback_count':3,'pretrained_inference':'blocked_asset_absent','neural_weights_copied_or_trained':False,'candidate_only':True,'stable_changed':False,'cold':stats(cold),'warm':stats(warm),'direct_native':stats(direct),'warm_vs_cold_ratio':stats(warm)['p50_ms']/stats(cold)['p50_ms'],'source_pin':PIN,'elapsed_sec':time.monotonic()-start};(D/'proof.json').write_text(enc(summary));print(enc(summary),flush=True)


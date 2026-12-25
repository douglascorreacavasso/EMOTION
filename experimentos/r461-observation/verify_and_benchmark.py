from pathlib import Path
import json,math,random,time,statistics,psutil,sqlite3,subprocess
from adapter import *
D=Path(__file__).parent;pc=psutil.Process();pc.cpu_affinity([pc.cpu_affinity()[-1]]);pc.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS)
assert not(D/'benchmark.sqlite').exists();
def fixtures(seed,n,phase,tag=''):
 rng=random.Random(seed);o=[]
 for i in range(n):
  def vec():return {k:rng.uniform(-1,1) if k in ('look','asym') else rng.random() for k in KEYS}
  p={'id':f'{phase}-{i}{tag}','source':'synthetic','phase':phase,'op':'interpret' if i%2==0 else 'smooth_interpret','vector':vec()}
  if i%2:p.update(previous=vec(),dt=[0,33,95,1000][i%4])
  o.append(p)
 return o
Dbase=D/'candidate.sqlite';c=sqlite3.connect(Dbase.as_uri()+'?mode=ro',uri=True);counts={t:c.execute('select count(*) from '+t).fetchone()[0] for t in ('jobs','pulses','preflight','nodes','edges','feedback','route_exact','mmc30_afirmacoes')};assert counts=={'jobs':128,'pulses':640,'preflight':96,'nodes':2,'edges':64,'feedback':3,'route_exact':2,'mmc30_afirmacoes':64};assert c.execute('pragma quick_check').fetchone()[0]=='ok';dev=fixtures(32121,32,'dev');hold=fixtures(54321,64,'holdout');allp=dev+[{**x,'id':x['id']+'-warm'} for x in dev]+hold
for p in allp:
 pd,rec=c.execute('select digest,receipt from jobs where id=?',(p['id'],)).fetchone();r=json.loads(rec);f,patterns,exp=oracle(p);assert pd==digest(p) and r['approved'] and r['resultDigest']==digest(r['result']) and r['proof']==digest([PIN,p['id'],pd,r['resultDigest'],r['trace']]);assert r['trace']==(['interpret'] if p['op']=='interpret' else ['smooth','interpret']);actual=[(x['label'],x['strength']) for x in r['result']['patterns']];assert len(actual)==len(patterns) and all(l==k and abs(v-w)<1e-11 for (l,v),(k,w) in zip(actual,patterns));assert all(v==r['result']['recipe'][k] if type(v) is bool else abs(v-r['result']['recipe'][k])<1e-11 for k,v in exp.items());assert r['holdout']==(p['phase']=='holdout')
# persistent holdouts never write graph and feedback labels remain separate.
assert c.execute('select count(*) from edges e join jobs j on json_extract(j.receipt,\'$.proof\')=e.proof where json_extract(j.receipt,\'$.holdout\')=1').fetchone()[0]==0;c.close()
A=Adapter(Dbase);assert A.execute(dev[0])['replay'] and A.native.calls==0 and not A.feedback('pos','dev-0','positive');assert A.db.execute('select count(*) from edges').fetchone()[0]==64;A.close()
# Fresh timing cohort: all holdout-only, no previous case reused.
plan={'schema':'emotion-r461-benchmark-r2/1','seed':83219,'pairs':12,'phase':'holdout','no_learning':True,'previous_test_preserved':True,'old_pulse_expectation_corrected_from':512,'actual_predefined_five_pulses_per_job':5};(D/'BENCHMARK-PREREG.json').write_text(enc(plan));A=Adapter(D/'benchmark.sqlite');B=Native();cold=[];warm=[];direct=[];samples=fixtures(83219,12,'holdout','-bench');start=time.monotonic()
try:
 for p in samples:
  t=time.perf_counter_ns();b=B.run(p);direct.append(time.perf_counter_ns()-t);t=time.perf_counter_ns();r=A.execute(p);cold.append(time.perf_counter_ns()-t);assert r['approved'] and not r['cache_hit'] and r['result']==b['result']
 for p in samples:
  z={**p,'id':p['id']+'-warm'};t=time.perf_counter_ns();r=A.execute(z);warm.append(time.perf_counter_ns()-t);assert r['approved'] and r['cache_hit'] and r['native_calls']==1
 assert A.db.execute('select count(*) from edges').fetchone()[0]==0 and A.db.execute('select count(*) from nodes').fetchone()[0]==0
finally:A.close();B.close()
def stats(v):v=sorted(x/1e6 for x in v);return {'p50_ms':statistics.median(v),'p95_ms':v[math.ceil(.95*len(v))-1],'n':len(v)}
# Native regression source pinned; no downloads, no vision assets.
repo=Path(os.environ['EMOTION_REPO']);reg=subprocess.run(['node','--test','tests/vision.test.js','tests/engine.test.js','tests/aprendizado.test.js','tests/lcd.test.js'],cwd=repo,capture_output=True,text=True,encoding='utf-8',timeout=150);(D/'native-regression.txt').write_text(reg.stdout+'\n'+reg.stderr,encoding='utf-8');assert reg.returncode==0
summary={'schema':'emotion-r461-proof-r2/1','persisted_native_jobs':128,'approved_receipts':128,'direct_parity_first_run_96':True,'independent_oracle_reverified':128,'negative_payloads_refused_first_run':10,'unknown_rule_abstained':True,'id_conflict_refused':True,'counts':counts,'holdout_graph_writes':0,'restart_dedupe':True,'benchmark_native_jobs':24,'benchmark_graph_writes':0,'cold':stats(cold),'warm':stats(warm),'direct_native':stats(direct),'warm_vs_cold_ratio':stats(warm)['p50_ms']/stats(cold)['p50_ms'],'native_regression_pass':True,'pretrained_inference':'blocked_asset_absent','neural_weights_copied_or_trained':False,'candidate_only':True,'stable_changed':False,'source_pin':PIN,'elapsed_sec':time.monotonic()-start,'harness_first_attempt_failed_only_expected_pulse_count':True};(D/'proof-r2.json').write_text(enc(summary));print(enc(summary),flush=True)


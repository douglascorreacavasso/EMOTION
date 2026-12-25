"""EMOTION candidate R461: synthetic geometric observations only; no pretrained inference."""
import os,sys,json,hashlib,sqlite3,subprocess,time,math,re,importlib.util
for k in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):os.environ[k]='1'
sys.dont_write_bytecode=True
import numpy as np
from pathlib import Path
ROOT=Path(__file__).parent;PINS=json.loads((ROOT/'SOURCE-PINS.json').read_text());F=ROOT/'factories';CONTRACT=ROOT/'PORTABLE-CONTRACT.json';REV='emotion-r461-observation/1'
def enc(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)
def digest(x):return hashlib.sha256(enc(x).encode()).hexdigest()
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def load(name,path):
 s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);sys.modules[name]=m;s.loader.exec_module(m);return m
for name,h in PINS['native'].items():assert sha(ROOT/'native'/name)==h
for x in PINS['factories']:assert sha(F/x['dest'])==x['sha256']
sys.path.insert(0,str(F/'receita'));import receitas_v31 as rec31,receitas_v32 as rec32
formula=load('emotion_formula',F/'formula/engine.py');rules=load('emotion_rules',F/'regras/mre.py');meta=load('emotion_meta',F/'meta/evolucao.py')
PIN=digest({'pins':PINS,'contract':sha(CONTRACT),'revision':REV});KEYS=('smile','frown','jaw','blinkL','blinkR','wide','browDown','browUp','squint','look','asym','pucker')
LABELS=[('smile','sorriso'),('frown','cantos para baixo'),('jaw','boca aberta'),('wide','olhos arregalados'),('browDown','sobrancelhas contra�das'),('browUp','sobrancelhas elevadas'),('squint','olhos semicerrados'),('pucker','bico'),('blinkL','piscada esquerda'),('blinkR','piscada direita'),('asym','assimetria')]
def valid(v):return type(v) is dict and set(v)==set(KEYS) and all(type(v[k]) in (float,int) and math.isfinite(v[k]) and (-1 if k in ('look','asym') else 0)<=v[k]<=1 for k in KEYS)
def clip(x,a,b):return max(a,min(b,x))
def oracle(p):
 f=dict(p['vector']);
 if p['op']=='smooth_interpret':
  z=1-math.exp(-p['dt']/95);f={k:p['previous'][k]+z*(f[k]-p['previous'][k]) for k in KEYS}
 strengths=[(label,abs(f[k]) if k=='asym' else f[k]) for k,label in LABELS];patterns=[(l,v) for l,v in sorted(strengths,key=lambda q:-q[1]) if v>=.28]
 expected={'mouth':clip(f['smile']-f['frown'],-1,1),'eye':clip(.72+.28*f['wide']-.275*(f['blinkL']+f['blinkR'])-.25*f['squint'],.06,1),'tilt':clip(25*(f['browUp']-f['browDown']),-45,45),'brow':clip(25*(f['browUp']-f['browDown']),-45,45),'asym':clip((f['blinkL']-f['blinkR'])*.4+f['asym']*.25,-.8,.8),'look':f['look'],'showMouth':f['jaw']<=.35};return f,patterns,expected
class Native:
 def __init__(self):self.p=subprocess.Popen(['node',str(ROOT/'worker.js')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,encoding='utf-8',creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0));self.calls=0
 def run(self,p):self.calls+=1;self.p.stdin.write(enc(p)+'\n');self.p.stdin.flush();return json.loads(self.p.stdout.readline())
 def close(self):self.p.stdin.close();self.p.wait(timeout=10)
class Adapter:
 def __init__(self,path):
  self.db=sqlite3.connect(path);self.native=Native();self.db.executescript('''CREATE TABLE IF NOT EXISTS config(id TEXT PRIMARY KEY,pin TEXT);CREATE TABLE IF NOT EXISTS preflight(key TEXT PRIMARY KEY,receipt TEXT);CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,digest TEXT,receipt TEXT);CREATE TABLE IF NOT EXISTS pulses(job TEXT,ordinal INTEGER,state TEXT,PRIMARY KEY(job,ordinal));CREATE TABLE IF NOT EXISTS nodes(id TEXT PRIMARY KEY,n INTEGER,x REAL,y REAL,z REAL,semantic_weight REAL);CREATE TABLE IF NOT EXISTS edges(id TEXT PRIMARY KEY,src TEXT,dst TEXT,proof TEXT UNIQUE);CREATE TABLE IF NOT EXISTS feedback(id TEXT PRIMARY KEY,job TEXT,label TEXT,digest TEXT);CREATE TABLE IF NOT EXISTS route_exact(key TEXT PRIMARY KEY,steps TEXT);''');meta.setup(self.db);row=self.db.execute('select pin from config where id=?',(REV,)).fetchone();assert row is None or row[0]==PIN;self.db.execute('insert or ignore into config values(?,?)',(REV,PIN));self.db.commit();self.rule_motor=rules.MotorRegras();self.rule=rules.Regra('synthetic-observation-only',((('source_synthetic',True),('valid_payload',True),('scope_geometry',True),('oracle_ok',True)),),'permitir:observation',1,'validado');self.rule_motor.autorizar(self.rule)
 def gate(self,facts):return self.rule_motor.decidir([self.rule],[rules.Observacao(k,v,'typed-adapter') for k,v in facts.items()],'observation')
 def checked(self,p):
  if type(p) is not dict or set(p) not in ({'id','source','phase','op','vector'},{'id','source','phase','op','vector','previous','dt'}):return False
  if p['source']!='synthetic' or p['phase'] not in ('dev','holdout') or not isinstance(p['id'],str) or not re.fullmatch(r'[a-z0-9-]{1,64}',p['id']) or not valid(p['vector']):return False
  return (p['op']=='interpret' and 'previous' not in p and 'dt' not in p) or (p['op']=='smooth_interpret' and 'previous' in p and valid(p['previous']) and type(p.get('dt')) in (float,int) and math.isfinite(p['dt']) and 0<=p['dt']<=1000)
 def pulse(self,j,s):self.db.execute('insert into pulses values(?,?,?)',(j,self.db.execute('select count(*) from pulses where job=?',(j,)).fetchone()[0],s))
 def execute(self,p):
  if not self.checked(p):return {'approved':False,'reason':'typed_scope_or_payload_rejected','native_calls':0}
  pd=digest(p);old=self.db.execute('select digest,receipt from jobs where id=?',(p['id'],)).fetchone()
  if old:
   if old[0]!=pd:return {'approved':False,'reason':'id_conflict','native_calls':0}
   return {**json.loads(old[1]),'replay':True,'native_calls':0}
  route=['interpret'] if p['op']=='interpret' else ['smooth','interpret'];context={k:v for k,v in p.items() if k!='id'};key=digest([PIN,context,route]);cache=self.db.execute('select receipt from preflight where key=?',(key,)).fetchone();f,patterns,exp=oracle(p);formula_expected=clip(f['smile']-f['frown'],-1,1);pre=None
  if cache:pre=json.loads(cache[0]);assert pre['key']==key
  else:
   m=meta.choose_recipe(limited=True);steps=m['escolhida']['passos'];assert meta.validate(steps)[0];facts={'source_synthetic':True,'valid_payload':True,'scope_geometry':True,'oracle_ok':True};assert self.gate(facts)=='permitido';v=formula.compile_expr('smile-frown',['smile','frown'])([[f['smile'],f['frown']]])[0];assert formula.metrics([v],[formula_expected])['acerto']==1.;g=rec32.grafo_receita({'nos':route,'arestas':[[route[i],route[i+1]] for i in range(len(route)-1)]});assert g['ordem']==route;pre={'key':key,'revision':REV,'stages':['metacognition_plan','rule_gate','formula_evaluate_or_skip','recipe_graph'],'perStep':{'formula':'mouth=smile-frown','meta_steps':steps,'typed_route':route},'order':route,'steps':route,'formula_expected':formula_expected,'factory_pin':PIN};self.db.execute('insert into preflight values(?,?)',(key,enc(pre)));self.db.commit()
  with self.db:
   j=p['id'];self.pulse(j,'observacao_sintetica_recebida');self.pulse(j,'preflight_reutilizado' if cache else 'preflight_quatro_fabricas');self.db.execute('insert or ignore into route_exact values(?,?)',(digest([REV,PIN,p['op']]),enc(route)));self.pulse(j,'rota_nativa');native=self.native.run(p);r=native.get('result',{});trace=native.get('trace',[]);actual=[(x['label'],x['strength']) for x in r.get('patterns',[])];ok=(r.get('status')=='ok' and native.get('recipeValid') is True and len(actual)==len(patterns) and all(l==k and abs(v-w)<1e-11 for (l,v),(k,w) in zip(actual,patterns)) and all((v==r['recipe'][k] if type(v) is bool else abs(v-r['recipe'][k])<1e-11) for k,v in exp.items()) and abs(r['recipe']['mouth']-pre['formula_expected'])<1e-11)
   conf=rec31.conformidade({'observado':trace,'variantes':[route]});approved=ok and conf['conforme'] and self.gate({'source_synthetic':True,'valid_payload':True,'scope_geometry':True,'oracle_ok':ok})=='permitido' and meta.validate(pre['perStep']['meta_steps'])[0]
   result_sha=digest(r);proof=digest([PIN,j,pd,result_sha,trace]);final={'revision':REV,'preflightKey':key,'approved':approved,'resultDigest':result_sha,'stages':['recipe_conformity_or_skip','rule_gate','metacognition_validate/assertion_or_reflect'],'trace':trace,'proof':proof,'native_calls':1,'replay':False,'cache_hit':bool(cache),'result':r,'holdout':p['phase']=='holdout'}
   self.pulse(j,'validacao_final' if approved else 'abstencao');
   if approved and p['phase']=='dev':
    meta.assertion(self.db,j,'geometria-validada',True,0,None,proof);coords=(float(f['smile']-f['frown']),float(f['jaw']),float((f['blinkL']+f['blinkR'])/2));node='route:'+p['op'];oldn=self.db.execute('select n,x,y,z,semantic_weight from nodes where id=?',(node,)).fetchone();n=oldn[0] if oldn else 0;avg=[(oldn[i+1]*n+coords[i])/(n+1) if oldn else coords[i] for i in range(3)];self.db.execute('insert or replace into nodes values(?,?,?,?,?,?)',(node,n+1,*avg,(n+2)/(n+3)));self.db.execute('insert into edges values(?,?,?,?)',(proof,node,'verified-observation',proof));self.pulse(j,'grafo_evidencia_dev')
   elif not approved:meta.reflect(self.db,'grafo',j,{'proof':proof,'approved':False})
   else:self.pulse(j,'holdout_sem_aprendizado')
   self.db.execute('insert into jobs values(?,?,?)',(j,pd,enc(final)))
  return final
 def feedback(self,id,job,label):
  assert label in ('positive','negative','holdout');r=self.db.execute('select receipt from jobs where id=?',(job,)).fetchone();assert r;payload=digest([id,job,label]);old=self.db.execute('select digest from feedback where id=?',(id,)).fetchone();
  if old:assert old[0]==payload;return False
  with self.db:self.db.execute('insert into feedback values(?,?,?,?)',(id,job,label,payload))
  return True
 def rank(self,xyz):
  rows=self.db.execute('select id,x,y,z,semantic_weight from nodes').fetchall();return sorted([(sum((a-b)**2 for a,b in zip(xyz,x[1:4]))/(x[4] or 1),x[0]) for x in rows])
 def close(self):self.native.close();self.db.close()


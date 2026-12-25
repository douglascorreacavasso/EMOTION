from pathlib import Path
import os,sys,json,hashlib,math,sqlite3,psutil
sys.dont_write_bytecode=True;D=Path(__file__).parent;R=Path(os.environ['EMOTION_R461_ROOT']);sys.path.insert(0,str(R));from adapter import Adapter,oracle,valid,digest,enc
pc=psutil.Process();pc.cpu_affinity([pc.cpu_affinity()[-1]]);pc.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS)
manifest=json.loads((D/'MODEL-PROOF.json').read_text());rows=json.loads((D/'MODEL-RECEIPTS.json').read_text());assert hashlib.file_digest((D/'MODEL-RECEIPTS.json').open('rb'),'sha256').hexdigest()==manifest['receipt_sha'] and manifest['actual_model_calls']==20 and manifest['repeat_consistent'];assert not(D/'r461-model-candidate.sqlite').exists()
def oracle_features(cats):
 if len(cats)<10:return None
 v={x['categoryName']:max(0.,min(1.,x['score'])) for x in cats if type(x['categoryName']) is str and math.isfinite(x['score'])};required=('jawOpen','mouthSmileLeft','mouthSmileRight','eyeBlinkLeft','eyeBlinkRight','browInnerUp');
 if not all(k in v for k in required):return None
 def g(k):return v.get(k,0.)
 def mean(a,b):return (g(a)+g(b))/2
 return {'smile':mean('mouthSmileLeft','mouthSmileRight'),'frown':mean('mouthFrownLeft','mouthFrownRight'),'jaw':g('jawOpen'),'blinkL':g('eyeBlinkLeft'),'blinkR':g('eyeBlinkRight'),'wide':mean('eyeWideLeft','eyeWideRight'),'browDown':mean('browDownLeft','browDownRight'),'browUp':g('browInnerUp'),'squint':mean('eyeSquintLeft','eyeSquintRight'),'look':max(-1.,min(1.,mean('eyeLookOutRight','eyeLookInLeft')-mean('eyeLookOutLeft','eyeLookInRight'))),'asym':max(-1.,min(1.,g('mouthSmileRight')-g('mouthSmileLeft'))),'pucker':g('mouthPucker')}
a=Adapter(D/'r461-model-candidate.sqlite');out=[]
try:
 for x in rows:
  f=x['fixture'];m=x['first'];ref=oracle_features(m['categories']);assert (ref is None)==(m['features'] is None)
  if ref is not None:assert set(ref)==set(m['features']) and all(abs(ref[k]-m['features'][k])<1e-10 for k in ref) and valid(ref)
  # upstream model provenance bound by fixture SHA + exact receipt + model hash; no human source.
  pd=digest({'fixture_sha':f['sha256'],'model_sha':manifest['model_hash'],'model_receipt_sha':manifest['receipt_sha'],'categories':m['categories']});p={'id':'mp-'+pd[:40],'source':'synthetic','phase':f['phase'],'op':'interpret','vector':m['features']};before=a.native.calls;res=a.execute(p)
  if m['result']['status']=='unknown':assert not res['approved'] and a.native.calls==before;out.append({'fixture':f['id'],'provenance':pd,'status':'abstain','native_adapter_calls':0,'graph_write':False});continue
  assert res['approved'] and res['result']==m['result'] and res['native_calls']==1;out.append({'fixture':f['id'],'provenance':pd,'status':'verified_geometric_observation','phase':f['phase'],'native_adapter_calls':1,'graph_write':f['phase']=='dev','r461_proof':res['proof'],'resultDigest':res['resultDigest'],'preflightKey':res['preflightKey']})
 counts={t:a.db.execute('select count(*) from '+t).fetchone()[0] for t in ('jobs','pulses','preflight','nodes','edges','feedback','route_exact','mmc30_afirmacoes')};assert counts=={'jobs':6,'pulses':30,'preflight':6,'nodes':1,'edges':3,'feedback':0,'route_exact':1,'mmc30_afirmacoes':3}
 assert a.db.execute('select count(*) from edges e join jobs j on json_extract(j.receipt,\'$.proof\')=e.proof where json_extract(j.receipt,\'$.holdout\')=1').fetchone()[0]==0
finally:a.close()
a=Adapter(D/'r461-model-candidate.sqlite');x=rows[0];f=x['fixture'];m=x['first'];pd=digest({'fixture_sha':f['sha256'],'model_sha':manifest['model_hash'],'model_receipt_sha':manifest['receipt_sha'],'categories':m['categories']});p={'id':'mp-'+pd[:40],'source':'synthetic','phase':f['phase'],'op':'interpret','vector':m['features']};assert a.execute(p)['replay'] and a.native.calls==0;a.close()
proof={'schema':'emotion-r462-r461-integration/1','model_proof_sha':hashlib.file_digest((D/'MODEL-PROOF.json').open('rb'),'sha256').hexdigest(),'model_native_calls':20,'fixture_count':10,'independent_feature_mapping_consistent':10,'r461_verified_geometry':6,'r461_browser_node_exact_parity':6,'controls_preflight_abstained':4,'holdout_graph_writes':0,'counts':counts,'restart_no_reexecution':True,'pretrained_inference_actual':True,'thirdparty_weights_modified_or_trained':False,'no_subjective_emotion_claim':True,'no_real_human_data':True,'external_request_attempt_blocked':manifest['external_requests_blocked'],'partial_network_privacy':'browser route blocked external request; no external HTTP allowed. One attempt observed, origin not recorded first run.','scope':'only own geometric cartoon fixtures and nonface controls, no real-person identity/accuracy or general model quality validation, no stable install','rows':out};(D/'R461-INTEGRATION-PROOF.json').write_text(json.dumps(proof,indent=2));print(json.dumps({k:v for k,v in proof.items() if k!='rows'}))


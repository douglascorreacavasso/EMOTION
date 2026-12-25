from pathlib import Path
import urllib.request,json,hashlib,base64,tarfile,io,os
D=Path(__file__).parent; MAX=50_000_000;model='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';meta='https://registry.npmjs.org/@mediapipe/tasks-vision/0.10.21'
def get(url,cap):
 with urllib.request.urlopen(url,timeout=20) as r:
  assert r.status==200 and r.url==url
  raw=r.read(cap+1);assert len(raw)<=cap;return raw
assert not (D/'vendor').exists();raw=get(meta,200_000);m=json.loads(raw);assert m['version']=='0.10.21' and m['name']=='@mediapipe/tasks-vision' and m['license']=='Apache-2.0' and m['dist']['unpackedSize']<MAX;dist=m['dist'];tar=get(dist['tarball'],MAX);assert 'sha512-'+base64.b64encode(hashlib.sha512(tar).digest()).decode()==dist['integrity'];assert hashlib.sha1(tar).hexdigest()==dist['shasum'];mod=get(model,MAX-len(tar));assert len(mod)==3758596 and hashlib.sha256(mod).hexdigest()=='64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'
want=['vision_bundle.mjs','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm','wasm/vision_wasm_nosimd_internal.js','wasm/vision_wasm_nosimd_internal.wasm'];files={};tf=tarfile.open(fileobj=io.BytesIO(tar),mode='r:gz');total=0
for n in want:
 x=tf.getmember('package/'+n);assert x.isfile() and x.size<=MAX;total+=x.size;files[n]=tf.extractfile(x).read(MAX+1);assert len(files[n])==x.size
assert len(tar)+len(mod)+total<MAX
root=D/'vendor'/'mediapipe';root.mkdir(parents=True);files['face_landmarker.task']=mod
for n,x in files.items():
 p=root/n;p.parent.mkdir(exist_ok=True);p.write_bytes(x);assert hashlib.sha256(p.read_bytes()).hexdigest()==hashlib.sha256(x).hexdigest();assert not n.endswith('.wasm') or x[:4]==b'\x00asm'
proof={'schema':'emotion-mediapipe-acquisition/1','sdk_version':'0.10.21','sdk_license':'Apache-2.0 npm metadata','sdk_registry':meta,'sdk_integrity':dist['integrity'],'sdk_tar_bytes':len(tar),'sdk_unpacked_meta':dist['unpackedSize'],'model_url':model,'model_size':len(mod),'model_sha256':hashlib.sha256(mod).hexdigest(),'model_hash_note':'Matches public issue 6446 user-reported SHA, not an official signed hash. Contributor #407 states underlying models Apache 2; maintainer #6446 permits MediaPipe models and weights use/redistribution, artifact-specific notice question remains open. Local candidate only; no asset redistribution.','sources':['https://github.com/google-ai-edge/mediapipe/issues/6446','https://github.com/google-ai-edge/mediapipe-samples/issues/407','https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker'],'files':{n:{'bytes':len(x),'sha256':hashlib.sha256(x).hexdigest()} for n,x in files.items()},'total_download_bytes':len(tar)+len(mod)+len(raw),'total_extracted_bytes':sum(len(x) for x in files.values()),'aggregate_with_unpack_under_50MB':True,'global_install':False,'accepted_terms':False};(D/'ACQUISITION.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))


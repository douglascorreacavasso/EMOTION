from pathlib import Path
import json,hashlib
D=Path(__file__).parent;src=(D/'fixtures.py').read_text(encoding='utf-8-sig').split('fixtures=[]')[0];exec(src);from PIL import Image,ImageDraw
files=[];p=D/'fixtures/audit-cartoon-7.png';make(7).save(p);files.append(p);p=D/'fixtures/audit-nonface-4.png';im=Image.new('RGB',(512,512),(70,110,150));ImageDraw.Draw(im).polygon([(20,400),(250,50),(480,400)],fill=(200,140,35));im.save(p);files.append(p);plan={'schema':'emotion-r462-network-audit/1','fixtures':[{'id':p.stem,'path':'fixtures/'+p.name,'sha256':hashlib.file_digest(p.open('rb'),'sha256').hexdigest(),'kind':'own_geometric_cartoon_no_person' if 'cartoon' in p.name else 'nonface_control','phase':'holdout'} for p in files],'criteria':{'zero_external_http_attempts':True,'loopback_only_http':True,'record_blocked_metadata':True,'nonnative_personal_data':False},'previous_run_preserved':True};(D/'NETWORK-PREREG.json').write_text(json.dumps(plan,indent=2))


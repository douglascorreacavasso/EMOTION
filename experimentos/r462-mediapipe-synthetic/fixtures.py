from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,json,hashlib
D=Path(__file__).parent;F=D/'fixtures';def_dummy=0
# Own geometric synthetic illustration, no person/source/photo. 6 different configurations, frozen before inference.
def make(i):
 W=512;Y,X=np.mgrid[:W,:W];cx=256+(i%3-1)*8;cy=254;ellipse=((X-cx)/147)**2+((Y-cy)/183)**2;shade=np.maximum(0,1-ellipse);base=np.zeros((W,W,3),np.uint8);base[:]=[85+i*3,110,135];mask=ellipse<=1
 skin=np.array([203,151,116]) + (i%3)*8
 for c in range(3):base[:,:,c]=np.where(mask,np.clip(skin[c]+34*shade-15*(X-cx)/147,0,255),base[:,:,c])
 im=Image.fromarray(base,'RGB');d=ImageDraw.Draw(im)
 d.ellipse((cx-164,218,cx-134,303),fill=(172,119,96),outline=(105,68,59),width=3);d.ellipse((cx+134,218,cx+164,303),fill=(172,119,96),outline=(105,68,59),width=3)
 d.arc((cx-149,70,cx+149,433),180,355,fill=(80,49,39),width=6)
 d.polygon([(cx-148,181),(cx-145,105),(cx-95,71),(cx-25,66),(cx+75,83),(cx+135,130),(cx+146,181),(cx+108,151),(cx+40,136),(cx-35,128),(cx-105,145)],fill=(55,44,38))
 for side in (-1,1):
  x=cx+side*58;d.arc((x-40,168,x+40,214),200,345,fill=(83,47,40),width=9)
  d.ellipse((x-36,205,x+36,241),fill=(247,237,225),outline=(76,50,45),width=3);d.ellipse((x-13,209,x+13,237),fill=(73,92,81),outline=(50,56,49),width=2);d.ellipse((x-6,215,x+6,232),fill=(31,28,29));d.ellipse((x-3,215,x,219),fill='white')
 d.line([(cx-3,222),(cx-13,286),(cx-26,302),(cx-17,308)],fill=(139,84,65),width=4);d.line([(cx+2,222),(cx+12,286),(cx+26,302),(cx+17,308)],fill=(230,170,131),width=3);d.ellipse((cx-23,298,cx-11,306),fill=(109,67,61));d.ellipse((cx+11,298,cx+23,306),fill=(109,67,61))
 if i%2==0:d.arc((cx-50,309,cx+50,363),5,175,fill=(92,43,48),width=8)
 else:d.ellipse((cx-37,328,cx+37,353),fill=(110,50,56),outline=(82,40,42),width=2);d.rectangle((cx-24,330,cx+24,335),fill=(235,221,211))
 return im.filter(ImageFilter.GaussianBlur(.6))
fixtures=[]
for i in range(6):
 p=F/f'cartoon-{i}.png';make(i).save(p);fixtures.append({'id':f'cartoon-{i}','path':'fixtures/'+p.name,'kind':'own_geometric_cartoon_no_person','phase':'dev' if i<3 else 'holdout','sha256':hashlib.file_digest(p.open('rb'),'sha256').hexdigest(),'expected':'bounded detection or abstain; no claim of subjective expression'})
for i in range(4):
 im=Image.new('RGB',(512,512),(20+i*30,70,110));d=ImageDraw.Draw(im)
 if i==1:d.rectangle((80,80,400,420),fill=(210,190,70))
 if i==2:d.ellipse((90,90,400,400),fill=(35,150,100))
 if i==3:
  for j in range(8):d.line((0,j*64,512,j*64),fill=(100,200,230),width=7)
 p=F/f'negative-{i}.png';im.save(p);fixtures.append({'id':f'negative-{i}','path':'fixtures/'+p.name,'kind':'nonface_control','phase':'holdout','sha256':hashlib.file_digest(p.open('rb'),'sha256').hexdigest(),'expected':'abstain_no_face'})
plan={'schema':'emotion-r462-fixtures/1','fixtures':fixtures,'criteria':{'all_nonface_abstain':True,'at_least_one_dev_and_one_holdout_valid_detection':True,'repeat_native_parity_tolerance':1e-5,'valid_landmarks_expected':478,'valid_features_range':True,'r461_holdout_graph_writes':0,'no_external_network':True,'no_identity_or_subjective_emotion':True},'notes':'Geometric illustrations generated locally by scripted pixel shapes. No private or public person, no model-trained identity. No tuning after holdout.'};(D/'PREREG.json').write_text(json.dumps(plan,indent=2));print(len(fixtures))


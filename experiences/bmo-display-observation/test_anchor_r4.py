
import unittest,numpy as np,cv2,random,json
from anchor_tracking import track
from detector_r4 import iou,analyze
from shadow_r4 import analyze as shadow
SCOPE={'confirmed':True,'subject':'fictional-screen-only'}
def fixture(seed, shift=(0,0),scale=1.,light=1.,kind='plain'):
 rng=random.Random(seed)
 im=np.full((240,320,3),(48,67,81),np.uint8)
 # Unrelated outlines establish distractors; seed distinct from old reference artwork.
 for i in range(6):
  x,y=rng.randrange(0,270),rng.randrange(0,205)
  cv2.rectangle(im,(x,y),(x+rng.randrange(10,48),y+rng.randrange(8,31)),(65+i*4,80+i*5,91+i*3),1)
 cx,cy=160+shift[0],115+shift[1]
 xx=round(cx-48*scale);yy=round(cy-50*scale);ww=round(96*scale);hh=round(100*scale)
 body=(xx,yy,ww,hh)
 def pt(x,y):return (round(xx+x*scale),round(yy+y*scale))
 def rect(x,y,w,h,color):cv2.rectangle(im,pt(x,y),pt(x+w,y+h),color,-1)
 rect(0,0,96,100,(132,161,57));rect(2,2,92,96,(120,145,49))
 for x,y,w,h,col in [(12,74,12,11,(66,85,195)),(65,72,13,10,(90,192,140)),(35,79,12,9,(73,78,210)),(12,13,5,5,(50,62,26))]:rect(x,y,w,h,col)
 visor=(pt(13,16)[0],pt(13,16)[1],round(70*scale)+1,round(50*scale)+1)
 rect(13,16,70,50,(196,225,184))
 marks=[('leftEye',28,31,6,8),('rightEye',63,30,6,8),('mouth',45,49,14,5)]
 truth={}
 for name,x,y,w,h in marks:
  # Variation via ellipse and slanted dark marks. Distinct random jitter in geometry per seed.
  x+=rng.choice([-1,0,1]); y+=rng.choice([-1,0,1])
  cv2.ellipse(im,pt(x,y),(max(1,round(w*scale/2)),max(1,round(h*scale/2))),0,0,360,(16,31,17),-1)
  px,py=pt(x,y);rx=max(1,round(w*scale/2));ry=max(1,round(h*scale/2))
  truth[name]=(px-rx,py-ry,2*rx+1,2*ry+1)
 if kind=='erase':rect(0,0,96,100,(48,67,81))
 if kind=='occlude':rect(12,15,72,52,(44,42,50))
 if kind=='duplicate':
  a=im.copy();im[yy:yy+hh+1,xx:xx+ww+1]=(48,67,81)
  for move in (-58,58):
   sx=xx+move;im[yy:yy+hh+1,sx:sx+ww+1]=a[yy:yy+hh+1,xx:xx+ww+1]
 if light!=1.:im=np.clip(im.astype(np.float32)*light,0,255).astype(np.uint8)
 return im,{'body':body,'visor':visor},truth
def report():
 results={'positives':0,'visor_match':0,'body_match':0,'parts_match':0,'parts_expected':0,'abstain':0,'negative_total':0,'negative_abstain':0,'false_accept':0}
 # Frozen reserve of synthetic scenes, not tuned to their statistics.
 for j in range(24):
  seed=63001+j; a,ra,_=fixture(seed)
  dx=(-1 if j%2 else 1)*(5+j%9);dy=(j%7)-3;sc=[.95,1.,1.05,1.15][j%4];light=[.75,.9,1.05,1.15][j%4]
  b,rb,gt=fixture(seed,(dx,dy),sc,light)
  r=track(a,b,ra,**SCOPE);results['positives']+=1
  res=r['visor'];results['visor_match']+=int(res['decision']=='candidate' and iou(res['box'],rb['visor'])>=.65);results['abstain']+=int(res['decision']=='abstain')
  q=r['body'];results['body_match']+=int(q['decision']=='candidate' and iou(q['box'],rb['body'])>=.65)
  for k,v in r['components'].items():
   results['parts_expected']+=1
   if v['decision']=='geometry' and res['decision']=='candidate':
    X,Y,W,H=res['box'];x,y,w,h=v['bbox'];absolute=(X+x*W,Y+y*H,w*W,h*H)
    results['parts_match']+=int(iou(absolute,gt[k])>=.4)
 for j in range(12):
  seed=65000+j;a,ra,_=fixture(seed);b,_,_=fixture(seed,kind=['erase','occlude','duplicate'][j%3]);r=track(a,b,ra,**SCOPE)
  results['negative_total']+=1
  results['negative_abstain']+=int(r['visor']['decision']=='abstain');results['false_accept']+=int(r['visor']['decision']=='candidate')
 return results
class Tests(unittest.TestCase):
 def test_bounds(self):
  a,r,_=fixture(1);b=a.copy()
  for box in ([0,0,0,4],[-2,4,10,10],[300,220,50,50],[1.,1,10,10]):
   with self.assertRaises(ValueError):track(a,b,{'visor':box},**SCOPE)
 def test_scope(self):
  a,r,_=fixture(1)
  with self.assertRaises(ValueError):track(a,a,r,confirmed=False,subject='fictional-screen-only')
  with self.assertRaises(ValueError):track(a,a,r,confirmed=True,subject='human')
  with self.assertRaises(ValueError):track(a,a,{'body':[0,0,10,10],'visor':r['visor']},**SCOPE)
 def test_offset(self):
  a,ra,_=fixture(2);b,rb,_=fixture(2,(12,-6),1.05,.86);q=track(a,b,ra,**SCOPE)
  self.assertEqual(q['visor']['decision'],'candidate');self.assertGreaterEqual(iou(q['visor']['box'],rb['visor']),.65)
  self.assertEqual(q['body']['decision'],'candidate');self.assertGreaterEqual(iou(q['body']['box'],rb['body']),.65)
  self.assertFalse(q['automaticTraining']);self.assertTrue(q['humanReviewRequired'])
 def test_negative(self):
  for kind in ('erase','occlude','duplicate'):
   a,ra,_=fixture(3);b,_,_=fixture(3,kind=kind);q=track(a,b,ra,**SCOPE)
   self.assertEqual(q['visor']['decision'],'abstain')
 def test_shadow_only(self):
  a,_,_=fixture(4);r=shadow(a,**SCOPE);self.assertEqual(r['active'],'r3');self.assertEqual(r['automaticTraining'],False);self.assertIn('shadow',r)
if __name__=='__main__':
 print(json.dumps(report()));unittest.main()



"""Opt-in, bounded local tracking of manually annotated *fictional display* geometry.
Scores are evidence indicators, not probabilities. No identity, expression semantics or learning."""
from dataclasses import dataclass
import math
import cv2
import numpy as np
from detector_r4 import components, inside, iou
cv2.setNumThreads(1)
def check_image(im):
 if not isinstance(im,np.ndarray) or im.dtype!=np.uint8 or im.ndim!=3 or im.shape[2]!=3 or min(im.shape[:2])<16 or max(im.shape[:2])>512:raise ValueError('bounded BGR')
def check_rect(box, im, minimum=8):
 if not isinstance(box,(list,tuple)) or len(box)!=4 or any(type(x)!=int for x in box) or min(box[2:])<minimum or not inside(box,(0,0,im.shape[1],im.shape[0])):raise ValueError('invalid anchor')
def validate(previous,current,annotation,confirmed,subject):
 if confirmed is not True or subject!='fictional-screen-only':raise ValueError('Explicit consent for fictional geometry only')
 for im in (previous,current):check_image(im)
 if previous.shape!=current.shape:raise ValueError('coordinate dimensions changed')
 if not isinstance(annotation,dict) or 'visor' not in annotation or any(k not in ('visor','body') for k in annotation):raise ValueError('explicit annotation required')
 for box in annotation.values():check_rect(box,previous)
 if 'body' in annotation and not inside(annotation['visor'],annotation['body']):raise ValueError('visor outside body')
def _match(a,b,box):
 x,y,w,h=box; H,W=a.shape
 p=a[y:y+h,x:x+w]
 if float(np.std(p))<10:return None,'low anchor contrast'
 radius=max(12,min(96,round(max(w,h)*.9)))
 sx=max(0,x-radius);sy=max(0,y-radius);ex=min(W,x+w+radius);ey=min(H,y+h+radius)
 search=b[sy:ey,sx:ex]
 found=[]
 for sc in (.85,.95,1.,1.05,1.15):
  ww=max(8,round(w*sc));hh=max(8,round(h*sc))
  if ww>search.shape[1] or hh>search.shape[0]:continue
  q=cv2.resize(p,(ww,hh),interpolation=cv2.INTER_AREA if sc<1 else cv2.INTER_LINEAR)
  m=cv2.matchTemplate(search,q,cv2.TM_CCOEFF_NORMED)
  # Keep a spatially separated competitor: similar boxes at different scales are not rivals.
  for _ in range(3):
   _,peak,_,xy=cv2.minMaxLoc(m)
   if not np.isfinite(peak) or peak<.20:break
   bx=(sx+xy[0],sy+xy[1],ww,hh)
   found.append((float(peak),bx))
   ax=max(0,xy[0]-ww//2);ay=max(0,xy[1]-hh//2)
   bx1=min(m.shape[1],xy[0]+ww//2+1);by1=min(m.shape[0],xy[1]+hh//2+1)
   m[ay:by1,ax:bx1]=-1
 if not found:return None,'no correlation peak'
 found.sort(reverse=True)
 peak,rect=found[0]
 other=max([v for v,r in found[1:] if iou(r,rect)<.40] or [-1])
 if peak<.72 or peak-other<.08:return None,'weak or ambiguous correspondence'
 return (rect,peak,float(peak-other)),None
def _one(a,b,box):
 match,reason=_match(a,b,box)
 if match is None:return {'decision':'abstain','reason':reason}
 q,s,m=match
 back,reason=_match(b,a,q)
 if back is None:return {'decision':'abstain','reason':'reverse '+reason}
 inv,bs,bm=back
 # This checks self-consistency only; not correctness. No extrapolation or automatic reacquisition.
 rt=iou(inv,box)
 if rt<.65:return {'decision':'abstain','reason':'inconsistent reverse overlap','round_trip_iou':rt}
 return {'decision':'candidate','box':list(q),'score':round(min(s,bs),4),'margin':round(min(m,bm),4),'round_trip_iou':round(rt,4)}
def track(previous,current,annotation,*,confirmed=False,subject=None):
 validate(previous,current,annotation,confirmed,subject)
 a=cv2.cvtColor(previous,cv2.COLOR_BGR2GRAY);b=cv2.cvtColor(current,cv2.COLOR_BGR2GRAY)
 # Both body and visor must have their own visible correlation evidence. A valid hierarchy is necessary.
 visor=_one(a,b,annotation['visor'])
 body=_one(a,b,annotation['body']) if 'body' in annotation else {'decision':'abstain','reason':'body not annotated'}
 if visor['decision']=='candidate' and body['decision']=='candidate' and not inside(visor['box'],body['box']):
  body={'decision':'abstain','reason':'tracked body does not enclose visor'}
 parts={k:{'decision':'abstain','reason':'visor not tracked'} for k in ('leftEye','rightEye','mouth')}
 if visor['decision']=='candidate':
  x,y,w,h=visor['box'];parts=components(current[y:y+h,x:x+w])
 return {'schema':'emotion.anchor-tracking.v1','scope':'fictional-screen-only','visor':visor,'body':body,'components':parts,'automaticTraining':False,'applied':False,'humanReviewRequired':True}


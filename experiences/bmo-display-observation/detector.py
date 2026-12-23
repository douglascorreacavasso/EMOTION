"""Opt-in local fictional-screen geometry, candidate only. No human identification, emotion inference or audio model."""
import cv2
import numpy as np
def area(r):return r[2]*r[3]
def iou(a,b):
 if not a or not b:return 0.
 x,y,w,h=a;X,Y,W,H=b;ix=max(0,min(x+w,X+W)-max(x,X));iy=max(0,min(y+h,Y+H)-max(y,Y));z=ix*iy
 return z/(area(a)+area(b)-z)
def propose(frame):
 hsv=cv2.cvtColor(frame,cv2.COLOR_BGR2HSV); h,s,v=cv2.split(hsv); b,g,r=cv2.split(frame)
 # Mint screen: bright green/cyan with limited saturation; exclude neutral whites and vivid green.
 mask=((h>=40)&(h<=105)&(s>=10)&(s<=78)&(v>=110)&(g.astype('int16')-r.astype('int16')>=8)).astype('uint8')*255
 mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
 contours,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
 teal=((h>=55)&(h<=110)&(s>=80)&(v>=50)).astype('uint8')
 candidates=[]
 H,W=frame.shape[:2]
 for c in contours:
  x,y,w,hh=cv2.boundingRect(c);A=w*hh
  if min(w,hh)<12 or A<100 or A>.65*W*H or not .65<=w/hh<=2.5:continue
  fill=cv2.contourArea(c)/A
  if fill<.56:continue
  # Screen exterior should be more saturated teal than inside. Sample narrow external ring.
  d=max(2,round(min(w,hh)*.13));x0=max(0,x-d);y0=max(0,y-d);x1=min(W,x+w+d);y1=min(H,y+hh+d)
  ring=np.ones((y1-y0,x1-x0),bool);ring[y-y0:y+hh-y0,x-x0:x+w-x0]=False
  if not ring.any():continue
  exterior=teal[y0:y1,x0:x1][ring].mean(); inner=teal[y:y+hh,x:x+w].mean()
  gap=max(0.,float(exterior-inner)); inside=float(mask[y:y+hh,x:x+w].mean()/255)
  # dark internal components in approximate three coarse regions
  im=frame[y:y+hh,x:x+w]; components=read_features(im)
  n=sum(a['decision']=='geometry' for a in components.values());score=.35*fill+.27*exterior+.15*gap+.11*inside+.12*(n/3)
  candidates.append((float(score),(x,y,w,hh),{'fill':float(fill),'exterior':float(exterior),'gap':gap,'components':components,'n':n}))
 candidates.sort(key=lambda a:-a[0])
 if not candidates:return {'decision':'abstain','reason':'no proposed visor','top':None}
 score,box,meta=candidates[0]
 margin=score-(candidates[1][0] if len(candidates)>1 else 0)
 if score<.65 or meta['exterior']<.55 or meta['gap']<.1 or margin<.05 or meta['n']<1:
  return {'decision':'abstain','reason':'quality or ambiguity gate','top':box,'score':score,'margin':margin,'meta':meta}
 return {'decision':'candidate','box':box,'top':box,'score':score,'margin':margin,'meta':meta}
def read_features(im):
 # Eyes and mouth: contrast with per-ROI local screen; not a semantic classification.
 W,H=128,96; a=cv2.resize(im,(W,H),interpolation=cv2.INTER_LINEAR); gray=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
 windows={'leftEye':(12,8,50,46),'rightEye':(66,8,50,46),'mouth':(23,48,82,36)}; out={}
 for k,(x,y,w,h) in windows.items():
  g=gray[y:y+h,x:x+w];bg=float(np.percentile(g,75));thr=max(8,bg-45)
  mask=(g<thr).astype('uint8')
  n,labels,stats,cents=cv2.connectedComponentsWithStats(mask)
  rows=[]
  for i in range(1,n):
   rx,ry,rw,rh,N=map(int,stats[i])
   if N<3 or N>.24*w*h or rx<=0 or ry<=0 or rx+rw>=w or ry+rh>=h:continue
   rows.append((N,rx,ry,rw,rh))
  rows.sort(reverse=True)
  if not rows:
   out[k]={'decision':'abstain','reason':'no isolated contrast'};continue
  N,rx,ry,rw,rh=rows[0]
  if len(rows)>1 and rows[1][0]>=.6*N:out[k]={'decision':'abstain','reason':'competing components'};continue
  out[k]={'decision':'geometry','bbox':[round((x+rx)/W,4),round((y+ry)/H,4),round(rw/W,4),round(rh/H,4)],'aspect':round(rw/rh,3),'ink':int(N)}
 return out


def analyze(frame, *, confirmed=False, subject=None):
    if confirmed is not True or subject != 'fictional-screen-only':
        raise ValueError('Explicit fictional-screen scope required')
    if not isinstance(frame,np.ndarray) or frame.dtype!=np.uint8 or frame.ndim!=3 or frame.shape[2]!=3 or min(frame.shape[:2])<16 or max(frame.shape[:2])>512:
        raise ValueError('Use local bounded BGR image')
    return propose(frame)

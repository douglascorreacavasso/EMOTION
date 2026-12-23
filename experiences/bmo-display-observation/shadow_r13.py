"""R13 optional CPU shadow proposal. Calibration images remain private; no pretrained model."""
import cv2,numpy as np, math
cv2.setNumThreads(1)
def iou(a,b):
 if a is None or b is None:return 0.
 x,y,w,h=a;X,Y,W,H=b;z=max(0,min(x+w,X+W)-max(x,X))*max(0,min(y+h,Y+H)-max(y,Y))
 return z/(w*h+W*H-z) if z else 0.
def edge(im):
 g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);g=cv2.GaussianBlur(g,(3,3),0)
 gx=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3);gy=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)
 return cv2.magnitude(gx,gy)
def templates(rows):
 out=[]
 for im,box,label in rows:
  x,y,w,h=box;H,W=im.shape[:2];pad=max(3,round(.30*min(w,h)));x0,y0=max(0,x-pad),max(0,y-pad);x1,y1=min(W,x+w+pad),min(H,y+h+pad)
  # reject clipped calibration patches and insufficient native detail
  if min(w,h)<14 or min(x-x0,y-y0,x1-x-w,y1-y-h)<pad:continue
  p=im[y0:y1,x0:x1].copy()
  if np.std(edge(p))<18:continue
  out.append({'label':label,'patch':p,'relative':[(x-x0)/(x1-x0),(y-y0)/(y1-y0),w/(x1-x0),h/(y1-y0)]})
 return out
def search(im,bank,scales=(.45,.60,.80,1.,1.25,1.60,2.0,2.6)):
 g=edge(im);H,W=g.shape;results=[]
 for tpl in bank:
  p=tpl['patch'];ph,pw=p.shape[:2];rel=tpl['relative']
  # Scale is normalized by source viewport, bounded by pixels; no dependence on validation labels.
  for s in scales:
   w,h=round(pw*s),round(ph*s)
   if min(w,h)<15 or w>=W or h>=H or w*h>.75*W*H:continue
   proto=edge(cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_LINEAR))
   if np.std(proto)<12:continue
   m=cv2.matchTemplate(g,proto,cv2.TM_CCOEFF_NORMED)
   for _ in range(2):
    _,val,_,(x,y)=cv2.minMaxLoc(m)
    if not math.isfinite(val) or val<.35:break
    bx=[int(round(x+rel[0]*w)),int(round(y+rel[1]*h)),max(1,round(rel[2]*w)),max(1,round(rel[3]*h))]
    results.append({'score':float(val),'box':bx,'template':tpl['label']})
    ax=max(0,x-w//2);ay=max(0,y-h//2);bx1=min(m.shape[1],x+w//2+1);by1=min(m.shape[0],y+h//2+1);m[ay:by1,ax:bx1]=-1
 return sorted(results,key=lambda r:-r['score'])
def detector(im,bank,r3,r4,*,confirmed=False,subject=None):
 if confirmed is not True or subject!='fictional-screen-only':raise ValueError('explicit local fictional-screen scope required')
 if not isinstance(im,np.ndarray) or im.dtype!=np.uint8 or im.ndim!=3 or im.shape[2]!=3 or max(im.shape[:2])>512:raise ValueError('bounded BGR image')
 # No acceptance by correlation alone. R3/R4 independent proposals or color/edge + calibration template corroboration.
 a=r3(im);b=r4(im,confirmed=True,subject=subject)
 ta=a.get('box') if a.get('decision')=='candidate' else None
 tb=b.get('box') if b.get('decision')=='candidate' else None
 if ta and tb and iou(ta,tb)>=.50:
  return {'decision':'candidate','box':tb,'meta':b.get('meta',{}),'body':b.get('body'),'reason':'R3 and R4 agree'}
 ts=search(im,bank)
 if not ts:return {'decision':'abstain','reason':'no template peak'}
 t=ts[0];other=max([r['score'] for r in ts[1:] if iou(r['box'],t['box'])<.30] or [-1])
 if t['score']<.62 or t['score']-other<.08:
  return {'decision':'abstain','reason':'weak or ambiguous context match','score':t['score']}
 # Anchor candidate from independent contour detector even if that detector abstained on its own gate.
 cands=[(tb,b,'R4'),(ta,a,'R3'),(b.get('top'),b,'R4 top'),(a.get('top'),a,'R3 top')]
 for bx,res,label in cands:
  if not bx or iou(bx,t['box'])<.55:continue
  meta=res.get('meta') or {}
  if meta.get('n',0)<2 or float(meta.get('exterior',0))<.45:continue
  return {'decision':'candidate','box':bx,'meta':meta,'body':res.get('body') if res.get('decision')=='candidate' else None,'reason':'template plus '+label,'score':t['score']}
 return {'decision':'abstain','reason':'no independent contour/parts corroboration','score':t['score']}


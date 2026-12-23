
import cv2, numpy as np, math
cv2.setNumThreads(1)
def iou(a,b):
 if a is None or b is None:return 0.
 x,y,w,h=map(float,a);X,Y,W,H=map(float,b); z=max(0,min(x+w,X+W)-max(x,X))*max(0,min(y+h,Y+H)-max(y,Y))
 return z/(w*h+W*H-z) if z else 0.
def area(a):return a[2]*a[3]
def inside(a,b):return a[0]>=b[0] and a[1]>=b[1] and a[0]+a[2]<=b[0]+b[2] and a[1]+a[3]<=b[1]+b[3]
def components(im):
 # Rectified-independent geometry; candidates require isolated contrast and actual spatial relationships.
 # Native resolution first; tiny features become an explicit abstention, not invented by upscaling.
 w,h=im.shape[1],im.shape[0];g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);out={}
 bg=float(np.percentile(g,75)); contrast=max(20,bg*.20); mask=(g<bg-contrast).astype('uint8')
 n,_,stats,cent=cv2.connectedComponentsWithStats(mask)
 for role,(xa,ya,xb,yb) in {'leftEye':(.08,.10,.48,.62),'rightEye':(.52,.10,.92,.62),'mouth':(.16,.50,.84,.90)}.items():
  cand=[]
  for i in range(1,n):
   x,y,W,H,N=map(int,stats[i]);cx,cy=cent[i]
   if N<2 or N>.07*w*h or x<=0 or y<=0 or x+W>=w or y+H>=h:continue
   if not xa<cx/w<xb or not ya<cy/h<yb:continue
   if W/w>.50 or H/h>.39:continue
   if min(W,H)<1:continue
   # Favor coherent local components, not a merged outline.
   sc=(N/(W*H))*(1-min(1,abs(cx/w-(xa+xb)/2)*2))*min(1,N/4)
   cand.append((float(sc),(x,y,W,H,N),cx,cy))
  cand.sort(reverse=True)
  if not cand or (len(cand)>1 and cand[1][0]>.88*cand[0][0] and cand[1][1][4]>=.6*cand[0][1][4]):
   out[role]={'decision':'abstain','reason':'insufficient_or_competing'};continue
  _,(x,y,W,H,N),cx,cy=cand[0]
  out[role]={'decision':'geometry','bbox':[x/w,y/h,W/w,H/h],'ink':N,'aspect':W/H,'center':[cx/w,cy/h]}
 # Do not imply actual semantic eyes when spatial relation fails: suppress candidate components.
 l,r,m=[out[k] for k in ('leftEye','rightEye','mouth')]
 if l['decision']==r['decision']=='geometry' and abs(l['center'][1]-r['center'][1])>.25:
  out['leftEye']=out['rightEye']={'decision':'abstain','reason':'inconsistent_eye_row'}
 if m['decision']=='geometry':
  es=[out[k]['center'][1] for k in ('leftEye','rightEye') if out[k]['decision']=='geometry']
  if es and m['center'][1]<max(es)+.04:out['mouth']={'decision':'abstain','reason':'inconsistent_vertical_order'}
 return out
def rect_props(frame,box,contour,kind,HSV,gray,teal,edge):
 x,y,w,h=box;H,W=gray.shape
 if min(w,h)<8 or w*h<88 or w*h>.65*H*W or not .52<=w/h<=2.8:return None
 # Color-independent proposal validation by shape, border contrast and internal facial component geometry.
 ca=abs(cv2.contourArea(contour));fill=ca/(w*h);per=max(1,cv2.arcLength(contour,True))
 if fill<.46:return None
 approx=cv2.approxPolyDP(contour,max(1,.045*per),True); verts=len(approx)
 if not 4<=verts<=9:return None
 d=max(1,round(min(w,h)*.12));x0=max(0,x-d);y0=max(0,y-d);x1=min(W,x+w+d);y1=min(H,y+h+d)
 ring=np.ones((y1-y0,x1-x0),bool);ring[y-y0:y+h-y0,x-x0:x+w-x0]=False
 if ring.sum()==0:return None
 exterior=float(teal[y0:y1,x0:x1][ring].mean());inner=float(teal[y:y+h,x:x+w].mean());gap=max(0,exterior-inner)
 roi=frame[y:y+h,x:x+w]; f=components(roi);n=sum(z['decision']=='geometry' for z in f.values())
 lum=float(np.median(gray[y:y+h,x:x+w])); ringlum=float(np.median(gray[y0:y1,x0:x1][ring])); diff=lum-ringlum
 hvsv=HSV[y:y+h,x:x+w].reshape(-1,3); sat=float(np.median(hvsv[:,1])); hue=float(np.median(hvsv[:,0]));val=float(np.median(hvsv[:,2]))
 # Boundary evidence from natural gradients along each rectangle side. Rounded corners avoided.
 q=max(1,round(min(w,h)*.12))
 bands=[edge[max(0,y-1):min(H,y+2),x+q:x+w-q],edge[max(0,y+h-2):min(H,y+h+1),x+q:x+w-q],edge[y+q:y+h-q,max(0,x-1):min(W,x+2)],edge[y+q:y+h-q,max(0,x+w-2):min(W,x+w+1)]]
 edge_support=float(np.mean([np.max(v,axis=0 if k<2 else 1).mean()/255 if v.size else 0 for k,v in enumerate(bands)]))
 color_ok=40<=hue<=112 and sat<=150 and val>=65
 quality=.22*min(1.,fill)+.20*exterior+.11*gap+.10*min(1,max(0,diff)/55)+.14*edge_support+.20*n/3+.03*float(color_ok)
 return quality,{'fill':float(fill),'exterior':exterior,'gap':gap,'components':f,'n':n,'edge':edge_support,'contrast':diff,'color_ok':color_ok,'proposal':kind}
def propose(frame, anchor=None):
 H,W=frame.shape[:2];HSV=cv2.cvtColor(frame,cv2.COLOR_BGR2HSV);h,s,v=cv2.split(HSV);g=cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY)
 # Distinct contour proposals: adaptive chroma and achromatic edge topology. Color is an independent cue, not sole detector.
 teal=((h>=48)&(h<=115)&(s>=60)&(v>=28)).astype('uint8')
 edge=cv2.Canny(g,24,70)
 masks={
 'mint-narrow':(((h>=40)&(h<=105)&(s>=10)&(s<=78)&(v>=110))).astype('uint8')*255,
 'mint-broad':(((h>=35)&(h<=113)&(s>=4)&(s<=145)&(v>=60))).astype('uint8')*255,
 'luminance':cv2.adaptiveThreshold(g,255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY,31,-8),
 'edge':edge
 }
 records=[]
 for kind,mask in masks.items():
  if kind!='edge':mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
  ct,_=cv2.findContours(mask,cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
  ct=sorted(ct,key=cv2.contourArea,reverse=True)[:200]
  for c in ct:
   bx=cv2.boundingRect(c)
   if anchor is not None and not inside(bx,anchor):continue
   x,y,w,k=bx
   if min(w,k)<8:continue
   result=rect_props(frame,bx,c,kind,HSV,g,teal,edge)
   if result is None:continue
   score,meta=result
   if meta['n']<1 or meta['exterior']<.32 or meta['gap']<.07 or meta['contrast']<5 or not meta['color_ok']:continue
   if meta['n']==1 and (meta['exterior']<.68 or meta['edge']<.34 or min(w,k)<16):continue
   records.append((score,bx,meta))
 records.sort(key=lambda a:-a[0])
 # Suppress near-duplicates (not competing independent proposals).
 uniq=[]
 for r in records:
  if not any(iou(r[1],p[1])>.50 for p in uniq):uniq.append(r)
 if not uniq:return {'decision':'abstain','reason':'no corroborated geometry','top':None}
 sc,box,m=uniq[0]; margin=sc-(uniq[1][0] if len(uniq)>1 else 0)
 if sc<.61 or margin<.045:return {'decision':'abstain','reason':'weak or competing geometry','top':box,'score':sc,'margin':margin,'meta':m}
 # Exterior connected body proposal, conservative: only a surrounding component whose enclosure and size are independently valid.
 t=cv2.morphologyEx(teal,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); t[box[1]:box[1]+box[3],box[0]:box[0]+box[2]]=1
 cc,_=cv2.findContours(t,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
 bdy=None; body_score=0.
 for c in cc:
  rb=cv2.boundingRect(c); x,y,w,h=rb;rat=area(rb)/area(box)
  if not inside(box,rb) or not 1.3<=rat<=7.0 or x==0 or y==0 or x+w==W or y+h==H or not .45<=w/h<=2.1:continue
  fill=cv2.contourArea(c)/area(rb)
  scb=float(fill*min(1.,m['exterior']/.7))
  if scb>.55 and scb>body_score:bdy=rb;body_score=scb
 return {'decision':'candidate','box':box,'top':box,'score':sc,'margin':margin,'meta':m,'body':{'decision':'candidate','box':bdy,'score':body_score} if bdy else {'decision':'abstain','reason':'unverified body bounds'}}
def analyze(frame,*,confirmed=False,subject=None,anchor=None):
 if confirmed is not True or subject!='fictional-screen-only':raise ValueError('Explicit fictional-screen scope required')
 if not isinstance(frame,np.ndarray) or frame.dtype!=np.uint8 or frame.ndim!=3 or frame.shape[2]!=3 or min(frame.shape[:2])<16 or max(frame.shape[:2])>512:raise ValueError('bounded BGR')
 if anchor is not None and (len(anchor)!=4 or not all(isinstance(v,int) for v in anchor) or min(anchor[2:])<8 or not inside(anchor,(0,0,frame.shape[1],frame.shape[0]))):raise ValueError('Invalid anchor')
 return propose(frame,anchor)



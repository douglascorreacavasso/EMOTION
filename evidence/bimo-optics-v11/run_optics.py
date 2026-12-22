"""Offline execution of official geometry engines on a synthetic LCD reading fixture.
No human media, sensors, identity, or control hardware. Vendor checkout and Q4 files remain external.
"""
import argparse, hashlib, json, os, pathlib, subprocess, sys, time, traceback
import numpy as np
import cv2
from PIL import Image

P=pathlib.Path
a=argparse.ArgumentParser()
a.add_argument('--vendor',required=True);a.add_argument('--models');a.add_argument('--out',required=True)
args=a.parse_args()
V=P(args.vendor).resolve(); out=P(args.out).resolve();out.mkdir(parents=True,exist_ok=True)
VV='VOTRA-Vis-o-ptica-Tridimensional-em-Rob-s-e-Ambientes'
REVS={'OTA':'55d09ce06ac8b84c5ff1eaeee28d326f32bd8bb6','OCROTA':'d89f0a78c65aad33ceed3054f2d62455075527cb',VV:'5a1c63cbbf2fe4b25b40fe43277d0f1427247d53'}
PINS={'OTA':{'ota/pose3d.py':'0747f65f541888673007bace8f3097fd277cdad4','ota/visao3d.py':'d11ef5f48809f786858db5e317e92ba3dec92a1b','ota/cena3d.py':'7935e3bbb88ab818dd68058b362689a528f826a2'},
  'OCROTA':{'programa/motores/contour_observation.py':'d542df56d81f4b4c1631435e97e559b55e349e43','programa/motores/contour_v13.py':'f423309ccac64aa6d2719afe74e1c77a523a67e3'},
  VV:{'votra/depth_q4.py':'55622296a413ffe901b2c5811b5c70920b9eaa9e','votra/grafo3d.py':'fde4dae4b2ffff52660c384c76cf586f94a9d618','votra/visao3d.py':'d11ef5f48809f786858db5e317e92ba3dec92a1b'}}
def sha(raw):return hashlib.sha256(raw).hexdigest()
def blob(raw):return hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()
sources={}
for name,rev in REVS.items():
    root=V/name
    hd=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
    if hd!=rev:raise RuntimeError(f'Versão incorreta {name}')
    sources[name]={'commit':rev,'files':{}}
    for path,b in PINS[name].items():
        raw=(root/path).read_bytes()
        if blob(raw)!=b:raise RuntimeError(f'Blob incompatível: {name}/{path}')
        sources[name]['files'][path]={'git_blob':b,'sha256':sha(raw)}
sys.path[:0]=[str(V/'OTA'),str(V/VV),str(V/'OCROTA'/'programa'/'motores')]
from ota.pose3d import estimate_pose
from ota.cena3d import Camera
from contour_observation import observe_shape
from contour_v13 import track_ellipse
from votra.grafo3d import build_graph
from votra.depth_q4 import RelativeDepthQ4, MODEL_REPO, MODEL_REVISION, FILES
cv2.setNumThreads(1);cv2.setRNGSeed(4181)

W,H=336,252
Y,X=np.ogrid[:H,:W]
REGIONS=['olho-lcd','braco-virtual']
TEMPLATES={'olho-lcd':np.array([60,215,196],float),'braco-virtual':np.array([246,152,63],float)}
def ellipse(c,axes,ang):
    z=np.deg2rad(ang);dx=X-c[0];dy=Y-c[1]
    return ((dx*np.cos(z)+dy*np.sin(z))/axes[0])**2+((-dx*np.sin(z)+dy*np.cos(z))/axes[1])**2<=1
def box(m):
    y,x=np.where(m);return None if not len(x) else [int(x.min()),int(y.min()),int(np.ptp(x))+1,int(np.ptp(y))+1]
def iou(a,b):
    u=np.logical_or(a,b).sum();return float(np.logical_and(a,b).sum()/u) if u else 0.
def center(m):
    ys,xs=np.where(m);return np.array([xs.mean(),ys.mean()]) if len(xs) else None

# Wholly separate render/oracle generator. Exact parametric masks are not read from RGB pixels.
def avatar(i):
    rng=np.random.default_rng(2300+i)
    bg=np.array([19,26,40],float)
    im=np.empty((H,W,3),float);im[:]=bg
    im+=((Y.astype(float)/H)*12)[:,:,None]
    pan=int(10*np.sin(.43*i)); nod=int(6*np.cos(i*.53))
    cv2.ellipse(im,(154+pan,132+nod),(105,88),0,0,360,(27,49,52),-1)
    cv2.rectangle(im,(80+pan,53+nod),(224+pan,121+nod),(11,26,31),-1)
    cv2.ellipse(im,(177+pan,85+nod),(20,6),0,0,360,(34,102,91),-1)
    cv2.line(im,(115+pan,113+nod),(169+pan,113+nod),(54,118,98),2)
    angle=int(18*np.sin(i*.46))
    c1=(119+pan+int(3*np.sin(i*.29)),86+nod)
    c2=(251+pan+int(10*np.sin(i*.36)),159+int(17*np.cos(i*.45)))
    eye_axes=(21,9+int(3*np.sin(i*.49)))
    arm_axes=(24,12+int(2*np.sin(i*.43)))
    # Independent author-selected visibility challenges with no skin, bodies or faces.
    occluded={'olho-lcd':i in (6,12,17,22),'braco-virtual':i in (9,15,19,23)}
    dim={'olho-lcd':i in (11,21),'braco-virtual':i in (7,16)}
    truths={}
    for name,c,ax,ang in ((REGIONS[0],c1,eye_axes,0),(REGIONS[1],c2,arm_axes,angle)):
        shape=ellipse(c,ax,ang)
        col=TEMPLATES[name]*(.69+.27*(1+np.sin(i*.45+len(name)))/2)
        if dim[name]:col=np.array([30,48,51]) if name==REGIONS[0] else np.array([35,46,53])
        im[shape]=col+((X[0]/W)*12)[np.where(shape)[1],None]
        screen=(abs(X-c[0])<=int(ax[0]*1.1))&(abs(Y-c[1])<=int(ax[1]*.8))
        if occluded[name]:im[screen]=[29,50,57]
        visible=shape&~screen if occluded[name] else shape
        # Manual region brackets in the open fixture, never face identification.
        seed_xy=(c[0]+((-1)**i)*2,c[1]+(i%3)-1)
        seed=ellipse(seed_xy,(ax[0]+(1-i%3),ax[1]+(i%2)),ang+(2 if ang else 0))
        truths[name]={'full':shape,'visible':visible,'seed':seed,'roi':(max(0,seed_xy[0]-38),max(0,seed_xy[1]-25),76,50),
                      'occluded':occluded[name],'dim':dim[name]}
    im=np.uint8(np.clip(np.round(im+rng.normal(0,1.4,im.shape)),0,255))
    return im,truths

def strong_chroma(rgb,target):
    # Tight chromaticity distance plus saturation; no hue adaptation using holdout truth.
    q=rgb.astype(np.float32)
    norm=q/(q.sum(axis=2,keepdims=True)+1e-6)
    t=target/target.sum()
    candidate=((np.linalg.norm(norm-t,axis=2)<.115)&((q.max(axis=2)-q.min(axis=2))>=43))
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))
    candidate=cv2.morphologyEx(candidate.astype(np.uint8),cv2.MORPH_CLOSE,k)
    n, lab, stats, _=cv2.connectedComponentsWithStats(candidate,8)
    return np.zeros(candidate.shape,bool) if n==1 else lab==1+np.argmax(stats[1:,4])
def blank_failure(reason):
    return {'decision':'abstain','confidence':0.,'reason':reason,'bbox':None}
def obs_confidence(agree,coverage,edge):
    # Technical support [0,1]; not probabilistic/psychological confidence.
    return float(np.clip(.65*agree+.25*min(1,coverage)+.10*min(1,edge/.2),0,1))
def image_note(tag,rgb,metadata):
    dst=rgb.copy()
    for m in metadata:
        if m['bbox']:
            x,y,w,h=(int(round(v*d)) for v,d in zip(m['bbox'],[W,H,W,H]))
            cv2.rectangle(dst,(x,y),(x+w-1,y+h-1),(245,242,130),2)
    Image.fromarray(dst).save(out/f'{tag}.png')
def benchmark_contours():
    traces=[];observations=[];cal=[]
    for i in range(24):
        rgb,t=avatar(i);snap=[]
        for name,z in t.items():
            x,y,w,h=z['roi'];crop=rgb[y:y+h,x:x+w];seed=z['seed'][y:y+h,x:x+w];target=z['visible'][y:y+h,x:x+w]
            mask=strong_chroma(crop,TEMPLATES[name]);count=int(mask.sum());coverage=count/max(1,seed.sum())
            base_accept=bool(.60<=coverage<=1.55)
            e={}
            if i>=6:
                try:
                    result=observe_shape(crop)
                    native=np.asarray(result['mask'],bool)
                    e={'segmentation':result['segmentation'],'prior_kind':result['depth_kind'],'native_area_px':int(native.sum())}
                    change=abs(float(native.sum())/max(1,seed.sum())-1)
                    agree=iou(native,mask); contrast=float(np.mean(np.std(crop[mask],axis=0))) if count else 0.
                    nscore=obs_confidence(agree,coverage,contrast)
                    near_boundary=bool(native[0].any() or native[-1].any() or native[:,0].any() or native[:,-1].any())
                    ok=bool(.62<=coverage<=1.55 and agree>=.68 and change<=.48 and not near_boundary)
                    if ok:
                        x0,y0,ww,hh=box(native)
                        observation={'decision':'accept','confidence':round(nscore,5),'reason':'visible','bbox':[round((x+x0)/W,6),round((y+y0)/H,6),round(ww/W,6),round(hh/H,6)]}
                    else:observation=blank_failure('occlusion' if .18<=coverage<.62 else 'low_contrast' if coverage<.18 else 'insufficient_evidence')
                    e.update({'native_iou':round(iou(native,target),6),'agreement':round(agree,6),
                              'native_centroid_error_px':round(float(np.linalg.norm(center(native)-center(target))),6) if center(native) is not None and center(target) is not None else None})
                except (ValueError,cv2.error) as ex:
                    e={'native_error':str(ex).splitlines()[0][:100]}
                    observation=blank_failure('occlusion' if .18<=coverage<.62 else 'low_contrast' if coverage<.18 else 'insufficient_evidence')
                try:
                    alt=track_ellipse(crop,seed,radius=4)
                    e['native_ellipse_used']=bool(alt['accepted']);e['native_ellipse_iou']=round(iou(alt['mask'],target),6)
                except (ValueError,cv2.error,IndexError) as ex:
                    e['ellipse_error']=str(ex).splitlines()[0][:100]
                msg={'frame':i,'timeMs':120*i,'region':name,'engine':'OCROTA','occluded':observation['reason']=='occlusion',**observation}
                observations.append(msg);snap.append(msg)
                traces.append({'frame':i,'region':name,'oracle_occluded':z['occluded'],'oracle_low_contrast':z['dim'],
                               'manual_seed_iou':round(iou(seed,target),6),'chroma_baseline_iou':round(iou(mask,target),6),
                               'chroma_baseline_accept':base_accept,'decision':observation['decision'],
                               'supported_color_area_frac':round(float(coverage),6),**e})
            else:cal.append({'frame':i,'region':name,'color_area_fraction':round(float(coverage),6),'manual_region':list(z['roi'])})
        if i in (8,12,18):image_note(f'fixture-bimo-frame-{i:02}',rgb,snap)
    good=[x for x in traces if not (x['oracle_occluded'] or x['oracle_low_contrast'])]
    accepted=[x for x in good if x['decision']=='accept']
    oc=[x for x in traces if x['oracle_occluded']]
    lc=[x for x in traces if x['oracle_low_contrast']]
    mean=lambda rows,k:round(float(np.mean([r[k] for r in rows if r.get(k) is not None])),6) if any(r.get(k) is not None for r in rows) else None
    return observations,{'reserved_frames':18,'calibration_manual_frames':6,'regions':2,'visible':len(good),
      'visible_accepted':len(accepted),'mean_iou_accepted_ocrota':mean(accepted,'native_iou'),
      'mean_iou_same_accepted_chroma':mean(accepted,'chroma_baseline_iou'),'mean_iou_same_accepted_manual':mean(accepted,'manual_seed_iou'),
      'mean_centroid_px_on_accept':mean(accepted,'native_centroid_error_px'),
      'native_ellipse_accepts':sum(x.get('native_ellipse_used',False) for x in traces),
      'occlusion_truth':len(oc),'occlusion_abstained':sum(x['decision']=='abstain' for x in oc),
      'weak_contrast_truth':len(lc),'weak_contrast_abstained':sum(x['decision']=='abstain' for x in lc),
      'chroma_false_accept_occlusion':sum(x['chroma_baseline_accept'] for x in oc),
      'detail':traces,'calibration':cal}, traces

def painted_texture(i):
    rng=np.random.default_rng(778+i)
    img=np.full((H,W,3),42+14*i,dtype=np.uint8)
    for k in range(440):
        x,y=map(int,rng.integers([0,0],[W,H]));br=int(rng.integers(72,240));r=int(rng.integers(1,5))
        cv2.circle(img,(x,y),r,(br,max(10,br-13),min(255,br+9)),-1)
    return img
FX=296.
cam=Camera(FX,FX,W/2,H/2)
def calibrated_scene(dx):
    # Static, authored virtual camera translation. No living subject and no actual distances.
    layers=np.full((H,W,3),23,dtype=np.uint8);depth=np.full((H,W),3.2,dtype='float32')
    for i,(left,top,width,height,z) in enumerate([(12,12,W-22,H-22,2.8),(26,25,103,177,1.65),(193,54,110,164,2.2),(125,33,52,72,1.3)]):
        texture=painted_texture(i);m=np.zeros((H,W),np.uint8);m[top:top+height,left:left+width]=1
        transform=np.float32([[1,0,-FX*dx/z],[0,1,0]])
        m=cv2.warpAffine(m,transform,(W,H),flags=cv2.INTER_NEAREST)>0
        patch=cv2.warpAffine(texture,transform,(W,H),flags=cv2.INTER_LINEAR)
        layers[m]=patch[m];depth[m]=z
    return layers,depth
def benchmark_ota():
    ref,z=calibrated_scene(0); rows=[]
    for dx in (-.084,-.045,-.024,.033,.065,.097,.122):
        test,_=calibrated_scene(dx)
        v=estimate_pose(ref,z,test,cam,cam,min_inliers=20)
        gray=lambda q:cv2.cvtColor(q,cv2.COLOR_RGB2GRAY).astype('float32')
        shift,response=cv2.phaseCorrelate(gray(ref),gray(test))
        baseline=float(-shift[0]*float(np.median(z))/FX)
        ga,gb=gray(ref).astype(np.uint8),gray(test).astype(np.uint8)
        p0=cv2.goodFeaturesToTrack(ga,maxCorners=600,qualityLevel=.012,minDistance=8,blockSize=7)
        p1,fs,_=cv2.calcOpticalFlowPyrLK(ga,gb,p0,None,winSize=(21,21),maxLevel=3)
        p2,bs,_=cv2.calcOpticalFlowPyrLK(gb,ga,p1,None,winSize=(21,21),maxLevel=3)
        valid=(fs.ravel()>0)&(bs.ravel()>0)&(np.linalg.norm((p2-p0).reshape(-1,2),axis=1)<.65)
        points=p0.reshape(-1,2)[valid];follow=p1.reshape(-1,2)[valid];flow=[]
        for (u,w_),uv in zip(points,follow):
            x,y=int(round(u)),int(round(w_))
            if not (2<=x<W-2 and 2<=y<H-2):continue
            local=z[y-2:y+3,x-2:x+3]
            if np.ptp(local)>.05 or abs(uv[1]-w_)>1.0:continue
            flow.append(-(uv[0]-u)*float(z[y,x])/FX)
        depth_lk=float(np.median(flow)) if len(flow)>=20 else None
        row={'depth_lk':depth_lk,'depth_lk_tracks':len(flow),'depth_lk_error_abs':abs(depth_lk-dx) if depth_lk is not None else None,'truth_virtual_x':dx,'reason':v['reason'],'accepted':bool(v['accepted']),'matches':int(v['matches']),'inliers':int(v['inliers']),'phase_corr_x':baseline,'phase_error_abs':abs(baseline-dx)}
        if v['accepted']:row.update(ota_x=float(v['reference_from_current'][0,3]),ota_error_abs=abs(float(v['reference_from_current'][0,3])-dx),heldout_support=float(v['heldout_support']),heldout_median_px=float(v['heldout_median_px']))
        rows.append(row)
    none=np.full((H,W,3),50,dtype=np.uint8)
    rej1=estimate_pose(ref,z,none,cam,cam)
    rej2=estimate_pose(ref,np.full_like(z,np.nan),ref,cam,cam)
    accepted=[q for q in rows if q['accepted']]
    Image.fromarray(ref).save(out/'fixture-camera-calibrada.png')
    return {'camera_pose_not_joint_pose':True,'known_virtual_depth':True,'reprojected_cases':len(rows),'accepted':len(accepted),
            'native_mae':float(np.mean([q['ota_error_abs'] for q in accepted])) if accepted else None,
            'baseline_same_mae':float(np.mean([q['phase_error_abs'] for q in accepted])) if accepted else None,'baseline_depth_lk_same_mae':float(np.mean([q['depth_lk_error_abs'] for q in accepted if q['depth_lk_error_abs'] is not None])) if any(q['depth_lk_error_abs'] is not None for q in accepted) else None,
            'negative_uniform':rej1['reason'],'negative_missing_depth':rej2['reason'],'detail':rows}

def benchmark_votra():
    # Native graph fed the oracle's geometric metadata, not monocular pixel scores.
    relations=[]
    for i,(delta,overlap,covered) in enumerate([(.65,False,True),(.65,True,True),(.014,True,True),(.65,True,False)]):
        reg=[]
        for j,(x,z) in enumerate([(58,1.1),((72 if overlap else 171),1.1+delta)]):
            reg.append({'bbox_px':[x,65,70,53],'depth_coverage':(1. if covered or j==0 else .15),
                        'center_xyz_m':[j*.4,0,z], 'depth_p10_m':z-.01,'depth_p90_m':z+.01})
        graph=build_graph({'source':'camera','mode':'metric_calibrated','regions':reg})
        found={e['relation'] for e in graph['edges']}
        predicted=('nearer_to_camera' in found,'possible_occlusion' in found)
        expected=(bool(covered and delta>.05),bool(covered and overlap and delta>.05))
        assert predicted==expected,(predicted,expected)
        relations.append({'case':i,'ground_truth_depth_virtual':True,'metadata_only':True,'expected':list(expected),'observed':list(predicted)})
    q4={'executed':False,'version':MODEL_REVISION,'mode':'relative_inverse_depth_unitless','weights':FILES,'model_public_id':MODEL_REPO}
    if args.models:
        try:
            model=RelativeDepthQ4(args.models)
            cases=[]
            for i in (6,8,9,10,13,14,18,20): 
                # A virtual studio picture with two overlapping-free colored props on an inclined backdrop.
                s=np.empty((H,W,3),dtype=np.uint8)
                s[:]=np.uint8(np.clip(np.rint(28+np.arange(H)[:,None,None]*.23+np.arange(3)[None,None,:]*7),0,255))
                cv2.line(s,(0,196),(335,196),(121,128,133),2)
                near_left=i%3!=0
                areas=[]
                for j,(cx,cy) in enumerate([(109,147),(234,102)]):
                    nearer=(j==0)==near_left
                    r=(33 if nearer else 20)+(i%5-2)*(5 if j==0 else -5)
                    irect=ellipse((cx,cy),(r+14,r),0)
                    shadow=ellipse((cx+18,cy+22),(r+12,r//2+6),0);s[shadow]=[39,39,47]
                    s[irect]=[24,171,176] if j==0 else [218,134,50]
                    cv2.circle(s,(cx-8,cy-8),6,(225,240,230) if j==0 else (255,222,155),-1)
                    areas.append(irect)
                start=time.perf_counter(); pred=model.predict(np.ascontiguousarray(s));ms=(time.perf_counter()-start)*1000
                assert pred.shape==(H,W) and np.isfinite(pred).all()
                med=[float(np.median(pred[m])) for m in areas]
                native=int(np.argmax(med))== (0 if near_left else 1)
                baseline=int(np.argmax([m.sum() for m in areas]))== (0 if near_left else 1)
                denom=float(np.percentile(pred,90)-np.percentile(pred,10))
                sufficient=abs(med[0]-med[1])>=.12*max(1e-6,denom)
                cases.append({'frame':i,'oracle_near_index':0 if near_left else 1,'median_relative':med,
                    'native_order_correct':bool(native),'area_baseline_correct':bool(baseline),'supported_order':bool(sufficient),'latency_ms':round(ms,1)})
                if i==13: Image.fromarray(s).save(out/'fixture-votra-perspectiva.png')
            supported=[r for r in cases if r['supported_order']]
            q4.update(executed=True,rank_cases=len(cases),rank_correct_all=sum(r['native_order_correct'] for r in cases),
              rank_baseline_all=sum(r['area_baseline_correct'] for r in cases),coverage=len(supported),
              rank_correct_supported=sum(r['native_order_correct'] for r in supported),
              rank_baseline_supported=sum(r['area_baseline_correct'] for r in supported),detail=cases)
        except (ValueError, OSError, ImportError, RuntimeError) as ex:
            q4.update(failure_type=type(ex).__name__,reason=str(ex)[:250])
    else:q4.update(reason='artefato oficial Q4 ausente; grafo de relações testado, sem inferir profundidade monocular')
    return {'native_graph_checks':len(relations),'native_graph_results':relations,'q4':q4}

obs,oc,_=benchmark_contours();ot=benchmark_ota();vo=benchmark_votra()
vpath='votra/depth_q4.py' if vo['q4']['executed'] else 'votra/grafo3d.py'
body={'runId':'bimo-optica-sintetica-2300','subject':'bimo_fictional','fixture':'synthetic-geometric-avatar','engines':[
 {'id':'OTA','commit':REVS['OTA'],'blob':PINS['OTA']['ota/pose3d.py'],'executed':True,'mode':'rgbd-calibrated'},
 {'id':'OCROTA','commit':REVS['OCROTA'],'blob':PINS['OCROTA']['programa/motores/contour_observation.py'],'executed':True,'mode':'silhouette'},
 {'id':'VOTRA','commit':REVS[VV],'blob':PINS[VV][vpath],'executed':True,'mode':'relative-mono' if vo['q4']['executed'] else 'spatial-graph'}],
 'observations':obs}
inner=json.dumps(body,ensure_ascii=False,separators=(',',':'),allow_nan=False)
env={'schema':'emotion.optical-evidence.v1','bodyJson':inner,'sha256':sha(inner.encode())}
(out/'observacoes-bimo.json').write_text(json.dumps(env,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
try:
 import onnxruntime
 onnx=onnxruntime.__version__
except ImportError:onnx=None
result={'fixture':'synthetic-geometric-avatar/no-human-input','runner_sha256':sha(P(__file__).read_bytes()),'sources':sources,
 'dependencies':{'python':sys.version.split()[0],'opencv':cv2.__version__,'numpy':np.__version__,'onnxruntime':onnx},
 'proof_body_sha256':env['sha256'],'ocrota':oc,'ota':ot,'votra':vo}
(out/'resultado-optica.json').write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
for k in ('ocrota','ota'):
 print(k, {q:w for q,w in result[k].items() if q not in ('detail','calibration')})
print('votra',vo['native_graph_checks'],{q:w for q,w in vo['q4'].items() if q not in ('detail','weights')})
print('proof',env['sha256'])


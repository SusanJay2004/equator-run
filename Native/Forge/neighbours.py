"""Fit sixteen adult faces to their neutral sheets. Keep the unaltered
source atlases, one UV box per resident. The engine deforms a real surface
with four corrective shapes, independent corneas, lash line and dentition.
"""
import sys
import json
import hashlib
from functools import lru_cache
import numpy as np
from features import make_eye,mask_skin,lashes,teeth
from head import sculpt,finish
from atelier import Rig
from likeness import Track,WORK,OUT,REFERENCE,FIT,HASH

def align():
    import mediapipe as mp
    from mediapipe.tasks.python import vision
    task=WORK.parent/'Library/face_landmarker.task'
    assert hashlib.sha256(task.read_bytes()).hexdigest()==HASH
    options=vision.FaceLandmarkerOptions(base_options=mp.tasks.BaseOptions(
        model_asset_path=str(task)),running_mode=vision.RunningMode.IMAGE,num_faces=1)
    FIT.mkdir(parents=True,exist_ok=True)
    with vision.FaceLandmarker.create_from_options(options) as lm:
        for j in range(4):
            name='Sheet'+str(j)
            asset=REFERENCE/(name+'.png')
            img=mp.Image.create_from_file(str(asset))
            w,h=img.width,img.height
            assert w%2==0 and h%2==0
            surface=img.numpy_view()
            profiles=[]
            for ix in range(4):
                x=(ix%2)*w//2
                y=(ix//2)*h//2
                # Limit detection to one grid cell. No raster output.
                region=mp.Image(image_format=img.image_format,data=np.ascontiguousarray(surface[y:y+h//2,x:x+w//2]))
                result=lm.detect(region)
                if len(result.face_landmarks)!=1:raise RuntimeError((j,ix))
                pix=np.array([[x+p.x*w/2,y+p.y*h/2,p.z*w/2] for p in result.face_landmarks[0]])
                eyes=pix[[468,473],:2]
                mid=eyes.mean(axis=0)
                span=eyes[1,0]-eyes[0,0]
                assert span>w*.088
                # Estimate diffuse pigment from both cheeks to match neck,
                # hands and ears without baking direct light into the rig.
                tones=[]
                for sign in [-1,1]:
                    cx,cy=np.int32(mid+np.array([sign*.564,.347])*span)
                    tones.append(surface[cy-17:cy+17,cx-17:cx+17,:3].reshape(-1,3))
                tint=(np.median(np.vstack(tones),axis=0)/255.)**2.2
                profiles.append(dict(pix=pix.round(4).tolist(),tint=tint.round(5).tolist()))
                print(name,ix,'IPD %.1fpx'%span,tint.round(3))
            info=dict(size=[w,h],profiles=profiles,reference=hashlib.sha256(asset.read_bytes()).hexdigest())
            (FIT/(name+'.json')).write_text(json.dumps(info,separators=(',',':'))+'\n',encoding='utf8')

@lru_cache
def profile(k):
    name='Sheet'+str(k//4)
    info=json.loads((FIT/(name+'.json')).read_text(encoding='utf8'))
    person=info['profiles'][k%4]
    # Matched starting topology, chosen per image from the four base cuts.
    idx=[3,2,1,0,1,0,3,2,1,0,3,0,1,2,3,2][k]
    t=Track(idx,name,dict(size=info['size'],pix=person['pix'],reference=info['reference']))
    t.tint=person['tint']
    t.start=np.array([k%2,k%4//2])*.5
    t.extent=.5
    lists=([133,173,157,158,159,160,161,246,33],[133,155,154,153,145,144,163,7,33],
           [362,398,384,385,386,387,388,466,263],[362,382,381,380,374,373,390,249,263])
    t.lids=[]
    for i,marks in enumerate(lists):
        row=t.pix[marks,:2].copy()
        row[:,1]+=np.sin(np.linspace(0,np.pi,len(marks)))*(.37 if i%2 else -.81)
        t.lids.append(row)
    return t

def fit(tr):
    return sculpt(tr.i,tr)

def build(k):
    t=profile(k)
    h=finish(fit(t),1)
    rig=Rig('Neighbour'+str(k),shapes=h.shapes.keys())
    mask_skin(h,t.i,rig,t)
    for side in range(2):
        curve=make_eye(t.i,rig,h,side,small=True)
        lashes(t.i,rig,h,side,curve,small=True)
    teeth(t.i,rig,h,small=True)
    return rig

def catalogue():
    manifest={}
    for n in range(4):
        p=profile(n*4)
        manifest[p.name]=dict(path=p.ref.as_posix(),mode='portrait',w=int(p.size[0]),h=int(p.size[1]))
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/'neighbours.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')
    data=WORK.parent/'Equator'/'Content'/'IsleData'
    data.mkdir(parents=True,exist_ok=True)
    (data/'Pigments.json').write_text(json.dumps([profile(i).tint for i in range(16)]),encoding='utf8')

if __name__=='__main__':
    if '--align' in sys.argv:align()
    catalogue()
    if '--build' in sys.argv:
        for k in range(16):build(k).save()

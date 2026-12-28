"""Fitting landmarks for our four fictional, unoccluded art references.
Coordinates are millimetres in the existing character rig, front = -Z.
Only the fixed meshes and materials enter the game. No camera input.
"""
from pathlib import Path
from functools import lru_cache
import os
import sys
import hashlib
import json
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
WORK=Path(os.environ.get('EQUATOR_WORK','D:/EquatorStudio/Work'))
REFERENCE=ROOT/'Native/Art/References'
NAMES=('Lan','Hami','Mia','Du')
OUT=WORK/'Cast'
FIT=ROOT/'Native/Art/Fit'
DATE='1'
HASH='64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'

def align():
    import mediapipe as mp
    from mediapipe.tasks.python import vision
    task=WORK.parent/'Library/face_landmarker.task'
    assert hashlib.sha256(task.read_bytes()).hexdigest()==HASH
    options=vision.FaceLandmarkerOptions(base_options=mp.tasks.BaseOptions(
        model_asset_path=str(task)),running_mode=vision.RunningMode.IMAGE,num_faces=1)
    FIT.mkdir(parents=True,exist_ok=True)
    with vision.FaceLandmarker.create_from_options(options) as lm:
        for name in NAMES:
            asset=REFERENCE/(name+'.png')
            img=mp.Image.create_from_file(str(asset))
            result=lm.detect(img)
            if len(result.face_landmarks)!=1: raise ValueError(name)
            W,H=img.width,img.height
            xyz=[[round(p.x*W,4),round(p.y*H,4),round(p.z*W,4)] for p in result.face_landmarks[0]]
            print(name,W,H,len(xyz),xyz[468],xyz[473])
            (FIT/(name+'.json')).write_text(json.dumps(dict(revision=DATE,size=[W,H],pix=xyz,
                reference=hashlib.sha256(asset.read_bytes()).hexdigest()),separators=(',',':'))+'\n',encoding='utf8')

class Track:
    def __init__(self,i,sheet=None,info=None):
        self.i=i
        self.name=sheet or NAMES[i]
        self.ref=REFERENCE/(self.name+'.png')
        if info is None:info=json.loads((FIT/(self.name+'.json')).read_text(encoding='utf8'))
        assert info['reference']==hashlib.sha256(self.ref.read_bytes()).hexdigest()
        self.size=np.array(info['size'])
        self.pix=np.array(info['pix'])
        L,R=self.pix[[468,473],:2]
        self.c=(L+R)*.5
        a=(R-L)/np.linalg.norm(R-L)
        b=np.array([-a[1],a[0]])
        k=(61.7+(i%2)*1.58)/np.linalg.norm(R-L)
        v=-(self.pix[:,:2]-self.c)@np.stack([a,b],1)
        # Reference lens and portrait crops differ. Solve vertical scale
        # independently for a common rig origin at the hair / ear line.
        scale=(106.+3*(i%2))/-v[152,1]
        self.basis=np.stack([a*k,b*scale],1)
        self.inverse=np.linalg.inv(self.basis)
        self.xy=self.mm(self.pix[:,:2])
    def mm(self,p):
        return np.array([0.,113.])-(np.asarray(p)-self.c)@self.basis
    def uv(self,q):
        return (self.c-(np.asarray(q)[...,:2]-[0.,113.])@self.inverse)/self.size

@lru_cache
def track(i):
    return Track(i)

def catalogue():
    OUT.mkdir(parents=True,exist_ok=True)
    info={}
    for i,name in enumerate(NAMES):
        m=track(i)
        info['Visage'+name]={'path':m.ref.as_posix(),'mode':'portrait','w':int(m.size[0]),'h':int(m.size[1])}
    (OUT/'manifest.json').write_text(json.dumps(info,indent=2),encoding='utf8')

if __name__=='__main__':
    if '--align' in sys.argv: align()
    catalogue()

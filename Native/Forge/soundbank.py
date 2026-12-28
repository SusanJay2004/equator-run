"""Render the original nonmusical Equator recordings once, outside the game.
The native mixer never needs a browser, a codec installation or a URL.
"""
from pathlib import Path
import os, struct, subprocess, re
import numpy as np
import imageio_ffmpeg

RATE=48000
ROOT=Path(__file__).resolve().parents[2]
BASE=Path(os.environ['EQUATOR_WORK']).resolve()
OUT=Path(os.environ.get('EQUATOR_CONTENT',str(BASE.parent/'Equator'/'Content')))/'IsleData'/'Foley.eqs'

def read():
    data=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-nostdin',
        '-i',str(ROOT/'assets'/'sg'/'foley.mp3'),'-map','0:a:0','-ar',str(RATE),'-ac','2','-f','f32le','pipe:1'],
        check=True,stdout=subprocess.PIPE).stdout
    take=np.frombuffer(data,'<f4').reshape(-1,2)
    table=(ROOT/'src'/'sg'/'soundCues.ts').read_text(encoding='utf8')
    entries=re.findall(r'^\s*(\w+):\[([0-9.]+),([0-9.]+),([0-9.]+)\]',table,re.M)
    if len(entries)<48: raise ValueError('missing foley cues')
    for name,a,b,c in entries:
        start,size,pad=(round(float(x)*RATE) for x in [a,b,c])
        y=take[start+pad:start+size].copy()
        if size-pad!=len(y) or len(y)<2*pad or not len(y): raise ValueError(name)
        if pad:
            # The last frame of the outgoing loop precedes its first sample.
            q=np.linspace(0,np.pi,pad)
            fade=(.5-.5*np.cos(q)).reshape(-1,1)
            y[-pad:]+=fade*(take[start:start+pad]-y[-pad:])
            # The overlap already joins consecutive source frames. Rotate
            # to a quiet, low-slope stereo crossing for voice starts.
            first=y[:1537]
            offset=1+np.argmin(np.sum(first[1:]**2+np.diff(first,axis=0)**2*4,axis=1))
            y=np.roll(y,-offset,axis=0)
        else:
            n=min(160,len(y)//16)
            fade=.5-.5*np.cos(np.linspace(0,np.pi,n))
            y[:n]*=fade[:,None]
            y[-n:]*=fade[::-1,None]
        yield name,y,bool(pad)
    # Mechanical effects from the previous foley desk. Both are periodic.
    t=np.arange(RATE*2)/RATE
    p=2*np.pi*(825*t-353/np.pi*np.sin(np.pi*t))
    y=(.17-.045*np.cos(np.pi*t))*(np.sin(p)+.24*np.sin(2*p)+.165*np.sin(3*p))
    yield 'alarm',np.column_stack([y,y]),True
    t=t[:RATE]
    blade=.5+.5*np.cos(np.pi*46*t)
    w=2*np.pi*t
    y=blade**2*(.385*np.sin(w*92)+.245*np.sin(w*273)+.217*np.sin(w*487))+.146*np.sin(w*49)
    yield 'rotor',np.column_stack([y,y]),True

def build():
    items=list(read())
    seen=set()
    OUT.parent.mkdir(parents=True,exist_ok=True)
    out=OUT.with_suffix('.pending')
    with out.open('wb') as handle:
        handle.write(struct.pack('<4sII',b'EQS6',RATE,len(items)))
        for name,y,loop in items:
            if name in seen or not(1<=len(name)<=15): raise ValueError(name)
            seen.add(name)
            if not np.isfinite(y).all() or np.max(abs(y))<.001: raise ValueError('empty '+name)
            handle.write(struct.pack('<16sII',name.encode('ascii'),len(y),int(loop)))
            handle.write(np.rint(np.clip(y,-1.,1.)*32767.).astype('<i2').tobytes())
            if loop: print(name,len(y),'frames  rms %.1f dB'%(20*np.log10(np.mean(y*y)**.5)))
        handle.flush()
    out.replace(OUT)
    print(len(seen),'cues,',sum(m[2] for m in items),'loops,',OUT.stat().st_size,'bytes')
if __name__=='__main__': build()

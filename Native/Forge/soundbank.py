"""Render the original nonmusical Equator recordings once, outside the game.
The native mixer never needs a browser, a codec installation or a URL.
"""
from pathlib import Path
import os, struct, subprocess, re, sys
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

    # The dry voice master contains two groups of eight three-second takes.
    # Trim only the room before and after each shout, keeping a short attack
    # and the decay. In-game panning and distance are applied at playback.
    calls=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-nostdin',
        '-i',str(ROOT/'assets'/'sg'/'owners.flac'),'-ar',str(RATE),'-ac','1','-f','f32le','pipe:1'],
        check=True,stdout=subprocess.PIPE).stdout
    voices=np.frombuffer(calls,'<f4').reshape(16,3*RATE)
    for j,speech in enumerate(voices):
        live=np.flatnonzero(np.abs(speech)>.0032)
        if len(live)<RATE*.103: raise ValueError('short owner call')
        a=max(0,live[0]-1440)
        b=min(len(speech),live[-1]+4608)
        line=speech[a:b].copy()
        line[:432]*=np.linspace(0,1,432)
        line[-960:]*=np.linspace(1,0,960)
        yield 'owner'+('f' if j>=8 else 'm')+str(j%8),np.column_stack([line,line]),False

def build():
    items=list(read())
    seen=set()
    OUT.parent.mkdir(parents=True,exist_ok=True)
    out=OUT.with_suffix('.pending')
    with out.open('wb') as handle:
        handle.write(struct.pack('<4sII',b'EQS6',RATE,len(items)))
        for name,y,loop in items:
            if name in seen or not re.fullmatch(r'[a-z0-9]{1,15}',name): raise ValueError(name)
            seen.add(name)
            if not np.isfinite(y).all() or np.max(abs(y))<.001: raise ValueError('empty '+name)
            handle.write(struct.pack('<16sII',name.encode('ascii'),len(y),int(loop)))
            handle.write(np.rint(np.clip(y,-1.,1.)*32767.).astype('<i2').tobytes())
            if loop: print(name,len(y),'frames  rms %.1f dB'%(20*np.log10(np.mean(y*y)**.5)))
        handle.flush()
    out.replace(OUT)
    print(len(seen),'cues,',sum(m[2] for m in items),'loops,',OUT.stat().st_size,'bytes')
def articulation():
    """One jaw key every 40 ms, before the actor's per-take pitch offset."""
    alphabet='0123456789abcdefghijklmnopqrstuvwxyz'
    rows=['// Generated from the dry owner takes by soundbank.py --articulation.',
          "import type {OwnerCue} from './ownerCalls'",'', 'export const envelopes={']
    for name,y,_ in read():
        if not name.startswith('owner'): continue
        mono=y[:,0]
        window=RATE//25
        chunks=np.pad(mono,(0,-len(mono)%window)).reshape(-1,window)
        rms=np.mean(chunks.astype(np.float64)**2,axis=1)**.5
        # Compress the loud vowels and leave the pauses fully closed.
        shape=np.clip((rms-.0025)/max(.14,np.quantile(rms,.975)),0.,1.)**.61
        keys=''.join(alphabet[int(k)] for k in np.rint(34*shape))
        rows.append(f" {name}:'{keys}',")
    rows.append('} as const satisfies Record<OwnerCue,string>')
    (ROOT/'src'/'sg'/'ownerEnvelope.ts').write_bytes(('\n'.join(rows)+'\n').encode('utf8'))

if __name__=='__main__':
    if sys.argv[1:]==['--articulation']: articulation()
    elif len(sys.argv)==1: build()
    else: raise SystemExit('Usage: soundbank.py [--articulation]')

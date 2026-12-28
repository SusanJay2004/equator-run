"""Additional expression fields for the four playable adults.

Coordinates are millimetres. The corneas, margins, eyebrows and lashes
inherit the fields before they are sampled on the subdivided surface.
"""
from dataclasses import replace
import numpy as np
from head import ss

def articulate(raw):
    v=raw.v
    x,y,z=v.T
    az=np.abs(x)
    weights=raw.shapes.copy()
    reach=ss(-23.,-79.,z)*ss(1.,19.,y)*ss(196.,159.,y)
    def bell(a,b,w,h,p=2):
        return np.exp(-np.abs((az-a)/w)**p-((y-b)/h)**2)*reach

    def shape(n,dx,dy,dz):
        q=np.stack(np.broadcast_arrays(dx,dy,dz),axis=1)
        q[np.abs(q)<.0003]=0.
        weights[n]=q

    # Outer arch and the fascia above the eyebrow rise together. Ease
    # the inner end off before the glabella to avoid a mirrored lift.
    arch=bell(32.,132.,22.,12.,4)
    forehead=bell(30.,148.,26.,14.)
    eye=bell(31.,112.,15.,8.,4)
    seam=v[520]
    hy=seam[1]
    corner=bell(24.,hy+2.,11.,9.8)
    fleshy=bell(35.,hy+15.,15.,13.)
    pin=bell(29.5,hy+5.5,4.,5.)
    for sign,key in ((-1.,'L'),(1.,'R')):
        one=ss(0.,14.,x*sign)
        shape('Brow'+key,sign*(.57*arch-.128*forehead)*one,
              (3.26*arch+1.08*forehead+.32*eye)*one,(-.39*arch+.17*forehead)*one)
        shape('Dimple'+key,sign*(1.88*corner+.34*fleshy)*one,
              (1.94*corner+1.23*fleshy)*one,(corner*.925+pin*.923-.918*fleshy)*one)

    # Move both dry and wet portions of the lips, preserving the seal.
    cx=x-seam[0]
    lip=np.exp(-np.abs(cx/23.)**4-((y-hy)/11.)**2)*ss(-71.,-98.,z)
    span=bell(22.,hy,12.6,11.)*ss(-70.,-96.,z)
    shape('Pucker',-.139*cx*span-.034*cx*lip,-.042*(y-hy)*lip,-3.12*lip-1.04*span)
    alar=bell(12.,hy+27.,5.62,5.68)*ss(-86.,-104.,z)
    shape('Flare',np.sign(x)*1.18*alar,.842*alar,-.711*alar)

    # A tight lower lid rises from the cheek when squinting. The two
    # directional poses carry the upper margin with the pupil, without
    # dragging the tear duct. Attenuate all three while closing the eye.
    support=bell(33.,102.5,18.,8.)
    low=bell(32.,107.,14.4,5.8,4)
    high=bell(32.,116.,14.8,6.9,4)
    shape('Squint',np.sign(x)*.117*support,1.61*low+.86*support-.84*high,
          -.43*support-.37*low-.074*high)
    shape('LookUp',0.,.923*high+.311*low,.161*high-.1*low)
    shape('LookDown',0.,-1.73*high-.513*low,-.261*high+.152*low)
    return replace(raw,shapes=weights)

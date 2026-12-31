import {Batch,type V} from '../geometry'
import {cos,lerp,sin,smooth,TAU} from '../math'
import {material as M,shell} from '../seams'
import {dark,graphite,sides,silver,skin,titanium,tube} from './kiteForm'

// Rider coordinates in metres about the skull socket. A three-quarter
// shell keeps cheekbones, eyes and the animated lower face visible.
export const helmetShell=[.119,.15,.15,.109,.006] as const
export function jetHelmet(level:number){
 const b=new Batch()
 const [rx,ry,rz,cy,cz]=helmetShell
 const ring=[56,32,16][level],steps=[18,10,5][level]
 const rim=(a:number)=>-.712+.16*Math.max(0,-cos(a))+1.104*smooth(.237,.749,cos(a))
 const cap=(a:number,h:number,r=0):V=>[(rx+r)*sin(a)*cos(h),cy+(ry+r)*sin(h),cz-(rz+r)*cos(a)*cos(h)]
 const sphere=(a:number,v:number,r=0)=>cap(a,lerp(rim(a),1.569,v),r)
 skin(b,ring,steps,(u,v)=>sphere(TAU*u,v),0xe2e6dd,50,true)
 // A padded lip and a rolled black seal show the shell thickness at eye level.
 skin(b,ring,2,(u,v)=>sphere(TAU*u,0,-.018*v),dark,M.rubber)
 skin(b,ring,2,(u,v)=>sphere(TAU*u,.223*v,-.018),graphite,M.rubber)
 if(level<2){
  skin(b,ring,2,(u,v)=>sphere(TAU*u,.043*v,.001),graphite,M.rubber,true)
  for(const s of sides){
   const stripe=(u:number,v:number,r:number)=>cap(s*(1.238+u*1.905),
    -.226+.191*u+.268*v+.079*sin(u*3.14),r)
   skin(b,20,5,(u,v)=>stripe(u,v,.0015),shell,50,s>0)
   skin(b,20,1,(u,v)=>stripe(u,.94+.081*v,.0026),0xf9ba47,M.metal,s>0)
   // Soft retention strap under the jaw, with a second leaf behind the ear.
   const strap:V[]=[[s*.095,.057,-.028],[s*.067,.014,-.039],
    [s*.049,-.003,-.056],[s*.022,-.008,-.066],[0,-.009,-.067]]
   tube(b,strap,.0071,graphite,M.rubber,3,6)
   tube(b,[[s*.093,.058,.032],[s*.072,.016,.009],strap[2]],.0056,dark,M.rubber,2,6)
   const n=level?8:16
   b.tube([s*.107,.117,-.021],[s*.122,.117,-.021],.024,graphite,M.rubber,n)
   b.tube([s*.122,.117,-.021],[s*.124,.117,-.021],.016,titanium,M.metal,n)
   if(!level){
    b.tube([s*.124,.117,-.021],[s*.126,.117,-.021],.009,dark,M.rubber,12)
    b.tube([s*.126,.117,-.021],[s*.127,.117,-.021],.004,silver,M.metal,8)
    for(let slot=0;slot<3;slot++){
     const a=.375+slot*.196
     skin(b,5,4,(u,v)=>cap(s*(a+.083*u),.648+.21*v+.099*u,.0012),graphite,M.rubber,s>0)
    }
    for(const side of [0,1]){
     skin(b,12,2,(u,v)=>cap(s*(1.32+.61*u),.497+.09*side+.054*v+.25*u,.0015),0x33404d,50,s>0)
    }
   }
  }
  b.oval(.048,-.002,-.055,.011,.009,.012,0xc63e23,M.rubber,8,5)
  skin(b,12,3,(u,v)=>cap(2.853+.577*u,-.373+.089*v,.0024),0xfcab53,M.metal,true)
 }
 return b.pack()
}

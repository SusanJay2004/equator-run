import {Batch,type V} from '../geometry'
import {cos,sin,TAU,smooth} from '../math'
import {pipe,sculpt,bezier} from './loft'
import {G} from './bodies'

const rail=0xf7a42b,graphite=0x1a2831
const profile=(a:number)=>Math.sign(a)*Math.pow(Math.abs(a),.42)

/** Injection moulded backs with an independent squab and handhold.
 * About 25mm is left between the shell and the window upright. */
export function seatPair(b:Batch,side:number,y:number,z:number,priority:boolean){
 const frame=priority?0x60413d:0x133244,cloth=priority?0xb64c35:0x186684
 const piping=priority?0xffab54:0x62bdb4
 b.box(.762*side,y+.039,z+.095,.776,.085,.123,graphite,G.dark)
 b.box(.801*side,y-.054,z+.074,.136,.241,.142,graphite,G.matte)
 for(const x of [.556,.977]){
  const mid=x*side
  const back=(u:number,v:number,front:number):V=>{
   const h=v*.507+.161
   const arch=v**8,theta=u*TAU
   const wide=.194-.038*arch+.006*sin(v*Math.PI)
   const bow=.043*profile(-cos(theta))
   const seam=front+(.0155-front)*smooth(.798,1,v)
   return [mid+wide*profile(sin(theta)),y+h+.006*arch*cos(theta),z+.136+.082*v+bow-seam]
  }
  sculpt(b,(u,v)=>back(u,v,0),12,6,frame,G.matte)
  sculpt(b,(u,v)=>back(u,1-v*.896,.031),12,5,cloth,G.cushion,true)
  b.oval(mid,y+.204,z-.053,.206,.068,.274,cloth,G.cushion,10,5)
  // Continue the exact twelve-vertex perimeter instead of pushing a
  // smaller ellipsoid through the top of the seat shell.
  sculpt(b,(u,v)=>{
   const [a,h,d]=back(u,1,0),angle=v*Math.PI*.5
   const span=cos(angle)**.732
   return [mid+(a-mid)*span,y+.668+(h-y-.668)*span+.048*sin(angle),z+.208+(d-z-.208)*span]
  },12,4,piping,G.cushion)
  b.box(mid,y+.472,z+.247,.18,.082,.021,graphite,G.matte)
  b.box(mid,y+.468,z+.259,.122,.009,.004,piping,G.cushion)
  const loop=bezier([mid-.115,y+.676,z+.217],[mid-.117,y+.864,z+.243],
     [mid+.117,y+.864,z+.243],[mid+.115,y+.676,z+.217])
  pipe(b,loop,8,.016,rail,G.cushion,6)
  b.box(mid,y+.12,z-.082,.39,.062,.33,frame,G.matte)
 }
}

export function grip(b:Batch,x:number,y:number,z:number){
 b.tube([x,y,z-.03],[x,y,z+.03],.029,graphite,G.dark,7)
 b.box(x,y-.086,z,.026,.158,.05,0x293d49,G.matte)
 const a:V=[x,y-.17,z],l:V=[x,y-.316,z-.085],r:V=[x,y-.316,z+.085]
 b.tube(a,l,.013,rail,G.cushion,6)
 b.tube(a,r,.013,rail,G.cushion,6)
 b.tube(l,r,.021,rail,G.cushion,7)
}

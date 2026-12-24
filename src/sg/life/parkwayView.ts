import {Batch} from '../../geometry'
import {dist2} from '../../math'
import {F} from '../fabric'
import {L} from '../optics'
import type {CityScene} from '../cityScene'
import {Props} from './props'
import type {Flyover} from './flyover'

const led=0x2cf8ea,ink=0x102030,chrome=0xa7b6c3,amber=0xff8a04
export class ParkwayView extends Props{
 constructor(v:CityScene,run:Flyover){
  super(v)
  const a=run.round
  for(const r of a.ramps){
   const b=new Batch(),h=r.half,w=r.width,y=r.rise
   // The riding surface has the same local basis and rise as the
   // analytical ramp in Traveller. Side trusses sit outside that surface.
   b.quad([-w,.033,h],[w,.033,h],[w,y+.033,-h],[-w,y+.033,-h],0x25313e,F.grate,[0,0,9,18])
   b.box(0,y*.5,-h,2*w,y,.166,ink,F.steel)
   for(const sign of [-1,1]){
    const x=w*sign
    b.beam([x,.063,h],[x,y+.063,-h],.157,amber,F.led)
    b.beam([x,.089,h],[x,.089,-h],.172,ink,F.dark)
    for(let j=0;j<7;j++){
     const z=h-(j+1)*h*2/7,f=y*(j+1)/7
     b.box(x,(f+.069)*.5,z,.165,f+.081,.188,ink,F.silver)
     b.beam([x,.092,z+h*2/7],[x,f,z],.109,chrome,F.steel)
    }
    for(let j=0;j<5;j++){
     const z=h-1.991-2.548*j,rise=(h-z)*y/(2*h)
     b.beam([0,rise+.323,z-1.027],[sign*2.01,rise+.102,z],.306,led,F.led,.056)
     b.beam([0,rise+.441,z-1.595],[sign*2.01,rise+.219,z-.568],.13,chrome,F.silver,.044)
    }
   }
   const mesh=this.mesh(b)
   mesh.rotation.y=-r.yaw;mesh.position.set(r.x,r.y,r.z)
  }
  a.gates.forEach((g,k)=>{
   const b=new Batch(),label=new Batch(),lift=g.type==='soar'
   const h=lift?13.9:6.08,w=g.r+.46
   const color=lift?0xdf58ef:g.type==='rush'?0x91ff31:g.type==='lean'||g.type==='launch'?amber:led
   for(const dir of [-1,1]){
    const x=w*dir
    b.cyl(x,.303,0,.411,.587,ink,F.rubber,10,.242)
    b.box(x,h*.5,0,.118,h,.243,ink,F.silver)
    b.box(x-dir*.068,h*.5,0,.079,h-.149,.256,color,F.led)
    b.box(x,h*.5,.122,.092,h-.166,.072,color,F.strip)
    for(let j=0;j<4;j++){
     b.box(x,.53+j*.416,0,.261,.152,.314,j%2?amber:chrome,F.paint)
    }
    b.beam([x,h-1.068,0],[x-dir*.867,h,.0],.18,ink,F.silver)
    b.beam([x,h-1.09,.125],[x-dir*.876,h,.125],.047,color,F.led)
   }
   b.box(0,h,0,2*w+.11,.28,.319,ink,F.silver)
   b.box(0,h,-.17,2*w,.077,.096,color,F.led)
   b.box(0,h,.182,2*w,.077,.096,color,F.led)
   const word=g.type==='finish'?'FINISH':lift?'FLY':g.type==='rush'?'155   KM/H':g.type==='launch'?'JUMP':g.type==='lean'?'LEAN':g.type==='lift'?'LIFT':'APEX'
   b.box(0,h+.129,.149,3.716,.766,.203,ink,F.silver)
   v.words.name(label,word,0,h+.143,.261,2.917,.533,Math.PI,color)
   const items=[this.mesh(b),this.mesh(label,L.glass)]
   for(const m of items){
    m.position.set(g.x,g.y,g.z);m.rotation.y=-g.yaw
   }
   this.frame.push((_t,p)=>{
    const show=dist2(p,g)<466**2&&k>=a.index-2
    for(const m of items)m.visible=show
    if(show&&k===a.index)v.lights.moving.push({x:g.x,y:g.y+3.65,z:g.z,power:1.77,c:color,r:12})
   })
  })
 }
}

import * as T from 'three'
import {Batch,S,V} from './geometry'
import {dist2,offset,sin,smooth} from './math'
import {FX,PLAYER} from './layers'
import {deckRise} from './waterbike'
import {allJumps,circus,Kicker} from './regatta'
import {WakeRace} from './wakeline'

const ice=0x35ffec,ocean=0x0067df,mango=0xffb405,peach=0xff2213
const ink=0x091834,rubber=0x131726,snow=0xf9f9df
const aFrame=(b:Batch,width:number,deck:number,high:boolean)=>{
 for(const s of [-1,1]){
  const x=s*(width-.321)
  b.box(x,deck*.443,.144,.206,deck,.219,ink)
  b.beam([0,0,.334],[x,deck,.219],.107,0x63778b,S.chrome)
  b.beam([0,deck,.334],[x,.147,.196],.107,0x63778b,S.chrome)
  b.box(x,deck-.947,.586,.397,2.01,.384,high?peach:ocean,S.paint)
  b.box(x,deck+.054,.581,.403,.209,.351,high?mango:ice,S.neon)
 }
}
export function kickerDeck(r:Kicker){
 const high=r.launch>9,col=high?peach:ocean,lit=high?mango:ice
 const w=r.span*.5,l=r.run,h=r.rise+.185,b=new Batch()
 function at(x:number,t:number,y=0):V{return [x,deckRise(t)*h+y,(1-t)*l]}
 for(let j=0;j<10;j++){
  const s=j*.1,t=s+.1
  b.quad(at(-w,s),at(w,s),at(w,t),at(-w,t),j%2?0x202a46:0x20283d,S.rubber)
  b.beam(at(-w,t,.007),at(w,t,.007),.043,0x313a51)
  for(const side of [-1,1]){
   const x=w*side,point=(u:number,v:number)=>at(x-side*u,v,.051)
   b.quad(point(0,s),point(1.638,s),point(1.638,t),point(0,t),col,S.paint)
   b.quad(point(1.71,s),point(1.861,s),point(1.861,t),point(1.71,t),lit,S.strip)
   b.quad(point(1.861,s),point(2.313,s),point(2.313,t),point(1.861,t),ink)
   const lo=at(x,s),hi=at(x,t)
   b.quad(lo,[x,-.37,lo[2]],[x,-.37,hi[2]],hi,col,S.paint)
   b.beam(at(x,s),at(x,t),.227,j%2?snow:col,S.paint)
   if(j<9)b.beam(point(.329,s+.025),point(1.359,s+.083),.224,snow,S.strip,.062)
   b.beam(at(x,s,-.27),at(x,t,-.27),.125,rubber)
  }
 }
 b.box(0,-.278,l*.487,r.span+.479,.64,l+.74,ink,S.rubber)
 b.box(0,.028,l+.148,r.span+.138,.071,.358,lit,S.neon)
 aFrame(b,w,h,high)
 for(let j=0;j<4;j++){
  const t=.182+.223*j
  for(const s of [-1,1]){
   const x=s*(w-2.544)
   b.quad(at(0,t-.018,.108),at(x,t-.103,.108),at(x,t-.041,.108),at(0,t+.047,.108),
    j%2?snow:lit,S.led)
  }
 }
 b.box(0,h,.054,r.span-.119,.184,.322,lit,S.strip)
 return b
}
export function regattaPost(current:boolean,finish:boolean,side:number){
 const b=new Batch()
 const c=finish?ink:current?ocean:peach,r=finish?mango:current?ice:snow
 b.cyl(0,.303,0,.762,1.42,c,S.paint,14,.542)
 b.cyl(0,.306,0,.793,.283,r,S.led,14,.79)
 b.cyl(0,-.106,0,.97,.354,rubber,S.rubber,14)
 b.cyl(0,.944,0,.557,.142,snow,S.paint,14,.506)
 b.cyl(0,3.624,0,.102,5.376,ink,S.paint,8,.064)
 b.cyl(0,2.583,0,.153,2.124,c,S.paint)
 b.cyl(0,2.488,0,.167,1.331,r,S.strip)
 b.oval(0,6.287,0,.171,.223,.171,r,S.neon)
 // Sail battens bow out towards the wind.
 const f=(u:number,v:number):V=>[side*(.046+u*(1.761-1.435*v)+.472*v),2.94+3.266*v+.722*u*(1-v),sin(u*2.6+v)*.227]
 for(let j=0;j<7;j++)for(let k=0;k<3;k++){
  const t=j/7,u=k/3,v=u+1/3
  const fill=finish?(j+k)%2?snow:ink:j===5||j===2?r:j===0?ink:c
  b.quad(f(u,t),f(v,t),f(v,t+1/7),f(u,t+1/7),fill,S.flag,[u,t,v,t+1/7])
 }
 if(current){
  b.beam([side*1.051,1.429,0],[-side*1.08,2.48,0],.312,r,S.neon)
  b.beam([-side*1.08,2.48,0],[side*1.051,3.531,0],.312,r,S.neon)
 }
 return b
}
export function routeDiamond(){
 const b=new Batch()
 for(const s of [-1,1]){
  b.beam([s*3.22,1.82,0],[0,.085,0],.606,ice,S.neon)
  b.beam([s*3.22,2.626,0],[0,.876,0],.177,snow,S.strip)
 }
 return b
}
export function streamArrow(){
 const b=new Batch()
 for(const s of [-1,1])b.beam([s*1.56,.062,.871],[0,.013,-.418],.239,ice,S.led,.112)
 return b
}
export class FloatCourse{
 root=new T.Group()
 gates:T.Mesh[]=[]
 ramps:T.Mesh[]=[]
 marks:T.Mesh[]=[]
 flag:T.Mesh
 private beacons:T.BufferGeometry[]=[]
 constructor(d:{mat:T.Material},private jumps=allJumps){
  const mat=d.mat
  const part=(geom:T.BufferGeometry,layer=PLAYER)=>{
   const mesh=new T.Mesh(geom,mat)
   mesh.layers.set(layer)
   this.root.add(mesh)
   return mesh
  }
  const low=kickerDeck(this.jumps[circus.length]).geometry(true)
  const high=kickerDeck(this.jumps[0]).geometry(true)
  for(const r of this.jumps)this.ramps.push(part(r.launch>9?high:low))
  for(let i=0;i<8;i++)this.beacons.push(regattaPost(!!(i&2),!!(i&4),i&1?1:-1).geometry(true))
  for(let i=0;i<86;i++)this.gates.push(part(this.beacons[i%2]))
  this.flag=part(routeDiamond().geometry(true),FX)
  const arrow=streamArrow().geometry(true)
  for(let i=0;i<19;i++)this.marks.push(part(arrow,FX))
 }
 dispose(){for(const m of this.beacons)m.dispose()}
 update(a:WakeRace,photo:boolean){
  const sea=a.sea,p=a.bike,c=a.c
  const target=a.gate,distance=target?dist2(target,p):0
  this.flag.visible=!!target&&!photo&&!a.finished
  if(target&&this.flag.visible){
   this.flag.position.set(target.x,sea.level(target.x,target.z)+4.377+.47*sin(4.8*a.age),target.z)
   this.flag.rotation.y=-target.yaw
   this.flag.scale.setScalar(.643+1.26*smooth(36,197,Math.sqrt(distance)))
  }
  let n=0
  if(c)for(let j=0;j<c.gates.length;j++){
   const g=c.gates[j]
   if(dist2(g,p)>545**2)continue
   for(let k=0;k<2;k++){
    const q=offset(g,g.yaw,0,k?g.r:-g.r),m=this.gates[n++]
    m.geometry=this.beacons[k+(target===g?2:0)+(j===c.gates.length-1?4:0)]
    m.visible=true;m.position.set(q.x,sea.level(q.x,q.z),q.z)
    m.rotation.set(.036*sin(2.6*a.age+j),-g.yaw,.056*sin(1.88*a.age+q.x),'YXZ')
   }
  }
  while(n<this.gates.length)this.gates[n++].visible=false
  const jumps=a.jumps
  for(let i=0;i<this.ramps.length;i++){
   const m=this.ramps[i],r=this.jumps[i]
   m.visible=jumps.includes(r)&&dist2(p,r)<535**2
   if(!m.visible)continue
   const back=offset(r,r.yaw,-r.run)
   const y=sea.level(r.x,r.z),pitch=Math.atan2(y-sea.level(back.x,back.z),r.run)
   m.position.set(r.x,y,r.z)
   m.rotation.set(pitch,-r.yaw,0,'YXZ')
  }
  n=0
  if(!photo&&!a.finished&&c){
   const gap=12
   const begin=Math.ceil((a.rider.s+5)/gap)*gap
   for(let i=0;i<19;i++){
    const s=begin+gap*i,q=c.at(s)
    if(s>=c.total||s>(a.rider.gate+1.2)*c.length/c.def.count)break
    if(jumps.some(r=>dist2(q,r)<384))continue
    const m=this.marks[n++]
    m.visible=true
    const h=sea.level(q.x,q.z)
    m.position.set(q.x,h+.313,q.z);m.rotation.y=-q.yaw
    m.scale.setScalar(.581+.043*i+.115*sin(i-2.3*a.time))
   }
  }
  while(n<this.marks.length)this.marks[n++].visible=false
 }
}

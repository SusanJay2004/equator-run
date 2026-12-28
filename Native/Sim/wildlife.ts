import {PosePalette,type AnimalRig,maxJoints} from '../../src/animalRig'
import {type Species,type Beast,observe} from '../../src/habitats'
import {mammal} from '../../src/mammals'
import {monitor} from '../../src/lizard'
import {bird} from '../../src/birds'
import {Euler,Quaternion} from 'three'
import {refuges} from '../../src/sg/refuges'
import {BirdsInFlight} from '../../src/birdsInFlight'
import {chime} from '../../src/sg/outlook'
import {invalidSpot} from '../../src/sg/footing'
import {dist2,RNG,offset,type Pose} from '../../src/math'
import type {Island} from '../../src/sg/island'
import type {Fieldwork} from '../../src/fieldwork'
import type {Driver} from './driver'
import type {SceneProps} from './sceneProps'

export const animals:Species[]=['otter','cat','hornbill','rooster','chick','kingfisher','monitor','myna']
export const rigFor=(s:Species)=>s==='otter'||s==='cat'?mammal(s==='cat'):s==='monitor'?monitor():bird(s)
const plans=new Map<Species,AnimalRig>()
const pose=new PosePalette()
export const faunaStride=12+maxJoints*10
export const capacity=24
const frame=new Float32Array(faunaStride*capacity)
export function animalFrame(creatures:readonly Beast[]){
 const count=Math.min(capacity,creatures.length)
 for(let i=0;i<count;i++){
  const b=creatures[i],start=i*faunaStride
  let rig=plans.get(b.kind)
  if(!rig){
   rig=rigFor(b.kind);rig.plan.geometry().dispose()
   plans.set(b.kind,rig)
  }
  const {plan,animate}=rig
  pose.begin(plan,b);animate(pose,b)
  const q=new Quaternion().setFromEuler(new Euler(b.pitch,-b.yaw,b.roll,'YXZ'))
  frame.set([animals.indexOf(b.kind),plan.order.length,-100*b.z,100*b.x,100*b.y,q.z,-q.x,-q.y,q.w,
   b.size,b.variant===4&&b.kind==='cat'?4:b.variant%4,+b.fish+2*Number(b.fruit)],start)
  let k=start+12
  for(const node of plan.order){
   const {position:v,quaternion:t,scale:s}=pose.joint(node.index)
   frame[k++]=-100*v.z;frame[k++]=100*v.x;frame[k++]=100*v.y
   frame[k++]=t.z;frame[k++]=-t.x;frame[k++]=-t.y;frame[k++]=t.w
   frame[k++]=s.z;frame[k++]=s.x;frame[k++]=s.y
  }
 }
 return frame.subarray(0,count*faunaStride)
}
export class Wildlife{
 private near?:Pose
 private flocks=new BirdsInFlight()
 private struck=-100
 private refresh(p:Pose,i:Island){
  if(this.near&&Math.abs(this.near.y-p.y)<11&&dist2(this.near,p)<29**2)return
  this.near={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
  const {r,pavement:f,atlas:a}=i
  const list=this.flocks.roosts,prior=new Map(list.map(k=>[k.id,k]))
  list.length=0
  if(Math.abs(p.y-chime.y)<11&&dist2(p,chime)<28**2){
   // The bell startles the birds on the two railings. Walk up to the
   // perch quietly and their usual proximity response still applies.
   for(const side of [-1,1]){
    const id=side-4
    const home={...offset(chime,chime.yaw,-1.237,side*5.52),y:chime.y+1.161,yaw:chime.yaw+(side+1)*Math.PI*.5}
    list.push(prior.get(id)??{id,home,members:4,alarm:-100,turn:0,rejoin:-100})
   }
  }
  const visited=new Set<number>()
  for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
   for(const s of a.cell(p.x+96*x,p.z+96*z).streets){
    if(s.kind<2||s.kind>6||s.flags&112||visited.has(s.index))continue
    visited.add(s.index)
    if(s.left>p.x+99||s.right<p.x-99||s.top>p.z+99||s.bottom<p.z-99)continue
    const len=r.length(s)
    if(len<40)continue
    const rng=new RNG(8482+s.index*107)
    const count=Math.ceil(len/84)
    for(let j=0;j<count;j++){
     const u=(j+rng.range(.229,.771))/count
     const off=s.kind===6?0:(s.width/2+1.16)*(rng.chance(.5)?1:-1)
     const size=3+rng.int(4)
     if(!rng.chance(s.kind===6?.364:.183))continue
     const v=r.at(s,u*len,off)
     if(dist2(v,p)>96**2)continue
     const id=s.index*2048+j
     const old=prior.get(id)
     if(old){list.push(old);continue}
     v.y=f.at(v.x,v.z,v.y)+.013
     if(f.wet(v.x,v.z,v.y)||invalidSpot(a,v.x,v.y,v.z))continue
     list.push({id,home:v,members:size,alarm:-100,turn:0,rejoin:-100})
    }
   }
  }
 }


 collect(g:Driver,s:SceneProps,work?:Fieldwork){
  const {i}=g,{p,clock:t,sky}=i
  const eye=p,animals=s.animals
  for(const h of refuges){
   const a=h.at,d=dist2(eye,a)+(eye.y-a.y)**2
   if(d>157**2)continue
   s.put(33200+h.id,184+h.id,a,a.y,a.yaw)
   if(d>56**2)continue
   const frame=work?.site===h?work.group:observe(h,t,this.flocks.alarm(h,p,t,false))
   animals.push(...frame.creatures)
   if(frame.insect){
    const insect=frame.insect
    for(const sign of [-1,1])s.put(33211+sign,190,insect,insect.y,insect.yaw,0,(sign<0?Math.PI:0)+sign*frame.wingBeat)
   }
   if(frame.splash>.001){
    const q=frame.focus
    s.put(33220+h.id,128,q,a.y+.018,0,0,0,.76,frame.splash,.76)
   }
  }
  if(!work&&!g.tour&&sky.sun.alt>-3.81&&sky.rain<.731&&p.mode!=='heli'&&p.mode!=='boat'){
   this.refresh(p,i)
   this.flocks.visit(eye,t,p,t<this.struck+.31,q=>{
    if(animals.length<capacity&&dist2(q,p)<45**2)animals.push(q)
   })
  }
 }
}

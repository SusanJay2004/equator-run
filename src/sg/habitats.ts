import * as T from 'three'
import {chime} from './outlook'
import {dist2,RNG,offset,type Pose} from '../math'
import {observe,type Beast} from '../habitats'
import {habitatMesh} from '../wildbank'
import {BirdsInFlight} from '../birdsInFlight'
import {TraceLayer} from '../traces'
import type {Fieldwork} from '../fieldwork'
import {refuges} from './refuges'
import {Wildlife} from './animals'
import {L,type Optics} from './optics'
import {invalidSpot} from './footing'
import {seaSurface} from './coastline'
import type {Island} from './island'

/** Nearby animals stay on their perches when the player raises the camera.
 * Their poses, water rings, cast imprints and habitat all share world metres. */
export class Habitats{
 private props=new Map<number,T.Mesh>()
 private animals:Wildlife
 get shaders(){return this.animals.shaders}
 private flocks=new BirdsInFlight()
 private struck=-100
 chime(){this.struck=this.i.clock}
 private traces:TraceLayer
 private near?:Pose
 private next:Beast[]=[]
 lens?:Fieldwork
 constructor(private d:Optics,private mat:T.Material,private i:Island){
  this.animals=new Wildlife(d,48)
  this.traces=new TraceLayer({
   scene:d.scene,mat,
   copies:(g,n)=>new T.InstancedMesh(g,mat,n)
  },seaSurface,L.halo,L.small)
 }
 // Generate colonies in a moving 112 m window, carrying each active
 // reaction across cell boundaries so flight and return stay continuous.
 private refresh(p:Pose){
  if(this.near&&Math.abs(this.near.y-p.y)<11&&dist2(this.near,p)<29**2)return
  this.near={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
  const {r,pavement:f,atlas:a}=this.i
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
 show(){
  const eye=this.d.camera.position,scene=this.d.scene,{p,clock:t,sky}=this.i
  const animals=this.next,w=this.lens
  animals.length=0;this.traces.start()
  for(const h of refuges){
   const dist=dist2(eye,h.at)+(eye.y-h.at.y)**2
   let g=this.props.get(h.id)
   if(g)g.visible=dist<149**2
   else if(dist<149**2){
    g=habitatMesh(h).mesh(this.mat)
    g.layers.set(L.small);g.rotation.y=-h.at.yaw
    g.position.set(h.at.x,h.at.y,h.at.z)
    scene.add(g);this.props.set(h.id,g)
   }
   if(dist>54**2)continue
   const group=w?.site===h?w.group:observe(h,t,this.flocks.alarm(h,p,t,false))
   this.traces.activity(h,group)
   for(const animal of group.creatures)animals.push(animal)
  }
  if(!w&&(sky.sun.alt> -3.81&&sky.rain<.731||t<this.struck+8.29)&&p.mode!=='heli'&&p.mode!=='boat'){
   this.refresh(p)
   this.flocks.visit(eye,t,p,t<this.struck+.31,(q,y)=>{
    if(animals.length>=48)return
    animals.push(q)
    if(q.y<y+.24)this.traces.imprint(q,y,.472)
   })
  }
  this.animals.show(animals)
  this.traces.finish()
 }
 dispose(){
  this.animals.dispose()
  this.traces.dispose()
  for(const g of this.props.values()){g.removeFromParent();g.geometry.dispose()}
  this.props.clear()
 }
}

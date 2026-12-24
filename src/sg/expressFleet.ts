import * as T from 'three'
import {TrainPanel} from '../trainPanel'
import type {Walker} from './parade'
import {carriage,screenGate} from '../carriage'
import {activeTrains,coachGap,platformHeight,trackHeight,type Train,type RailTrip} from '../rail'
import {express,type Relay} from '../relay'
import {dist2,heading,offset,clamp,sin,cos} from '../math'
import type {Exposure} from './follow'
import {L,type Optics} from './optics'
import type {Fabric} from './fabric'
import type {Lettering} from './wordmarks'
import {stops,alignments,serviceList,nightCentre} from './expressLine'
import {trainLabel} from './viaduct'
import type {Batch} from '../geometry'

const level=platformHeight-trackHeight
// The body rests on its two bogies. Using the mid-chord also accounts for
// the offset of a long coach to the inside of a tight, descending curve.
export function axleFrame(q:Train,unit:number){
 const {dir,line}=q.service,s=q.x+unit*dir*coachGap,path=alignments[line]
 const a=path.at(s-dir*6.141,q.z),b=path.at(s+dir*6.141,q.z)
 return {x:.5*(a.x+b.x),y:.5*(a.y+b.y),z:.5*(a.z+b.z),yaw:heading(a,b),pitch:Math.atan2(b.y-a.y,Math.sqrt(dist2(a,b)))}
}
export function cabinLens(r:RailTrip,t:number,aspect:number):Exposure{
 const q=r.train,{view}=r,portrait=aspect<1
 const f=axleFrame(q,view===0?1:0)
 if(view===3){
  const d=stops.find(p=>p.line===q.service.line&&Math.abs(p.s-q.x)<73)
  const aim=axleFrame(q,1)
  const camera=d?offset(aim,aim.yaw,5.4,-5.673):offset(aim,aim.yaw,21.09,10.842)
  const y=aim.y+(d?3.729:6.417)
  return {...camera,y,yaw:heading(camera,aim)+r.look,pitch:Math.atan2(aim.y+1.768-y,Math.sqrt(dist2(aim,camera)))-r.tilt,roll:0,fov:(d?71:57)+(portrait?11:0)}
 }
 const speed=clamp(q.speed/64)
 const x=view===0?portrait?7.478:7.639:view===1?-2.51:4.97
 const z=view===0?portrait?0:-.108:view===1?-1.149:-.339
 const up=level+(view===1?1.402:view===0?1.56:1.517)
 const p=offset(f,f.yaw,x*cos(f.pitch)-up*sin(f.pitch),z)
 const y=f.y+x*sin(f.pitch)+up*cos(f.pitch)+.012*sin(t*13)*speed
 const delta=r.look+(view===1?-1.36:view===2?Math.PI:0)
 return {...p,y,yaw:f.yaw+delta,pitch:f.pitch*cos(delta)-r.tilt-(view===1?.16:.071),roll:0,
  fov:[75,72,78][view]+(portrait?view===0?Math.min(28,15+(.94-aspect)*31):13:0)}
}
const windowGlass=()=>new T.ShaderMaterial({
 vertexShader:`
 varying vec3 n,p;
 void main(){
  n=mat3(modelMatrix)*normal;
  p=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec3 n,p;
 void main(){
  vec3 d=normalize(cameraPosition-p);
  float f=pow(max(0.,1.-abs(dot(d,n))),3.4);
  float glint=pow(max(0.,1.-abs(d.y+.22)*6.),4.);
  vec3 c=vec3(.075,.164,.204)+f*vec3(.174,.193,.246)+glint*vec3(.19,.22,.264);
  gl_FragColor=vec4(c,.108+.46*f);
 }`,
 transparent:true,depthWrite:false,side:T.DoubleSide})
function template(line:number,n:number,f:Fabric,w:Lettering,glass:T.ShaderMaterial){
 const a=carriage(line,n,trainLabel(w))
 const model=(b:Batch)=>b.mesh(f.standard,true)
 const parts=[a.outside,a.fixed].map(model),inside=model(a.inside),detail=model(a.detail)
 const far=model(a.far),tint=a.glass.mesh(glass,true),windows=model(a.windows)
 const labels=a.names.map(b=>b.count?model(b):new T.Group())
 const left=model(a.left),right=model(a.right)
 const draw=new T.Group(),group=new T.Group()
 draw.add(...parts,inside,detail,tint,windows,left,right,...labels)
 group.add(draw,far)
 group.traverse(o=>o.layers.set(L.small))
 tint.layers.set(L.glass)
 tint.renderOrder=4
 return group
}
function model(proto:T.Group){
 const group=proto.clone(),[draw,far]=group.children
 const [,,inside,detail,tint,windows,left,right,outbound,inbound]=draw.children
 return {group,draw,far,inside,detail,tint,windows,left,right,outbound,inbound}
}
function barrier(f:Fabric,k:number){
 const o=new T.InstancedMesh(screenGate(k).geometry(true),f.standard,stops.length*2)
 o.frustumCulled=false;o.layers.set(L.small);f.d.scene.add(o)
 return o
}
type Cars=ReturnType<typeof model>[]
export class ExpressFleet{
 trip?:RailTrip
 private panel?:TrainPanel
 readonly passengers:Walker[]=[]
 clock?:number
 night?:Relay
 private glass=windowGlass()
 private readonly library:T.Group[][]=[]
 private readonly fleet:Cars[][]=[[],[]]
 private used=[0,0]
 private gates:T.InstancedMesh[]
 private gaps=new Float32Array(stops.length*2)
 private matrix=new T.Matrix4()
 constructor(private d:Optics,private f:Fabric,private w:Lettering){
  this.gates=[barrier(f,-1),barrier(f,1)]
  d.covers.add(this.shield)
 }
 private shield=()=>!!this.trip&&(!this.trip.aboard||this.trip.view!==3)
 private place(q:Train,aboard:boolean){
  const {d}=this,line=q.service.line
  const centre=alignments[line].at(q.x,q.z),distance=dist2(centre,d.camera.position)
  if(distance>(d.quality===0?522:884)**2&&!aboard)return
  const i=this.used[line]++
  let cars=this.fleet[line][i]
  if(!cars){
   const templateSet=this.library[line]??=[-1,0,1].map(n=>template(line,n,this.f,this.w,this.glass))
   cars=this.fleet[line][i]=templateSet.map(p=>model(p))
   for(const car of cars)d.scene.add(car.group)
  }
  const near=aboard||distance<(d.quality===0?85:157)**2
  const interior=aboard||distance<(d.quality===0?46:77)**2
  for(let j=0;j<cars.length;j++){
   const o=cars[j],p=axleFrame(q,j-1)
   o.group.visible=true
   o.group.position.set(p.x,p.y,p.z)
   o.group.rotation.set(0,Math.PI/2-p.yaw,p.pitch,'YXZ')
   o.far.visible=!near;o.draw.visible=near
   if(!near)continue
   o.inside.visible=o.detail.visible=interior;o.windows.visible=!interior
   o.outbound.visible=q.service.dir>0;o.inbound.visible=!o.outbound.visible
   if(interior&&!this.night){
    // Keep the window and head-end camera bays clear.
    const seats=j?[-3.38,2.37,3.87]:[-3.38,1.9,3.87]
    for(let k=0;k<seats.length;k++){
     const sign=k%2?-1:1,x=seats[k],v=sign*1.184
     const spot=offset(p,p.yaw,x,v)
     this.passengers.push({...spot,y:p.y+level+sin(p.pitch)*x,yaw:p.yaw-sign*Math.PI*.5,
      speed:0,phase:0,look:.04,phone:k===1,seat:.484,seed:(2377+q.run*103+q.service.id*4921+j*625+k*39)>>>0})
    }
   }
   o.left.position.set(-.786*q.door,0,-.112*q.door)
   o.right.position.set(.786*q.door,0,-.112*q.door)
  }
 }
 update(t:number){
  const {night,trip,gaps,matrix,d}=this
  this.passengers.length=0
  const front=trip?.aboard&&trip.view===0?trip.train:undefined
  if(front)this.panel??=new TrainPanel({scene:d.scene,mat:this.f.standard},L.small)
  this.panel?.update(front,front?axleFrame(front,1):undefined)
  gaps.fill(0)
  this.used.fill(0)
  activeTrains(this.clock??t,q=>{
   if(night&&q.service.line===1)return
   if(q.stop!==-1)gaps[q.stop*2+(q.service.dir===1?0:1)]=q.door
   this.place(q,trip?.service===q.service&&trip.run===q.run)
  },serviceList)
  if(night){
   for(const b of [false,true]){
    const q=express(night.t,b)
    q.x+=nightCentre;q.z-=670
    this.place(q,true)
   }
  }
  for(let l=0;l<2;l++){
   const pool=this.fleet[l]
   for(let j=this.used[l];j<pool.length;j++)for(const o of pool[j])o.group.visible=false
  }
  for(let j=0;j<this.gates.length;j++){
   const mesh=this.gates[j],sign=j?1:-1
   mesh.count=0
   for(const p of stops){
    if(dist2(p,d.camera.position)>222**2)continue
    for(let k=0;k<2;k++){
     const u=gaps[2*p.id+k]
     const m=offset(p,p.angle+Math.PI/2,sign*.808*u,(k?1:-1)*(4.229+.179*u))
     mesh.setMatrixAt(mesh.count++,matrix.makeRotationY(-p.angle).setPosition(m.x,p.y+level,m.z))
    }
   }
   mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true
  }
 }
 dispose(){
  this.d.covers.delete(this.shield)
  for(const library of this.library)if(library)for(const root of library)root.traverse(o=>{
   if(o instanceof T.Mesh)o.geometry.dispose()
  })
  this.panel?.dispose()
  this.glass.dispose()
  for(const pool of this.fleet)for(const cars of pool)for(const o of cars)o.group.removeFromParent()
  for(const gate of this.gates){gate.removeFromParent();gate.geometry.dispose();gate.dispose()}
 }
}

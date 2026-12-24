import * as T from 'three'
import {Batch,S} from './geometry'
import {clamp,cos,dist2,sin,max} from './math'
import type {RoomDisplay as Display} from './sg/venues/build'
import {stageEast} from './townPlan'
import {orchestra} from './pearlPlan'
import {joints,parade,SilkFlight,taper} from './silkFlight'
import {lowerJaw,moonEyes,moonFace,scaledRing,tailSilk,whisker} from './dragonMask'

import {archField,type PearlShow} from './pearlShow'

const colors=[0xff4726,0xffc355,0x46eefa,0xffb43a,0xfff8b8].map(n=>new T.Color(((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255))
const axis=new T.Object3D()
const tip=new T.Vector3(),up=new T.Vector3(0,1,0)
const front=stageEast.z-orchestra.z
export const nearStage=(p:{x:number;z:number})=>dist2(p,stageEast)<128**2
export class PearlTheatre{
 root=new T.Group()
 private flight=new SilkFlight()
 private skull=new T.Group()
 private eyes:T.Mesh
 private jaw:T.Mesh
 private spine:T.InstancedMesh
 private ribbons:T.Mesh[]=[]
 private tail:T.Mesh
 private poles:T.InstancedMesh
 constructor(private d:Display){
  d.scene.add(this.root)
  this.root.position.set(stageEast.x,orchestra.y,front)
  const head=this.skull
  this.root.add(head)
  head.add(d.model(moonFace()))
  this.eyes=moonEyes().mesh(d.mat)
  this.eyes.position.y=.246
  this.jaw=d.model(lowerJaw())
  this.jaw.position.set(.048,-.268,0)
  head.add(this.jaw,this.eyes)
  for(const j of [-1,1]){
   const strands=whisker(j).mesh(d.mat)
   strands.position.set(.659,.076,j*.351)
   this.ribbons.push(strands);head.add(strands)
  }
  this.tail=tailSilk().mesh(d.mat)
  this.spine=d.copies(scaledRing().geometry(),joints)
  this.spine.frustumCulled=false
  this.spine.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const pole=new Batch()
  pole.cyl(0,0,0,.013,1,0x673622,S.matte,6)
  this.poles=d.copies(pole.geometry(),5)
  this.poles.frustumCulled=false
  const glow=new Batch()
  glow.oval(0,0,0,1,1,1,0xffffff,S.neon,7,4)
  const piece=glow.geometry()
  this.flame=d.copies(piece,25);this.glints=d.copies(piece,260)
  this.flame.frustumCulled=this.glints.frustumCulled=false
  this.root.add(this.spine,this.tail,this.poles,this.flame,this.glints)
 }
 private articulate(t:number){
  const a=this.flight,head=this.skull,p=a.points[0]
  const lift=.68+.223*sin(t*5.625)+.105*cos(t*6.97)
  head.position.set(p.x,p.y,p.z)
  head.rotation.set(.133*sin(t*3.51),a.face,a.tilt,'YZX')
  this.eyes.scale.y=a.blink
  this.jaw.rotation.z=-.179-.157*lift-.434*a.call
  for(const [i,w] of this.ribbons.entries()){
   w.rotation.z=.282*sin(t*8.816-i*.716)+.223*a.call
   w.rotation.y=.104*cos(t*5.137+i*3.14)
  }
  for(let i=1;i<=joints;i++){
   const q=a.points[i],r=a.points[i-1]
   axis.position.set(q.x,q.y,q.z)
   tip.set(r.x-q.x,r.y-q.y,r.z-q.z).normalize()
   axis.rotation.set(0,Math.atan2(-tip.z,tip.x),Math.asin(clamp(tip.y,-1,1)),'YZX')
   axis.rotateX(.173*sin(t*3.372-i*.529))
   axis.scale.setScalar(taper(i));axis.updateMatrix()
   this.spine.setMatrixAt(i-1,axis.matrix)
  }
  this.spine.instanceMatrix.needsUpdate=true
  this.tail.position.copy(axis.position);this.tail.quaternion.copy(axis.quaternion)
  this.tail.rotateZ(.18*cos(t*5.219));this.tail.scale.setScalar(.701)
  this.poles.count=0
  for(const i of [0,6,11,16,21]){
   const v=a.points[i],x=v.x+sin(t*2.457-i)*.212
   const y=orchestra.low-orchestra.y+.061,z=v.z-.485
   axis.position.set((x+v.x)*.5,(y+v.y)*.5,(z+v.z)*.5)
   tip.set(v.x-x,v.y-y,v.z-z)
   axis.scale.set(1,tip.length(),1)
   axis.quaternion.setFromUnitVectors(up,tip.normalize())
   axis.updateMatrix();this.poles.setMatrixAt(this.poles.count++,axis.matrix)
  }
  this.poles.instanceMatrix.needsUpdate=true
 }
 private curtainTime=0
 private flame:T.InstancedMesh
 private glints:T.InstancedMesh
 private last?:PearlShow
 private lens(a:PearlShow){
  const cam=this.d.camera,wide=a.camera===1
  const sweep=a.free&&a.camera===2
  const u=a.poseTime
  const distance=sweep?10.183+1.15*cos(u*.753):wide?11.84:10.372
  cam.position.set(stageEast.x+(sweep?3.386*cos(u*.424):0),orchestra.y+(sweep?1.057*sin(u*.37):0),front+distance)
  cam.lookAt(stageEast.x,orchestra.y,front)
  const v=archField(cam.aspect,a.camera)
  cam.fov=2*Math.atan(v/distance)*180/Math.PI
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 private sparks(q:PearlShow){
  const dust=this.glints
  dust.count=0
  for(const e of q.history){
   const age=q.poseTime-e.hit
   const duration=e.salute?1.584:e.great?.861:.576
   if(age>duration)continue
   const size=e.salute?39:e.great?21:10
   const f=age/duration
   const center=e.salute?2:0
   for(let i=0;i<size&&dust.count<260;i++){
    const a=i*2.388+e.hit*71
    const r=(e.salute?2.49:e.great?1.367:.981)*(1-(1-f)**3)*(.861+.155*cos(i*9.554))
    const y=e.y+r*sin(a)-f*f*(center+.776)
    const x=e.x+r*cos(a)
    if(y< -3.43||y>3.62||Math.abs(x)>7.681)continue
    axis.position.set(x,y,.823+.389*sin(a*371.52))
    axis.rotation.set(0,a*16+7.9*f,a-f,'XYZ')
    const k=.999-f,d=e.salute?.103:.077
    axis.scale.set(k*d*(i%3?1.591:2.376),k*d*.566,k*d*.475)
    axis.updateMatrix()
    const j=dust.count++
    dust.setMatrixAt(j,axis.matrix)
    dust.setColorAt(j,colors[(i+(e.kind==='metal'?2:0))%colors.length])
   }
  }
  dust.visible=!!dust.count;dust.instanceMatrix.needsUpdate=true
  if(dust.instanceColor)dust.instanceColor.needsUpdate=true
 }
 private footlights(t:number,a?:PearlShow){
  const on=this.flame
  on.count=0
  const b=a?.pulse??t*1.567
  const flash=a?max(0,1-(a.poseTime-a.call)*3.327):0
  for(let k=-12;k<=12;k++){
   const v=sin(k*.571-b*1.57)
   const s=.051+.047*(.5+.5*v)+flash*.08
   axis.position.set(k*.731,2.136-orchestra.y,10.891+orchestra.z)
   axis.rotation.set(0,0,0)
   axis.scale.set(.093,.003+s,.101);axis.updateMatrix()
   on.setMatrixAt(on.count,axis.matrix)
   on.setColorAt(on.count++,colors[flash&&a?.voice==='metal'?2:k%2===0?1:0])
  }
  on.instanceMatrix.needsUpdate=true
  if(on.instanceColor)on.instanceColor.needsUpdate=true
 }
 show(dt:number,t:number,hour:number,a?:PearlShow,photo=false){
  const active=!!a||nearStage(this.d.camera.position)&&hour>8.214&&hour<23.72
  this.root.visible=active
  if(!active){this.flight.moved=false;this.last=undefined;return}
  if(a&&!photo)this.lens(a)
  const beat=a?a.poseTime:t
  if(this.last!==a){this.flight.moved=false;this.curtainTime=-1;this.last=a}
  const m=a?a.head:parade(t)
  const delta=beat===this.curtainTime?0:dt
  this.curtainTime=beat
  if(a)this.flight.call=clamp(1-(a.poseTime-a.call)*2.46)
  this.flight.advance(delta,beat,m)
  this.articulate(beat)
  this.footlights(beat,a)
  if(a&&!photo)this.sparks(a)
  else this.glints.visible=false
 }
}

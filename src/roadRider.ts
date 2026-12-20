import * as T from 'three'
import {Batch} from './geometry'
import {abs,clamp,cos,max,min,Pose,sin,smooth,wrap} from './math'
import {arm,bracket,driveRing,grip,hubB,hubF,pivot,racerFork,racerFrame,spindle,tubular} from './fixedGear'
import {features,tail} from './outingCrew'
import {wheelR} from './pedals'
import {fabric,helmet,jersey,mitt,shoe} from './roadCrew'
import {COACH,PLAYER} from './render'
import type {Driver} from './vehicles'
import type {NetPose} from './link'

const up=new T.Vector3(0,1,0)
const from=new T.Vector3(),to=new T.Vector3(),away=new T.Vector3(),joint=new T.Vector3(),unit=new T.Vector3()
const vector=new T.Vector3()
const shaft=new T.Vector3(0,0,pivot)
type Build=(fn:(b:Batch)=>void)=>T.Mesh
export type Pedallist=Pose&{roll:number;steer:number;effort:number;spin:number;crank:number;kit:number;id:number;v:number}
function connect(m:T.Mesh,a:T.Vector3,b:T.Vector3){
 m.position.copy(a)
 vector.subVectors(b,a)
 m.scale.y=vector.length()
 m.quaternion.setFromUnitVectors(up,vector.normalize())
}
// Two rigid links solve either the knee (bending forward) or the elbow
// (down and out). Chainring and bars own the two ends of each pose.
export function linkJoint(a:T.Vector3,b:T.Vector3,hint:T.Vector3,l:number,r:number){
 unit.subVectors(b,a)
 const d=max(.00001,unit.length()),h=clamp((l*l-r*r+d*d)/(2*d),0,d)
 unit.normalize()
 hint.addScaledVector(unit,-hint.dot(unit)).normalize()
 const height=Math.sqrt(max(.000013,l*l-h*h))
 return joint.copy(a).addScaledVector(unit,h).addScaledVector(hint,height)
}
class Limbs{
 thigh:T.Mesh;shin:T.Mesh;upper:T.Mesh;lower:T.Mesh
 hand:T.Mesh;foot:T.Mesh
 constructor(make:Build,id:number,kit:number,fine:boolean,public j:number,root:T.Group){
  const limb=(k:number)=>make(b=>fabric(b,k,id,kit,fine))
  this.thigh=limb(0);this.shin=limb(1);this.upper=limb(2);this.lower=limb(3)
  this.hand=make(b=>mitt(b,id,kit,fine,j))
  this.foot=make(b=>shoe(b,kit,fine))
  root.add(this.thigh,this.shin,this.upper,this.lower,this.hand,this.foot)
 }
 pose(body:T.Mesh,angle:number,spin:number,first:boolean){
  const j=this.j,shoe=this.foot,crank=spin
  shoe.position.set(j*.11,bracket+j*arm*cos(crank),spindle-j*arm*sin(crank))
  shoe.rotation.x=-.105+.128*j*sin(crank)
  from.set(j*.084,.001,.014).applyQuaternion(body.quaternion).add(body.position)
  to.set(0,.103,.091).applyQuaternion(shoe.quaternion).add(shoe.position)
  linkJoint(from,to,away.set(.065*j,.079,-1),.448,.433)
  connect(this.thigh,from,joint);connect(this.shin,joint,to)
  const m=this.hand
  m.position.set(j*grip[0],grip[1],grip[2]-pivot).applyAxisAngle(up,angle).add(shaft)
  m.rotation.set(.11,angle,.084*j)
  from.set(j*.167,.434,.004).applyQuaternion(body.quaternion).add(body.position)
  to.set(j*.014,.009,.039).applyQuaternion(m.quaternion).add(m.position)
  linkJoint(from,to,away.set(.389*j,-1,.49),.329,.289)
  if(first)joint.set(.336*j,.791,.047)
  connect(this.upper,from,joint);connect(this.lower,joint,to)
  this.upper.visible=!first
 }
}
class Computer{
 private glass:T.Mesh
 private ctx:CanvasRenderingContext2D
 private texture:T.CanvasTexture
 private text=''
 constructor(){
  const panel=document.createElement('canvas')
  panel.width=144;panel.height=176
  this.ctx=panel.getContext('2d')!
  const map=this.texture=new T.CanvasTexture(panel)
  map.colorSpace=T.SRGBColorSpace
  this.glass=new T.Mesh(new T.PlaneGeometry(.081,.094),new T.MeshBasicMaterial({map}))
  this.glass.layers.set(PLAYER)
  this.glass.position.set(0,.975,-.443-pivot)
  this.glass.rotation.x=-1.441
 }
 update(p:Driver,parent:T.Group){
  if(this.glass.parent!==parent)parent.add(this.glass)
  const rpm=Math.round(p.legs.cadence)
  const label=p.kmh+'/'+rpm
  if(label===this.text)return
  this.text=label
  const g=this.ctx
  g.fillStyle='#b2e3bb';g.fillRect(0,0,144,176)
  g.fillStyle='#102523';g.textAlign='center'
  g.fillRect(0,113,144,4)
  g.font='bold 22px Arial'
  g.fillText('KM / H',72,25)
  g.font='bold 97px Arial'
  g.fillText(String(p.kmh).padStart(2,'0'),72,104)
  g.font='bold 49px Arial'
  g.fillText(String(rpm),50,165)
  g.font='bold 20px Arial'
  g.fillText('RPM',117,159)
  this.texture.needsUpdate=true
 }
}
export class RoadRider{
 private computer?:Computer
 root=new T.Group()
 private bars=new T.Group()
 private head=new T.Group()
 private frame=new T.Group()
 private legs:Limbs[]=[]
 private torso!:T.Mesh
 private hair?:T.Mesh
 private front!:T.Mesh
 private back!:T.Mesh
 private gear!:T.Mesh
 private color=-1;private num=-1
 private wheel=0;private stroke=0
 constructor(private mat:T.Material,private fine=false){
  this.root.add(this.frame)
 }
 private dress(id:number,kit:number){
  if(this.color===kit&&this.num===id)return
  this.color=kit;this.num=id
  const g=this.frame
  g.traverse(m=>{if(m instanceof T.Mesh)m.geometry.dispose()})
  g.clear();this.bars.clear();this.head.clear()
  const fine=this.fine
  const make:Build=fn=>{const b=new Batch();fn(b);return b.mesh(this.mat,true)}
  const bars=make(b=>racerFork(b,kit,fine))
  bars.position.z=-pivot;this.bars.position.z=pivot
  this.bars.add(bars)
  this.front=make(b=>tubular(b,fine));this.back=this.front.clone()
  this.back.position.set(0,wheelR,hubB)
  this.front.position.set(0,wheelR,hubF-pivot)
  this.bars.add(this.front)
  this.gear=make(b=>driveRing(b,fine));this.gear.position.set(0,bracket,spindle)
  this.torso=make(b=>jersey(b,id,kit,fine))
  this.head.add(make(b=>helmet(b,id,kit,fine)))
  if(fine)this.head.add(new T.Mesh(features(false),this.mat))
  if(fine||id===2||id===5){
   this.hair=make(b=>tail(b))
   this.hair.position.set(0,.066,.097)
   this.head.add(this.hair)
  }else this.hair=undefined
  this.legs=[1,-1].map(j=>new Limbs(make,id,kit,fine,j,g))
  g.add(this.gear,this.back,this.bars,this.torso,this.head,make(b=>racerFrame(b,kit,fine)))
  if(fine)g.traverse(o=>{o.layers.set(PLAYER);o.layers.enable(COACH)})
 }
 rider(p:Driver,slope:number,t:number,first:boolean,hide:boolean){
  this.root.visible=p.bicycle&&(!hide||first)
  if(!this.root.visible)return
  this.dress(0,p.color%6)
  if(this.fine&&typeof document!=='undefined'){
   this.computer??=new Computer()
   this.computer.update(p,this.bars)
  }
  const steer=p.steering*.44/(1+.146*abs(p.speed))
  this.pose(p,p.roll,p.air||p.onRamp?p.pitch:slope,p.legs.angle,p.wheel,p.frontWheel,steer,p.legs.effort,abs(p.speed),t,first)
 }
 other(q:Pedallist,t:number){
  this.root.visible=true
  this.dress(q.id%6,q.kit%6)
  this.pose(q,q.roll,0,q.crank,q.spin,q.spin,q.steer,q.effort,q.v,t,false)
 }
 client(p:NetPose,id:number,dt:number){
  const v=abs(p.speed)
  this.dress(id%6,p.color%6)
  this.wheel=wrap(this.wheel+dt*p.speed/wheelR)
  this.stroke=wrap(this.stroke+dt*min(10.5,v*2.084))
  this.root.visible=true
  this.pose(p,p.roll||0,p.pitch||0,this.stroke,this.wheel,this.wheel,0,smooth(0,14,v)*.75,v,this.stroke*.243,false)
 }
 private pose(p:Pose,bank:number,pitch:number,angle:number,back:number,front:number,steer:number,demand:number,speed:number,t:number,first:boolean){
  const root=this.root,body=this.torso,head=this.head
  const stand=smooth(.443,.964,demand),pulse=sin(angle),tuck=smooth(1,14,speed)
  const roll=bank+stand*.091*pulse
  root.position.set(p.x,p.y+.023*(1-cos(roll))+.003,p.z)
  root.rotation.set(pitch,-p.yaw,roll,'YXZ')
  this.bars.rotation.y=-steer
  this.back.rotation.x=-back;this.front.rotation.x=-front
  this.gear.rotation.x=-angle
  const shift=sin(2*angle)*tuck,breath=sin(t*3.1+this.num)
  body.position.set(stand*.062*pulse+.008*bank,1.022+.062*stand+(.007+.012*stand)*shift,.227-.118*stand)
  body.rotation.set(-.676-.195*tuck+.145*stand+.012*breath,.054*pulse*tuck-.098*steer,-.316*bank-stand*.114*pulse,'ZXY')
  body.visible=head.visible=!first
  head.position.set(0,.543,-.068).applyQuaternion(body.quaternion).add(body.position)
  head.rotation.set(-.115-.133*tuck+.024*breath,-.434*steer+.082*sin(t*1.574+this.num),-.642*roll)
  if(this.hair)this.hair.rotation.set(.042+tuck*.583+.117*sin(t*8.754),.202*sin(t*5.147)+.373*bank,.074)
  for(const leg of this.legs)leg.pose(body,-steer,angle,first)
 }
}

import * as T from 'three'
import {Batch,type V} from '../../geometry'
import {abs,clamp,cos,decay,dist,heading,lerp,max,min,offset,sin,smooth,turn,wrap} from '../../math'
import type {Motor} from '../../motion'
import type {WingFlight} from '../../aerodynamics'
import {Slipstream} from '../../aerial'
import {linkJoint} from '../../roadRider'
import {beacon,column,bullseye,cloth,wingColors} from '../../wingCloth'
import {burns} from '../airspace'
import {F} from '../fabric'
import {L} from '../optics'
import {B} from '../cut'
import type {Footing} from '../footing'
import type {Performer} from '../performer'
import {stroke} from '../loft'
import type {Stage} from './stage'

type Flight=WingFlight<Footing>
export function rig(id:number){
 const b=new Batch(),c=wingColors[id],dark=0x17232f,ink=0x0c1521,metal=0xa8b7be
 b.oval(0,1.146,.168,.219,.318,.154,dark,F.woven,18,12)
 b.oval(0,1.254,.208,.192,.239,.117,c,F.woven,18,12)
 b.box(0,1.078,.281,.295,.234,.088,ink,F.perforated)
 b.box(0,1.066,.326,.232,.035,.027,c,F.strip)
 for(const s of [-1,1]){
  const strap:V[]=[[s*.16,1.028,.236],[s*.16,1.31,.194],[s*.154,1.51,.072],[s*.121,1.493,-.093],[s*.121,1.333,-.153],[s*.187,1.061,-.127]]
  stroke(b,strap,.036,ink,F.woven,8,20)
  stroke(b,strap.map(([x,y,z])=>[x+s*.032,y,z] as V),.011,c,F.cloth,6,17)
  b.box(.131*s,1.331,-.175,.089,.115,.029,metal,F.silver)
  b.box(.131*s,1.331,-.196,.047,.081,.019,dark,F.rubber)
  b.beam([.131*s,1.362,.288],[0,1.298,.337],.032,0xd5f5ff,F.strip)
  b.box(s*.157,1.052,.303,.039,.198,.04,c,F.cloth)
  b.box(s*.176,.995,-.042,.106,.095,.193,dark,F.rubber)
  b.tube([.116*s,.971,-.151],[.236*s,.975,.036],.026,metal,F.silver)
 }
 b.beam([-.121,1.247,-.168],[.121,1.247,-.168],.038,dark,F.woven)
 b.box(0,1.247,-.185,.072,.044,.018,c,F.steel)
 return b
}

const from=new T.Vector3(),target=new T.Vector3(),hint=new T.Vector3(),bend=new T.Vector3(),delta=new T.Vector3()
const origin=new T.Vector3(),toward=new T.Vector3(),inv=new T.Quaternion()
// Solve the hands in chest space. The elbows can open to follow the
// risers as they bank, while the pilot's legs swing independently.
export function reins(actor:Performer,grips:T.Mesh[]){
 const bones=actor.flex,chest=bones[B.chest]
 chest.updateWorldMatrix(true,false)
 for(const [i,p] of grips.entries()){
  const j=B.armL+i*4,s=i?1:-1
  const a=bones[j],b=bones[j+1],c=bones[j+2]
  from.copy(a.position)
  p.getWorldPosition(target);chest.worldToLocal(target)
  const l=b.position.length(),r=c.position.length()
  delta.subVectors(target,from)
  target.copy(from).addScaledVector(delta,Math.max(.1,Math.min(.997-.065/delta.length(),(l+r-.002)/delta.length())))
  hint.set(s*.95,-1,.041)
  bend.copy(linkJoint(from,target,hint,l,r))
  a.quaternion.setFromUnitVectors(origin.copy(b.position).normalize(),toward.subVectors(bend,from).normalize())
  b.quaternion.setFromUnitVectors(origin.copy(c.position).normalize(),
   toward.subVectors(target,bend).normalize().applyQuaternion(inv.copy(a.quaternion).invert()))
  c.rotation.set(.098,-.19*s,.081*s)
  bones[j+3].rotation.set(.01,0,-1.117*s)
 }
}

export class SailShot{
 private body=new T.Group()
 private belts=new T.Group()
 private pack:T.Mesh
 private grips:T.Mesh[]=[]
 private sail:T.Mesh
 private rings:T.Mesh[]=[]
 private winds:T.Mesh[]=[]
 private pulse:T.Mesh
 private trails=new T.Group()
 private ribbons:Slipstream[]=[]
 private markers=new T.Group()
 private swing=0
 private yaw=0
 private tilt=0
 private view=-1
 private eye=new T.Vector3()
 private prior=-1
 constructor(readonly s:Stage,readonly a:Flight,readonly p:Motor){
  const {scene}=s
  scene.add(this.body,this.trails,this.markers)
  this.body.add(this.sail=s.model(cloth(a.id),true),this.belts)
  this.belts.add(this.pack=s.model(rig(a.id),true))
  for(const h of [-1,1]){
   const b=new Batch()
   b.tube([-.09,0,0],[.09,0,0],.025,0x161e2b,F.rubber,10)
   for(const k of [-1,1])b.beam([k*.081,0,0],[.024*h,.26,.101],.012,0xffb33f,F.woven)
   b.oval(0,0,.003,.031,.032,.026,0xfd9a3c,F.brass,8,5)
   const m=s.model(b,true)
   this.body.add(m);this.grips.push(m)
   this.ribbons.push(new Slipstream(this.trails,h,[5.745,4.604,1.634],1.193))
  }
  for(const m of this.trails.children)m.layers.set(L.ghost)
  if(!a.free){
   for(const [j,g] of a.gates.entries()){
    const m=s.model(beacon(!!g.up,false),true)
    m.scale.setScalar(g.r);m.position.set(g.x,g.y,g.z)
    m.rotation.set(0,-g.yaw,0,'YXZ')
    this.markers.add(m);this.rings[j]=m
   }
   const f=s.a.i.pavement
   this.markers.add(s.model(bullseye(a,(x,z)=>f.at(x,z)),true))
  }
  this.pulse=s.model(beacon(false,true),true)
  this.markers.add(this.pulse)
  const m=s.model(column(),true)
  for(let i=0;i<a.thermal.length+(a.free?burns.length:0);i++){
   const v=i===0?m:m.clone()
   this.winds.push(v);this.markers.add(v)
  }
 }
 private field(){
  const {p,a}=this,t=a.time
  this.rings.forEach((v,j)=>{v.visible=j>a.index&&j-a.index<=4})
  const g=a.gates[a.index]
  this.pulse.visible=!a.free&&!!g
  if(this.pulse.visible){
   const m=this.pulse
   if(this.prior!==a.index){
    if(this.prior<0||!!g.up!==!!a.gates[this.prior].up){
     m.geometry.dispose()
     m.geometry=beacon(!!g.up,true).geometry(true)
    }
    m.position.set(g.x,g.y,g.z)
    m.scale.setScalar(g.r)
    this.prior=a.index
   }
   m.rotation.set(0,-g.yaw,g.up?0:t*.231,'YXZ')
  }
  this.winds.forEach((m,i)=>{
   const q=a.thermal[i],xy=burns[i-a.thermal.length]
   const c=q?offset(q,q.yaw,10):{x:xy[0],z:xy[1]}
   m.visible=dist(c,p)<(a.free?501:329)
   if(!m.visible)return
   const size=q?q.r:18
   m.position.set(c.x,(q?q.y+14:109)+2.41*sin(t*1.28+i*.45),c.z)
   m.scale.set(size*.774,q?41:103,size*.774)
   m.rotation.y=-t*.689+i*.31
  })
 }
 drag(dx:number,dy:number){
  const a=this.a
  a.orbit=5.8;a.angle+=dx*.004;a.tilt=clamp(a.tilt+dy*.0034,-1.19,1.532)
 }
 draw(dt:number,clear:boolean){
  const {s,a,p,body,sail}=this,helmet=a.view===1,t=s.a.i.clock
  s.reflow()
  const calm=a.finished?smooth(1.37,.08,a.grace):1
  const air=smooth(0,1.193,a.time)*smooth(.01,2.932,a.height)*calm
  const shift=.043+.033*air*sin(t*1.21)+.019*air*sin(t*3.97)
  body.position.set(p.x,p.y+shift,p.z)
  body.rotation.y=-p.yaw
  body.visible=!helmet
  this.swing=decay(this.swing,a.roll*.911,3.69,dt)
  this.belts.rotation.set(-.114*air-.051*p.pitch,0,-.219*this.swing*air,'YXZ')
  sail.rotation.set(-.11*p.pitch-.075*a.flare+.016*sin(t*2.84)+1.19*(1-calm),0,-a.roll*.772*air+.021*sin(t*.926),'ZXY')
  sail.scale.set(.93+.07*calm+.005*cos(2.29*t),(.982+.019*sin(t*1.29))*(.551+.449*calm),.955+.045*cos(t*2.51))
  sail.position.set(-a.roll*air*.344,0,(1-calm)*.691)
  for(const [j,grip] of this.grips.entries()){
   const side=j?1:-1,brake=clamp(a.bank*side*.824+a.flare*.899)
   grip.position.set(.339*side-.19*a.roll,1.662-.312*brake-.042*air,-.257-.053*brake)
   grip.rotation.z=-a.roll*.36+side*.131
  }
  this.trails.visible=a.go&&!helmet&&!a.finished
  if(this.trails.visible)for(const b of this.ribbons)b.update(sail,dt,a.time<.177||this.view<0,a.time)
  this.markers.visible=!clear&&!a.finished
  if(this.markers.visible)this.field()
  const side=a.view===2,orbit=a.orbit>0,reset=this.view!==a.view
  const speed=clamp((a.speed-12)/18)
  const course=a.free||!a.go||a.finished?p.yaw:p.yaw+clamp(wrap(heading(p,a.target)-p.yaw),-.41,.41)*.34
  const yaw=orbit?a.angle:side?p.yaw+1.216+.443*sin(.31*a.time):helmet?p.yaw:course
  const pitch=orbit?a.tilt:side?.096+.193*sin(a.time*.274+.77):helmet?.064-p.pitch*.776:
   a.go?.191-clamp(p.pitch,-.491,.284)*.548:.141
  this.view=a.view
  this.yaw=reset?yaw:turn(this.yaw,yaw,orbit?19:helmet?19:side?3.7:8.1,dt)
  this.tilt=reset?pitch:decay(this.tilt,pitch,orbit?17:5.34,dt)
  if(!orbit){a.angle=this.yaw;a.tilt=this.tilt}
  const cam=s.camera,ratio=cam.aspect,slim=clamp((1.26-ratio)*1.34)
  const arm=helmet?0:(side?18.51:11.643)+slim*9.15+speed*1.198
  const focus=helmet?1.64:3.889
  const eye=offset(p,this.yaw,-arm*cos(this.tilt))
  let h=p.y+focus+arm*sin(this.tilt)
  if(!helmet)h=max(h,s.a.i.pavement.at(eye.x,eye.z)+1.89)
  const look=offset(p,this.yaw,helmet?12:0)
  this.eye.set(look.x,p.y+focus-(helmet?12*Math.tan(this.tilt):.327),look.z)
  cam.position.set(eye.x,h,eye.z)
  cam.lookAt(this.eye)
  if(!s.a.g.reduced)cam.rotateZ(-this.swing*(helmet?.429:side?.077:.107))
  cam.fov=(side?48:helmet?84:59)+speed*6.53+slim*14
  cam.updateProjectionMatrix()
  s.focus.set(p.x,p.y,p.z)
  s.moving={yaw:this.yaw,mirror:-1.37}
  s.draw(dt,actor=>{
   if(helmet)return
   const m=actor.group
   m.visible=true
   m.position.copy(body.position)
   m.quaternion.copy(body.quaternion).multiply(this.belts.quaternion)
   this.pack.scale.setScalar(actor.scale)
   actor.pose({clock:t,phase:a.time,speed:0,seated:air,look:-.354*a.bank,pitch:.164*air})
   const b=actor.flex
   b[0].position.set(0,actor.cut.pelvis-.016-.025*air,0)
   for(let n=0;n<2;n++){
    const k=B.thighL+3*n,u=n?1:-1
    b[k].rotation.x=lerp(b[k].rotation.x,.941+.114*u+.116*sin(a.time*2.35+u),air)
    b[k+1].rotation.x=lerp(b[k+1].rotation.x,-.596+.094*u,air)
    b[k+2].rotation.x=lerp(b[k+2].rotation.x,-.212,air)
   }
   reins(actor,this.grips)
  })
 }
}

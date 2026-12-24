import * as T from 'three'
import {clamp,cos,decay,heading,max,min,offset,sin,smooth,TAU,turn} from './math'
import type {Sparring} from './spar'

export class SparView{
 private time=0
 private last?:Sparring
 private yaw=0
 private reach=0
 private sparks=new T.Group()
 private feet:T.Mesh[]=[]
 private glow=new T.MeshBasicMaterial({color:0xffcd7d,depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide})
 private burst=new T.Mesh(new T.RingGeometry(.85,1,28),this.glow)
 private ray=new T.MeshBasicMaterial({color:0xffd95e,depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 constructor(private d:{scene:T.Object3D;camera:T.PerspectiveCamera},FX:number,SMALL:number){
  const blob=new T.CircleGeometry(1,24)
  for(let j=0;j<4;j++){
   const o=new T.Mesh(blob,new T.MeshBasicMaterial({color:0x0a0a12,transparent:true,opacity:j%2?.17:.34,depthWrite:false}))
   o.layers.set(SMALL);o.rotation.x=-Math.PI*.5;d.scene.add(o);this.feet.push(o)
  }
  const shape=new T.ConeGeometry(.016,.24,4)
  for(let i=0;i<13;i++)this.sparks.add(new T.Mesh(shape,this.ray))
  for(const o of this.sparks.children)o.layers.set(FX)
  this.sparks.layers.set(FX);this.burst.layers.set(FX)
  d.scene.add(this.sparks,this.burst)
 }
 update(s:Sparring|undefined,dt:number,shake:boolean){
  for(const f of this.feet)f.visible=!!s
  this.burst.visible=this.sparks.visible=false
  if(!s){this.last=undefined;return}
  const a=s.me,b=s.foe,cam=this.d.camera
  for(const [i,o] of this.feet.entries()){
   const p=i<2?a:b
   o.position.set(p.x,.258,p.z)
   o.scale.set(i%2?.439:.246,i%2?.536:.35,1)
   o.rotation.z=-p.yaw
  }
  const wide=clamp((cam.aspect-.54)/1.22)
  const dist=3.769+max(0,s.gap-1.49)*(.51+.952*(1-wide))+(1-wide)*1.312
  const target=heading(a,b)-Math.PI/2
  this.time+=dt
  if(this.last!==s){this.yaw=target;this.reach=dist}
  this.last=s
  this.yaw=turn(this.yaw,target,7.17,dt)
  this.reach=decay(this.reach,dist+(s.intro>0?min(1.67,s.intro*1.44):0),6.94,dt)
  const center={x:(a.x+b.x)*.5,z:(a.z+b.z)*.5}
  const flash=s.impact
  const power=flash?Math.pow(1-clamp(flash.age/.235),2)*flash.force:0
  const kick=shake?power*.052:0
  const pos=offset(center,this.yaw,-this.reach+.224*power)
  cam.position.set(pos.x+sin(123*this.time)*kick,1.646+.034*sin(this.time*1.481)+.312*clamp(s.intro)+cos(114*this.time)*kick,pos.z)
  cam.lookAt(center.x,1.069+.041*(1-wide),center.z)
  cam.fov=46.213+11.86*(1-wide)+3.2*smooth(2.33,4.76,s.gap)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  if(!flash||flash.age>.289)return
  const t=clamp(flash.age/.289),u=Math.sqrt(t)
  const color=flash.parry?0x51ffe5:flash.guard?0x97c7ff:flash.dealt?0xffba38:0xff4528
  this.ray.color.setHex(color);this.glow.color.setHex(color)
  this.ray.opacity=1.24*(1-t);this.glow.opacity=(flash.parry?.99:.624)*(1-u)
  this.burst.position.set(flash.x,flash.y,flash.z)
  this.burst.quaternion.copy(cam.quaternion)
  this.burst.translateZ(.361)
  this.burst.scale.setScalar((.041+u*.43)*flash.force)
  this.sparks.position.copy(this.burst.position);this.sparks.quaternion.copy(cam.quaternion)
  this.burst.visible=this.sparks.visible=true
  for(const [i,ray] of this.sparks.children.entries()){
   const a=i*TAU/13+.26*sin(24*i)
   const r=(.13+u*(.246+((i*7)%5)*.102))*flash.force
   ray.position.set(r*cos(a),r*sin(a)-t*t*.266,.037)
   ray.rotation.z=a-Math.PI*.5
   ray.scale.setScalar((.61+.52*(i%3))*(1-t)*flash.force)
  }
 }
}

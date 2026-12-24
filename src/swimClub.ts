import * as T from 'three'
import {abs,clamp,cos,dist2,floor,lerp,max,mod,sin,smooth} from './math'
import {baths} from './townPlan'
import {depth,length,surface} from './bathPlan'
import type {Cast} from './cast'
import type {Driver} from './vehicles'
type Display=Pick<import('./sg/venues/build').RoomDisplay,'scene'|'camera'>&{uniforms:Record<string,T.IUniform>}
import {laneColors,mine,ShortCourse,Swimmer} from './shortCourse'
import {swimmerPose} from './swimPose'

const obj=new T.Object3D()
function drift(s:Swimmer,t:number){
 const k=(t+17.53*s.id)*(1.267+s.id*.074)
 s.ready=true;s.dive=3;s.path=mod(k,2*length)
 s.lap=floor(s.path/length)
 s.kick=k*8.357
 s.angle=k*3.481
 s.jet=.468+.115*cos(s.angle*2)
 s.velocity=1.267+s.id*.074
 s.age=.3;s.strokes=5
}
// The bubbles run on a repeatable local phase to keep an interrupted shot
// continuous when the camera changes, without a particle history buffer.
function swarm(d:Display,n:number,opacity:number,hole=false){
 const g=hole?new T.RingGeometry(.896,1,26):new T.SphereGeometry(1,6,4)
 const s=new T.MeshBasicMaterial({color:hole?0xbbeeff:0xe2ffff,transparent:true,opacity,side:T.DoubleSide,depthWrite:false})
 s.forceSinglePass=true
 const m=new T.InstancedMesh(g,s,n)
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
 d.scene.add(m);return m
}
export class SwimClub{
 private practice=[0,1,3,5].map(id=>new Swimmer(id,1))
 private foam:T.InstancedMesh
 private spray:T.InstancedMesh
 private rings:T.InstancedMesh
 constructor(private d:Display){
  this.foam=swarm(d,384,.293);this.spray=swarm(d,472,.543)
  this.rings=swarm(d,82,.44,true)
 }
 camera(a:ShortCourse,shake:boolean){
  const s=a.me,cam=this.d.camera,oriented=cam.aspect<1,ratio=clamp(1.1-cam.aspect)
  const dive=s.ready?smooth(.078,.87,s.dive):0
  const flip=smooth(0,1,s.ageTurn/(s.turn+s.ageTurn||1))
  const swivel=s.turn>0?Math.PI*(s.lap+flip):Math.PI*s.lap
  const delay=a.mode==='finish'?smooth(0,1.76,a.arrival):0
  const yaw=swivel+delay*1.812
  const roll=shake?.031*sin(s.kick)*dive:0
  const x=s.x,z=s.z,y=lerp(1.646,.317,dive)
  let fov=51.31+ratio*22
  const behind=4.586+ratio*2.074+.776*(1-dive)
  let cx=x+sin(yaw)*behind,cy=2.523+roll+.623*(1-dive)+delay*1.331,cz=z+cos(yaw)*behind
  let tx=x-sin(yaw)*.84,ty=y,tz=z-cos(yaw)*.895
  if(a.camera===1){
   cx=x+4.873+ratio*1.45;cy=1.449+.494*(1-dive);cz=z+1.687*cos(yaw)
   tx=x;ty=y;tz=z-.536*cos(yaw)
   fov=oriented?61:37.16
  }else if(a.camera===2){
   cx=baths.x;cz=baths.z+.286;cy=29.62;tx=cx;tz=baths.z;ty=0
   fov=62.23+ratio*17
  }else if(a.camera===3){
   const lens=.693+.084*sin(s.angle)
   cx=x-lens*sin(swivel);cz=z-lens*cos(swivel)
   cy=y+.292+.072*cos(s.angle*2)*dive+roll
   tx=cx-sin(swivel)*5;tz=cz-cos(swivel)*5;ty=cy+.09-.37*(1-dive)
   fov=77.52+ratio*23
  }
  cam.position.set(cx,cy,cz);cam.lookAt(tx,ty,tz);cam.fov=fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 private droplet(set:T.InstancedMesh,x:number,y:number,z:number,w:number,h:number,r:number){
  obj.position.set(x,y,z);obj.scale.set(w,h,r)
  obj.rotation.set(set===this.rings?-Math.PI*.5:0,0,0)
  obj.updateMatrix();set.setMatrixAt(set.count++,obj.matrix)
 }
 private disturbance(a:Swimmer,t:number,near:boolean){
  if(!a.ready||a.dive<.445||a.finish)return
  const x=a.x,y=surface,z=a.z,d=a.direction
  const splash=sin(Math.PI*clamp((a.dive-.458)/.812))
  const churn=smooth(.643,.041,a.ageTurn)
  const f=max(a.jet,splash,churn)
  const zpad=(p:number)=>clamp(p,baths.z-depth+.098,baths.z+depth-.098)
  const force=clamp((.578+f*.611)*smooth(.451,.641,a.dive),0,1.147)
  this.d.uniforms.uLaneTrail.value[a.id].set(a.z,d,force,a.angle)
  if(near)for(let i=0;i<56;i++){
   const k=i*17.63+a.id*4.847
   const u=mod(t*1.899+k*.286,1)
   const dx=sin(k)*(.117+.251*u+.098*f)
   const size=(1-u)*(.031+.022*sin(k*3.217))
   const h=u*(1-u)*(.134+.418*f)*(.51+.499*cos(k))
   this.droplet(this.foam,x+dx,y+h,zpad(z+d*(.67+u*.827)),size,.006+size*.394,size*(1.13+u*1.71))
  }
  for(const j of [-1,1]){
   const swing=sin(a.angle+(j>0?Math.PI:0))
   const power=max(splash,churn,smooth(.1,.94,swing)*f*.757)
   const hand=x+j*(.291+.063*cos(a.angle))
   const at=zpad(z-d*(.473+.375*cos(a.angle+(j>0?Math.PI:0))))
   this.droplet(this.rings,hand,y+.021,at,.173+.27*power,.137+.251*power,1)
   if(!near||power<.11)continue
   for(let i=0;i<26;i++){
    const k=i*4.173+7*j+a.id*3,life=mod(t*2.028+k*.635,1)
    const h=life*(1-life)*(.316+power*(1.71+1.263*sin(k)))
    const r=(.012+.009*sin(k*.277))*(1-life*.744)*(.64+power*.758)
    const px=hand+j*.414*power*life+.347*sin(k*1.775)*life
    this.droplet(this.spray,px,y+h,zpad(at+d*life*(.7+sin(k))),r,r*1.227,r)
   }
  }
 }
 race(a:ShortCourse){
  const clouds=[this.foam,this.spray,this.rings]
  for(const q of this.d.uniforms.uLaneTrail.value)q.set(0,0,0,0)
  for(const k of clouds)k.count=0
  for(const s of a.field)this.disturbance(s,a.poseTime,true)
  for(const k of clouds){k.visible=k.count>0;k.instanceMatrix.needsUpdate=true}
 }
 draw(cast:Cast,p:Driver,a:ShortCourse|undefined,t:number,hour:number){
  const clouds=[this.foam,this.spray,this.rings],camera=this.d.camera.position
  const distance=dist2(camera,baths)
  const visible=!!a||distance<68**2&&hour>6.335&&hour<22.41
  for(const k of clouds){k.visible=visible;k.count=0}
  for(const q of this.d.uniforms.uLaneTrail.value)q.set(0,0,0,0)
  if(!visible)return
  const time=a?a.poseTime:t
  for(const s of a?a.field:this.practice){
   if(!a){
    drift(s,t+s.id*2.113)
    if(p.swim>.02&&abs(p.x-s.x)<1.065&&abs(p.z-s.z)<3.982)continue
   }
   const close=!!a||distance<34**2
   if(!a||a.camera!==3||s.id!==mine){
    cast.swimmer(s.id,laneColors[s.id],s.velocity)
    swimmerPose(cast,s,a?a.time:t,a?.mode==='count')
   }
   this.disturbance(s,time,close)
  }
  for(const k of clouds){k.visible=k.count>0;k.instanceMatrix.needsUpdate=true}
 }
}

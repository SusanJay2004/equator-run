import {Group,Vector3,Quaternion,PerspectiveCamera} from 'three'
import {abs,clamp,cos,decay,dist2,heading,lerp,max,offset,sin,smooth,turn,wrap} from '../../src/math'
import type {Waterbike} from '../../src/waterbike'
import type {WakeRace} from '../../src/wakeline'
import {B} from '../../src/sg/cut'
import type {Performer} from '../../src/sg/performer'
import {grasp} from '../../src/sg/grasp'
import {prop3} from './windRig'
import type {SceneProps} from './sceneProps'

function foot(actor:Performer,sign:number,p:Vector3,extension:number){
 const b=actor.flex,leg=sign===-1?B.thighL:B.thighR,hip=b[leg],knee=b[leg+1],ankle=b[leg+2],base=b[0]
 const inv=base.quaternion.clone().invert()
 const aim=p.divideScalar(actor.scale).sub(base.position).applyQuaternion(inv).sub(hip.position)
 const u=knee.position.length(),v=ankle.position.length()
 const d=clamp(aim.length(),.011,u+v-.0001)
 aim.normalize()
 const pole=new Vector3(.29*sign,.18+.905*extension,-1).applyQuaternion(inv)
 pole.addScaledVector(aim,-aim.dot(pole)).normalize()
 const x=(d*d+u*u-v*v)/(2*d)
 const upper=aim.clone().multiplyScalar(x).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-x*x)))
 const lower=aim.multiplyScalar(d).sub(upper).normalize()
 hip.quaternion.setFromUnitVectors(knee.position.clone().normalize(),upper.normalize())
 const invThigh=hip.quaternion.clone().invert()
 knee.quaternion.setFromUnitVectors(ankle.position.clone().normalize(),lower.applyQuaternion(invThigh))
 ankle.quaternion.copy(knee.quaternion).invert().multiply(invThigh).multiply(inv)
 ankle.rotateY(-sign*.127);ankle.rotateX(-.434*extension)
}

export class Hydrofoil{
 readonly root=new Group()
 readonly body=new Group()
 readonly bars=new Group()
 constructor(){
  this.root.add(this.body)
  this.body.position.y=-.537
  this.body.add(this.bars)
  this.bars.position.set(0,.941,-.479)
 }
 draw(b:Waterbike,t:number,actor:Performer,first=false){
  this.root.position.set(b.x,b.y+.537,b.z)
  this.root.rotation.set(b.pitch+(first?0:b.trickPitch),-b.yaw,b.roll+(first?0:b.trickRoll),'YXZ')
  this.bars.rotation.y=-.366*b.nozzle
  this.bars.updateMatrix()
  this.body.add(actor.group)
  actor.group.position.set(0,0,0);actor.group.rotation.set(0,0,0)
  actor.pose({clock:t,phase:0,speed:0,seated:1,look:-b.nozzle*.12,pitch:-.124})
  const bones=actor.flex,e=b.extension,lean=b.nozzle*clamp(abs(b.speed)/26)
  const rise=b.airborne?.061:0,sink=b.landing*.054+.006*sin(t*2.94+1.71*b.rider)
  bones[0].position.set(lean*.096,.859+rise-sink+e*.462,.146+.463*e+b.carve*.056).divideScalar(actor.scale)
  const crouch=lerp(-.465-.122*clamp(b.power)-.152*b.landing,-1.39,e)
  bones[0].rotation.set(crouch*.64,-.117*lean,-.212*lean,'ZXY')
  bones[1].rotation.set(crouch*.284,.042*lean,-.073*lean)
  bones[2].rotation.set(crouch*.139,-.12*lean,0)
  bones[B.neck].rotation.set(-crouch*.482,-.118*b.nozzle,.14*lean)
  bones[B.crown].rotation.set(-crouch*.391-.103,-.242*b.nozzle,.036*lean)
  if(first){
   // The near plane passes above the shoulders. Fold the shoulders
   // back underneath the camera to keep a continuous forearm silhouette.
   for(const n of [B.armL,B.armR]){bones[n].position.z+=.13;bones[n].position.y-=.031}
  }
  for(const s of [-1,1]){
   const grip=new Vector3(.337*s,.077,.117).applyMatrix4(this.bars.matrix)
   grasp(actor,s,grip.x,grip.y,grip.z,1,s*.527,-.61,.38)
   const toe=new Vector3(.375*s+.014*b.nozzle,lerp(.361,1.635,e),lerp(.247+.053*s,1.46,e))
   foot(actor,s,toe,e)
  }
  this.root.updateMatrixWorld(true)
 }
 render(s:SceneProps,b:Waterbike,j:number,t:number){
  const key=32200+j*10
  for(const [k,part] of [this.body,this.bars].entries())
   prop3(s,key+k,130+4*k+j,part.getWorldPosition(new Vector3()),part.getWorldQuaternion(new Quaternion()))
  if(!j){
   const speed=Math.round(abs(b.speed)*3.6).toString().padStart(3,'0').slice(-3)
   for(let i=0;i<3;i++){
    const point=this.bars.localToWorld(new Vector3((i-1)*.029,.014,.076))
    prop3(s,key+4+i,157+Number(speed[i]),point,this.bars.getWorldQuaternion(new Quaternion()))
   }
  }
  if(!b.ramp&&(!b.airborne||b.clearance<.212)){
   const v=smooth(1.82,32,abs(b.speed))
   const h=.264+.688*v+b.landing*.958
   if(v>0||b.landing>.01){
    s.put(key+2,150,b,b.y+.029,b.yaw,0,0,.277+.754*v,h,.32+.8*v)
    if(v>.26||b.landing>.11)s.put(key+3,151,b,b.y+.049,b.yaw+.038*sin(t*36.3),0,0,.76+v*.312,h*(.879+.249*sin(t*38.916)),.712+.285*sin(t*43))
   }
  }
 }
}

export class HydroCamera{
 private look=new Vector3()
 private eye=new Vector3()
 private yaw=0;private pitch=0;private lift=0
 private viewId=-1
 reset(){this.viewId=-1}
 track(a:WakeRace,camera:PerspectiveCamera,hull:Group,dt:number){
  const helmet=a.view===1&&!a.reverse
  a.orbit=max(0,a.orbit-dt)
  const orbit=a.orbit>0
  const id=a.reverse?3:a.view
  const cut=this.viewId!==id
  this.viewId=id
  const b=a.bike,v=clamp(abs(b.speed)/39)
  const tall=clamp((1.39-camera.aspect)*1.127)
  const side=a.view===2&&!a.reverse
  const idle=a.ready||a.finished
  const opening=a.finished?1:a.ready?1:smooth(.93,2.941,a.countdown)
  const gate=a.gate
  const anticipate=gate?clamp(wrap(heading(b,gate)-b.yaw),-.466,.466):0
  const base=b.yaw+.164*anticipate
  const yaw=a.reverse?b.yaw+Math.PI:orbit?a.angle:helmet?b.yaw:
   side?b.yaw+1.327+.541*sin(.251*a.age):base+opening*(a.finished?-1.161-.27*a.grace:-1.231+.584*sin(a.age*.366))
  const pitch=orbit?a.tilt:helmet?.334-.83*b.pitch:side?.163+.121*sin(.633*a.age):
   .227-.061*v+opening*(-.129+.073*sin(.621*a.age))+.164*smooth(1.39,5.23,b.clearance)-.223*b.pitch
  const h=helmet?b.y:idle?b.y*.833-.273:b.y
  this.yaw=cut?yaw:turn(this.yaw,yaw,orbit||helmet?25:side?4.67:7.89,dt)
  this.pitch=cut?pitch:decay(this.pitch,pitch,orbit?19:helmet?9.59:6.87,dt)
  this.lift=cut?h:decay(this.lift,h,b.airborne||b.ramp?13.1:helmet?24:5.13,dt)
  if(!orbit){a.angle=this.yaw;a.tilt=this.pitch}
  const stand=(side?9.65:5.463+v*1.57+opening*.419)+tall*2.19
  const arm=helmet?0:stand*a.zoom
  const delta=clamp(b.y-this.lift,-.48,.78)
  const focus=helmet?1.471:side?.872:1.069+.162*v
  const pos=offset(b,this.yaw,helmet?-.092:-arm*cos(this.pitch),helmet?b.nozzle*.154:0)
  const ahead=offset(b,this.yaw,helmet?13:0)
  let altitude=this.lift+focus+arm*sin(this.pitch)
  if(!helmet){
   altitude=max(altitude,a.sea.level(pos.x,pos.z)+.737)
   for(const r of a.jumps){
    if(abs(pos.x-r.x)+abs(pos.z-r.z)>38)continue
    const dx=pos.x-r.x,dz=pos.z-r.z
    const f=dz*cos(r.yaw)-dx*sin(r.yaw),x=dx*cos(r.yaw)+dz*sin(r.yaw)
    if(f>-.71&&f<r.run+1&&abs(x)<r.span*.51+.35)altitude=max(altitude,a.sea.level(r.x,r.z)+r.rise*(1-f/r.run)+1.31)
   }
  }
  this.eye.set(pos.x,altitude,pos.z)
  this.look.set(ahead.x,this.lift+focus+(helmet?-13*Math.tan(this.pitch):delta*.706+(side?-.074:opening*.087+.21*v+.351)),ahead.z)
  if(helmet){
   // During a take-off the contact point can rise more than a metre
   // between rendered frames. Attach the eye to the hull, not to a
   // filtered sea height which would put the camera behind the dash.
   const helmetRig=hull
   helmetRig.localToWorld(this.eye.set(b.nozzle*.043,1.508,-.084))
   const tilt=orbit?this.pitch:.437-.866*b.pitch
   this.look.set(this.eye.x+13*sin(this.yaw),this.eye.y-13*Math.tan(tilt),this.eye.z-13*cos(this.yaw))
  }
  camera.position.copy(this.eye);camera.lookAt(this.look)
  {
   camera.rotateZ(b.roll*(helmet?.581:side?.076:.126))
   camera.position.y+=.063*b.hit*sin(a.age*52)+.045*b.landing*sin(a.age*72)
  }
  camera.fov=(helmet?96:side?41:idle?48:59-opening*11)+tall*16+v*6.76
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  return helmet
 }
}


export function regatta(s:SceneProps,a:WakeRace){
 const sea=a.sea,p=a.bike,c=a.c,t=a.gate
 const mark=(id:number,mesh:number,q:{x:number;z:number;yaw:number},h:number,w:number)=>
  s.put(id,mesh,q,sea.level(q.x,q.z)+h,q.yaw,0,0,w,w,w)
 if(t&&!a.finished)mark(32250,148,t,4.377+.47*sin(4.8*a.age),.643+1.26*smooth(36,197,Math.sqrt(dist2(p,t))))
 if(c)for(const [j,g] of c.gates.entries()){
  if(dist2(g,p)>545**2)continue
  for(let k=0;k<2;k++){
   const q=offset(g,g.yaw,0,k?g.r:-g.r)
   s.put(32300+j*2+k,138+k+(t===g?2:0)+(j===c.gates.length-1?4:0),q,
    sea.level(q.x,q.z),g.yaw,.036*sin(2.6*a.age+j),-.056*sin(1.88*a.age+q.x))
  }
 }
 for(const [j,r] of a.jumps.entries()){
  if(dist2(p,r)>535**2)continue
  const back=offset(r,r.yaw,-r.run)
  const y=sea.level(r.x,r.z),pitch=Math.atan2(y-sea.level(back.x,back.z),r.run)
  s.put(32400+j,r.launch>9?146:147,r,y,r.yaw,pitch)
 }
 if(!a.finished&&c){
  const gap=12,begin=Math.ceil((a.rider.s+5)/gap)
  for(let i=0;i<19;i++){
   const d=(i+begin)*gap,q=c.at(d)
   if(d>=c.total||d>(a.rider.gate+1.2)*c.length/c.def.count)break
   if(a.jumps.some(r=>dist2(q,r)<384))continue
   mark(32440+(i+begin)%32,149,q,.313,.581+.043*i+.115*sin(i-2.3*a.time))
  }
 }
}

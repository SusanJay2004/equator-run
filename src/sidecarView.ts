import * as T from 'three'
import {Batch,V} from './geometry'
import {abs,clamp,cos,decay,lerp,min,max,sin,smooth} from './math'
import {COACH,PLAYER} from './render'
import {driverX,chairX,sideX,axleY,aft,fore,outboard,pivotZ,scooterShell,bars,limePaint,screenRim,wireWheel} from './rattan'
import {cameraBox,features,forearm,halfHelmet,headAt,seatedTraveller,shoulder,tail} from './outingCrew'
import type {Driver} from './vehicles'

type MeshMaker=(fn:(b:Batch)=>void)=>T.Mesh
const up=new T.Vector3(0,1,0)
const from=new T.Vector3(),to=new T.Vector3(),elbow=new T.Vector3()
const axis=new T.Vector3(),bend=new T.Vector3()
function bone(obj:T.Mesh,a:T.Vector3,b:T.Vector3){
 obj.position.copy(a)
 axis.copy(b).sub(a)
 obj.scale.y=axis.length()
 obj.quaternion.setFromUnitVectors(up,axis.normalize())
}
// Two-link arm. The elbow swings down and out, while the wrists stay on the
// grips or viewfinder even as the bars and the camera pivot.
class Sleeve{
 upper:T.Mesh;lower:T.Mesh
 constructor(make:MeshMaker,public s:number,public passenger:boolean,root:T.Group){
  this.upper=make(b=>forearm(b,passenger,false))
  this.lower=make(b=>forearm(b,passenger,true))
  root.add(this.upper,this.lower)
 }
 solve(palm:V){
  from.set(...shoulder(this.passenger,this.s));to.set(...palm)
  axis.subVectors(to,from)
  const reach=axis.length(),height=Math.sqrt(max(.001,.298**2-(reach/2)**2))
  axis.normalize()
  bend.set(this.s*.36,-1,.323)
  bend.addScaledVector(axis,-axis.dot(bend)).normalize()
  elbow.copy(from).lerp(to,.5).addScaledVector(bend,height)
  bone(this.upper,from,elbow);bone(this.lower,elbow,to)
 }
}
function shield(){
 const g=new T.BufferGeometry(),array:number[]=[],index:number[]=[]
 for(let j=0;j<=22;j++){
  const [x,y,z]=screenRim(j/22)
  array.push(x+chairX,.696,z-.026,x+chairX,y,z)
  const a=2*j
  if(j<22)index.push(a,a+1,a+2,a+1,a+3,a+2)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(array,3))
 g.setIndex(index);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,color:0xc9fbfa,opacity:.127,depthWrite:false,side:T.DoubleSide}))
 m.renderOrder=2
 return m
}
export class SidecarView{
 root=new T.Group()
 private group=new T.Group()
 private steering=new T.Group()
 private fork:T.Mesh;private deck:T.Mesh
 private wheels:T.Mesh[]=[]
 private crew:T.Group[]=[]
 private locks:T.Mesh
 private camera:T.Mesh
 private sleeves:Sleeve[]=[]
 private painted=-1
 private last=0;private angle=0;private lift=0
 private mirrors=new T.Group()
 private dials=new T.Group()
 private needle:T.Mesh
 constructor(material:T.Material,rear:T.Texture){
  const g=this.group
  const make:MeshMaker=fn=>{const b=new Batch();fn(b);return b.mesh(material,true)}
  this.root.add(g)
  this.deck=new T.Mesh(new T.BufferGeometry(),material)
  this.fork=new T.Mesh(new T.BufferGeometry(),material)
  this.fork.position.set(0,0,-pivotZ)
  this.steering.position.set(driverX,0,pivotZ)
  this.steering.add(this.fork)
  g.add(this.deck,this.steering,shield())
  const tyre=make(b=>wireWheel(b,true))
  for(const [x,z] of [[driverX,fore],[driverX,aft],[sideX,outboard]]){
   const wheel=tyre.clone()
   if(z===fore){wheel.position.set(0,axleY,z-pivotZ);this.steering.add(wheel)}
   else{wheel.position.set(x,axleY,z);g.add(wheel)}
   this.wheels.push(wheel)
  }
  for(const mate of [false,true]){
   g.add(make(b=>seatedTraveller(b,mate)))
   const head=new T.Group()
   head.position.set(...headAt(mate))
   head.add(new T.Mesh(features(mate),material),make(b=>halfHelmet(b,mate)))
   this.crew.push(head);g.add(head)
   for(const s of [-1,1])this.sleeves.push(new Sleeve(make,s,mate,g))
  }
  this.locks=make(tail);this.locks.position.set(.013,.069,.093);this.crew[0].add(this.locks)
  this.camera=make(cameraBox);g.add(this.camera)
  for(const s of [-1,1]){
   const geo=new T.CircleGeometry(.071,24),uv=geo.getAttribute('uv')
   for(let i=0;i<uv.count;i++)uv.setXY(i,.5-.192*s+(.5-uv.getX(i))*.296,.51+(uv.getY(i)-.5)*.724)
   const glass=new T.Mesh(geo,new T.MeshBasicMaterial({map:rear,color:0xffecc9}))
   glass.position.set(.299*s,1.233,.059)
   glass.rotation.y=s*-.148;glass.rotation.x=-.183
   this.mirrors.add(glass)
  }
  const plate=document.createElement('canvas')
  plate.width=plate.height=256
  const ctx=plate.getContext('2d')!
  const disk=(r:number,c:string)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(128,128,r,0,Math.PI*2);ctx.fill()}
  disk(128,'#221b11');disk(119,'#f6d2a7');disk(113,'#ffeed2')
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 16px Arial'
  for(let i=0;i<=32;i++){
   const a=(i/16-1)*2.297
   ctx.save();ctx.translate(128,128);ctx.rotate(a)
   ctx.fillStyle=i<25?'#124340':'#a5371d'
   ctx.fillRect(-1.5,-108,3,i%4?9:19)
   ctx.restore()
   if(i%4===0)ctx.fillText(String(i*5),128+sin(a)*72,128-cos(a)*72)
  }
  ctx.fillStyle='#0a433e';ctx.font='800 italic 21px Georgia';ctx.fillText('Pandan',128,169)
  ctx.font='13px Arial';ctx.fillText('KM / H',128,202)
  const map=new T.CanvasTexture(plate)
  map.colorSpace=T.SRGBColorSpace
  const gauge=new T.Mesh(new T.CircleGeometry(.078,36),new T.MeshBasicMaterial({map}))
  this.needle=new T.Mesh(new T.PlaneGeometry(.004,.066),new T.MeshBasicMaterial({color:0xdc4118}))
  this.needle.geometry.translate(0,.025,.003)
  this.dials.position.set(0,1.227,.136)
  this.dials.rotation.x=-.636
  this.dials.add(gauge,this.needle)
  this.steering.add(this.mirrors,this.dials)
  this.root.traverse(o=>{o.layers.set(PLAYER);o.layers.enable(COACH)})
 }
 update(p:Driver,slope:number,time:number,helmet:boolean,hide:boolean){
  const root=this.root,g=this.group
  root.visible=p.sidecar&&(!hide||helmet)
  if(!root.visible)return
  if(this.painted!==p.color){
   this.painted=p.color
   const c=limePaint[p.color]??limePaint[0]
   const shell=new Batch();scooterShell(shell,c,true)
   const handle=new Batch();bars(handle,c)
   this.deck.geometry.dispose();this.deck.geometry=shell.geometry(true)
   this.fork.geometry.dispose();this.fork.geometry=handle.geometry(true)
  }
  root.position.set(p.x,p.y,p.z)
  root.rotation.set(p.air||p.onRamp?p.pitch:slope+p.pitch*.253,-p.yaw,p.roll,'YXZ')
  const velocity=smooth(0,78,p.kmh)
  g.position.y=(p.roll<0?-driverX: -sideX)*sin(p.roll)+.0048*velocity*sin(p.wheel*.29)
  const angle=-p.steering*.516/(1+.074*abs(p.speed))
  this.steering.rotation.y=angle
  this.wheels[0].rotation.x=-p.frontWheel
  this.wheels[1].rotation.x=-p.wheel
  this.wheels[2].rotation.x=-p.sideWheel
  const [rider,passenger]=this.crew
  const h=helmet&&p.chairView
  rider.visible=!helmet||h
  passenger.visible=!h
  const dt=clamp(time-this.last,0,1)
  this.last=time
  const flowing=velocity+.183*sin(time*2.87)*velocity
  const fly=clamp(.031+flowing*.771,0,.776)
  this.locks.rotation.set(fly,sin(time*5.2)*.166+sin(time*8.77)*.153*velocity+.36*p.steering,.04)
  rider.rotation.set(.041*sin(1.78*time)+.055*velocity,angle*.744+.026*sin(time*1.4),-.751*p.roll)
  const automatic=smooth(.64,.897,sin(time*.789+.194))*(1-velocity*.633)
  this.lift=decay(this.lift,h?0:max(p.aimCamera,automatic),7.16,dt)
  this.angle=decay(this.angle,.56*sin(time*.871)+.293*sin(time*.27)+.108*p.steering,5.497,dt)
  const a=this.angle,raise=this.lift,front=.245+.049*raise
  passenger.rotation.set(.057*cos(time*1.77)-.05*raise,a,-.421*p.roll)
  this.camera.visible=!h
  this.camera.position.set(chairX-sin(a)*front,lerp(.853,1.053,raise),.097-cos(a)*front)
  this.camera.rotation.set(lerp(-.42,.024,raise),a,-.072*sin(time*2.7))
  for(const arm of this.sleeves){
   const s=arm.s
   if(arm.passenger){
    arm.solve([this.camera.position.x+s*.087*cos(a),this.camera.position.y-.016,this.camera.position.z-s*.087*sin(a)])
   }else{
    const x=s*.287,z=.104
    arm.solve([driverX+x*cos(angle)+z*sin(angle),1.067,pivotZ+z*cos(angle)-x*sin(angle)])
   }
  }
  this.mirrors.visible=helmet
  this.needle.rotation.z=2.297*(1-min(p.kmh/80,2))
 }
}

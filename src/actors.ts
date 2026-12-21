import * as T from 'three'
import {Batch,S,color} from './geometry'
import {abs,at,clamp,cos,decay,dist,dist2,floor,heading,lerp,max,min,mix,offset,P,Pose,RNG,sin,smooth,TAU,turn,wrap} from './math'
import {World,docks,helipads,wheel,water} from './world'
import {amberPlot} from './amberPlan'
import {pointAt} from './amberVisit'
import {deckY} from './decks'
import {Driver,CarPose,paint,Input,cycleModel,bikeModel,sidecarModel} from './vehicles'
import {RoadRider} from './roadRider'
import {bicycle} from './fixedGear'
import {SidecarView} from './sidecarView'
import {parkedChair} from './rattan'
import {Motorcycle,streetBike} from './motorcycle'
import {Traffic} from './traffic'
import {TrafficDetail} from './trafficDetail'
import type {Opponent} from './pilot'
import type {Rooftops} from './rooftopRun'
import {surface} from './roofs'
import {COACH,Display,FX,PLAYER,SMALL} from './render'
import {carShell,wheelSpecs,boat,speedboatPilot,helicopter,rotor} from './models'
import {caliper,carBody,seatKit,tyre} from './otherCar'
import {CabDoor} from './cabDoor'
import {decodeFinish} from './finish'
import {pilotSeat} from './saloon'
import {platformHeight} from './rail'
import {aboard,flightPad,skiff,walkFloor} from './liner'
import {sleeveNear} from './vinyl'

export type Parked=CarPose&{id:number}
const v=new T.Vector3()
export function place(o:T.Object3D,p:Pose){
 o.position.set(p.x,p.y,p.z);o.rotation.set(0,-p.yaw,0)
}
export class Actors{
 body!:T.Mesh
 car=new T.Group()
 wheels:T.Mesh[]=[]
 heli:T.Mesh
 blade:T.Mesh
 tail:T.Mesh
 boat:T.Mesh
 prevModel=-1
 private cache=new Map<string,T.BufferGeometry>()
 private pool:T.Mesh[]=[]
 private air:T.Mesh[]=[]
 private sea:T.Mesh[]=[]
 private cabins=new T.Group()
 private shadow:T.Mesh
 private idleShadow:T.Mesh
 private idle=new Driver({x:0,y:0,z:0,yaw:0})
 private roadside:TrafficDetail
 private cycle?:RoadRider
 private pandan?:SidecarView
 private bike?:Motorcycle
 private brakes:T.Mesh[]=[]
 private rim=-1
 private rider=new T.Group()
 private pilot:T.Mesh
 private sleeves:T.Mesh
 private window!:T.Mesh
 private cabDoor?:CabDoor
 kit=0
 constructor(public display:Display,public w:World){
  const mat=display.mat
  this.pilot=new T.Mesh(undefined,mat);this.sleeves=new T.Mesh(undefined,mat)
  this.roadside=new TrafficDetail(display)
  display.scene.add(this.car)
  this.boat=boat().mesh(mat);this.heli=helicopter().mesh(mat)
  this.blade=rotor().mesh(mat);this.blade.position.set(0,3.39,.034)
  this.tail=rotor(true).mesh(mat);this.tail.position.set(.264,2.52,6.878);this.tail.rotation.z=Math.PI*.5
  this.heli.add(this.blade,this.tail)
  display.scene.add(this.boat,this.heli)
  for(const p of docks){
   const o=this.boat.clone();o.position.set(p.sea.x,-1.62,p.sea.z);o.rotation.y=-p.yaw;this.sea.push(o);display.scene.add(o)
  }
  const tender=this.boat.clone()
  tender.position.set(skiff.x,skiff.y,skiff.z);tender.rotation.y=-skiff.yaw;this.sea.push(tender);display.scene.add(tender)
  this.boat.add(speedboatPilot().mesh(mat))
  for(const p of helipads){
   const o=this.heli.clone();o.position.set(p.x,.41,p.z);o.rotation.y=.61;this.air.push(o);display.scene.add(o)
  }
  const swift=this.heli.clone()
  swift.position.set(flightPad.x,flightPad.y+.07,flightPad.z);swift.rotation.y=flightPad.yaw;this.air.push(swift);display.scene.add(swift)
  for(const obj of [this.boat,this.heli])obj.traverse(o=>o.layers.set(PLAYER))
  const b=new Batch()
  b.box(0,0,0,4.33,2.87,6.34,0xe5e6d7,S.paint)
  b.box(0,.14,0,4.39,1.93,6.4,0x5b9caf,S.window)
  b.box(0,-1.02,0,4.4,.17,6.41,0xf9955f,S.strip)
  const cab=b.mesh(mat)
  for(let i=0;i<28;i++)this.cabins.add(cab.clone())
  this.cabins.position.set(wheel.x,80,wheel.z);this.cabins.rotation.y=-.37;display.scene.add(this.cabins)
  const shadow=new T.ShaderMaterial({
   uniforms:{person:{value:0}},
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,
   vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 t;uniform float person;void main(){vec2 q=abs(t-.5)*2.;float d=mix(pow(q.x,3.)+pow(q.y,3.),dot(q,q),person);gl_FragColor=vec4(.005,.012,.022,(.78-.213*person)*(1.-smoothstep(.055,1.,d)));}'
  })
  this.shadow=new T.Mesh(new T.PlaneGeometry(3.34,6.18),shadow);this.shadow.layers.set(FX);display.scene.add(this.shadow)
  this.idleShadow=new T.Mesh(this.shadow.geometry,shadow.clone())
  this.idleShadow.layers.set(FX);display.scene.add(this.idleShadow)
 }
 private shape(id:number,paintIndex:number,detail:boolean){
  const key=id+'-'+paintIndex+'-'+detail
  let g=this.cache.get(key)
  if(!g){
   const b=id===cycleModel?bicycle(new Batch(),paintIndex,true):id===sidecarModel?parkedChair(paintIndex):id===bikeModel?streetBike(paint[paintIndex],false):carShell(id,paintIndex===-1?undefined:paint[paintIndex],detail)
   g=b.geometry(paintIndex!==-1);this.cache.set(key,g)
  }
  return g
 }
 private switchCar(id:number,rim=0){
  this.car.clear()
  const model=carBody(id)
  this.body=new T.Mesh(model.shell,this.display.enamel.paint)
  this.window=new T.Mesh(model.glass,this.display.enamel.glass)
  this.window.renderOrder=4
  this.cabDoor=id===5?new CabDoor(this.body,this.window,this.display.mat):undefined
  this.rider.position.set(...pilotSeat(model.spec))
  this.rider.add(this.pilot,this.sleeves)
  this.body.add(this.window,new T.Mesh(model.cabin,this.display.mat),this.rider)
  this.car.add(this.body);this.wheels=[];this.brakes=[];this.rim=rim
  const spec=wheelSpecs(id)
  for(const side of [-1,1]){
   const wheel=new T.Mesh(tyre(id,side,rim),this.display.mat)
   for(const s of [-1,1]){
    const o=wheel.clone()
    o.position.set(side*spec.track,spec.r,s*spec.spacing);this.car.add(o);this.wheels.push(o)
    const brake=new T.Mesh(caliper(id,side,s<0),this.display.mat)
    brake.position.copy(o.position);this.car.add(brake);this.brakes.push(brake)
   }
  }
  this.car.traverse(o=>{o.layers.set(PLAYER);o.layers.enable(COACH)})
  this.prevModel=id
 }
 update(p:Driver,traffic:Traffic,parked:CarPose[],t:number,hide=false,rivals?:Opponent[],riding=false,garage=false,closed=false,door=0){
  this.display.enamel.showroom=garage
  // Keep the most recently driven car at full detail when walking around it.
  let idle:CarPose|undefined
  if(p.mode==='foot'&&!closed&&!riding){
   let limit=44*44
   for(const a of parked){
    if(a.finish===undefined||a.model===sidecarModel||a.model===cycleModel||a.model===bikeModel||abs(a.y-p.y)>8)continue
    const q=dist2(a,p)
    if(q<limit){idle=a;limit=q}
   }
  }
  if(idle){
   this.idle.move(idle)
   this.idle.finish=idle.finish!;this.idle.model=idle.model;this.idle.color=idle.color
   this.idle.dents=idle.dents||[0,0,0,0]
  }
  this.display.parkedDriver=idle?this.idle:null
  const car=idle?this.idle:p,rim=decodeFinish(car.finish).rim
  if((car.model!==this.prevModel||rim!==this.rim)&&car.model!==sidecarModel&&car.model!==cycleModel&&car.model!==bikeModel&&car.mode==='car'&&!car.large)this.switchCar(car.model,rim)
  if(!this.body)this.switchCar(0)
  this.cabDoor?.move(door)
  this.car.visible=car.mode==='car'&&(!hide||!!idle)&&!car.large&&!car.bike&&!car.sidecar&&!car.bicycle;this.boat.visible=p.mode==='boat'&&!p.ski&&!hide;this.heli.visible=p.mode==='heli'&&!hide
  this.rider.visible=this.car.visible&&!garage&&!idle
  if(this.rider.visible){
   const who=seatKit(this.kit)
   this.pilot.geometry=who[0];this.sleeves.geometry=who[1]
   this.sleeves.visible=!this.display.cabLive
   this.pilot.position.y=.019+sin(t*2.2)*.005
   this.pilot.rotation.set(-.043+.024*sin(t*1.65),-.31*p.steering+.043*sin(t*1.91),-.43*p.roll)
  }
  const slope=inTower(car)?camSlope(car,car.y,car.yaw,1.11)*2.22:this.w.ground(offset(car,car.yaw,1.11),car.y)-this.w.ground(offset(car,car.yaw,-1.11),car.y)
  place(this.car,car)
  this.car.rotation.order='YXZ';this.car.rotation.x=car.air?car.pitch:clamp(slope/2.22,-.09,.09)
  this.idleShadow.visible=!!idle
  if(idle){
   this.idleShadow.position.set(car.x,car.y+.066,car.z)
   this.idleShadow.rotation.set(-Math.PI/2+this.car.rotation.x,-car.yaw,0,'YXZ')
  }
  if(p.bicycle&&!this.cycle){this.cycle=new RoadRider(this.display.mat,true);this.display.scene.add(this.cycle.root)}
  this.cycle?.rider(p,this.car.rotation.x,t,hide&&!riding,hide)
  if(p.sidecar&&!this.pandan){this.pandan=new SidecarView(this.display.mat,this.display.rearView.texture);this.display.scene.add(this.pandan.root)}
  this.pandan?.update(p,this.car.rotation.x,t,this.display.helmet,hide)
  if(p.bike&&!this.bike){this.bike=new Motorcycle(this.display.mat,this.display.rearView.texture);this.display.scene.add(this.bike.root)}
  this.bike?.update(p,this.car.rotation.x,t,this.display.helmet,garage)
  if(this.bike&&p.bike&&hide&&!this.display.helmet)this.bike.root.visible=false
  this.body.rotation.x=car.pitch*(car.air||onHelix(car)?0:.64);this.body.rotation.z=car.roll
  this.body.position.y=.012+sin(car.wheel*.38)*min(.011,abs(car.speed)*.00045)
  this.wheels.forEach((o,i)=>{o.rotation.order='YXZ';this.brakes[i].rotation.y=o.rotation.y=i%2?0:-car.steering*.41;o.rotation.x=-car.wheel})
  place(this.boat,p);this.boat.rotation.order='YXZ';this.boat.rotation.z=p.roll;this.boat.rotation.x=p.pitch
  place(this.heli,p);this.heli.rotation.order='YXZ';this.heli.rotation.z=p.roll;this.heli.rotation.x=p.pitch
  this.blade.rotation.y=t*36;this.tail.rotation.x=t*57
  this.shadow.visible=!riding&&!hide&&p.mode!=='boat'&&p.swim<.3
  if(this.shadow.visible){
   const walk=p.mode==='foot'
   const shader=this.shadow.material as T.ShaderMaterial
   shader.uniforms.person.value=walk?1:0
   this.shadow.rotation.set(-Math.PI/2+(walk?0:this.car.rotation.x),-p.yaw,0,'YXZ')
   const onBoard=aboard(p)
   const base=p.rail?platformHeight:p.deck?deckY(p.deck):onBoard?walkFloor(p,p.x,p.z):this.w.ground(p)
   this.shadow.position.set(p.x,onBoard?base+.096:walk?Math.min(base+.036,p.y+.019):base+.09,p.z)
   this.shadow.visible=!walk||Math.abs(p.y-base)<1.25
   if(walk)this.shadow.scale.set(.321,.175,1)
   else if(p.large)this.shadow.scale.set(1.28,2.427,1)
   else if(p.bicycle)this.shadow.scale.set(.286,.442,1)
   else if(p.sidecar)this.shadow.scale.set(.893,.516,1)
   else if(p.bike)this.shadow.scale.set(.397,.523,1)
   else this.shadow.scale.setScalar(p.mode==='heli'?1.4:1)
  }
  for(let i=0;i<this.sea.length;i++){
   const o=this.sea[i];o.visible=p.mode!=='boat'||dist2(p,docks[i]?.sea||skiff)>144
   o.position.y=-1.62+.094*sin(1.4*t+i);o.rotation.z=.036*sin(1.01*t+i)
  }
  this.air.forEach((o,i)=>o.visible=p.mode!=='heli'||dist2(p,helipads[i]||flightPad)>196)
  let count=0
  const range=[170,247,335][this.display.quality]
  this.roadside.reset()
  const put=(a:CarPose,moving=true)=>{
   if(dist2(a,p)>range*range)return
   const eye=this.display.camera.position
   if(dist2(eye,a)<(a.model===cycleModel?.323:a.model===bikeModel||a.model===sidecarModel?1.45:8)&&abs(a.y+1-eye.y)<3.25)return
   if(this.display.sight?.object(a.x,a.z,a.y+2.54,2.831))return
   let o=this.pool[count]
   const slope=inTower(a)?camSlope(a,a.y,a.yaw,1):a.y>.21?clamp((this.w.ground(offset(a,a.yaw,1),a.y)-this.w.ground(offset(a,a.yaw,-1),a.y))*.5,-.13,.13):0
   const hi=a.model!==cycleModel&&a.model!==sidecarModel&&a.model!==bikeModel&&this.roadside.add(a,t,dist(eye,a),slope,moving)
   const g=this.shape(a.model,a.color,hi)
   if(!o){o=new T.Mesh(g,this.display.mat);o.layers.set(SMALL);this.pool.push(o);this.display.scene.add(o)}
   o.visible=true;o.geometry=g;place(o,a);o.rotation.order='YXZ';o.rotation.x=slope;count++
   if(a.model===bikeModel)o.rotation.z=.119
  }
  if(!closed){
   for(const a of parked)if(a!==idle)put(a,false)
   for(const a of traffic.vehicles)if(a.visible)put(a)
  }
  for(const a of traffic.police)put(a)
  if(rivals)for(const a of rivals)if(!a.finish&&dist2(p,a.car)>10)put(a.car)
  for(let i=count;i<this.pool.length;i++)this.pool[i].visible=false
  this.roadside.commit()

  this.cabins.children.forEach((o,i)=>{const a=i*TAU/28+t*.023;o.position.set(72.6*cos(a),72.6*sin(a),0)})
 }
}
import {camSlope,fitLens,inTower,onHelix} from './spiral'
export class ChaseCam{
 walkView=0
 yaw=0;pitch=.143;view=0;lookTime=0;shake=0;reverse=false
 private subject=new T.Vector3()
 private position=new T.Vector3()
 private prevMode=''
 private roofLevel=0
 constructor(public d:Display,public w:World){}
 orbit(dx:number,dy:number){
  this.yaw+=dx*.004;this.pitch=clamp(this.pitch+dy*.003,-1.16,1.26);this.lookTime=2.5
 }
 update(p:Driver,dt:number,t:number,snap=false,head=false,bob=true,roofs?:Rooftops,assist=true){
  const cam=this.d.camera,walk=p.mode==='foot',air=p.mode==='heli',boat=p.mode==='boat',dash=this.view===2&&!walk&&!air
  if(snap||p.mode!==this.prevMode){
   this.yaw=p.yaw;this.lookTime=0;this.pitch=walk&&sleeveNear(p)>=0?head?-.231:-.049:head?.015:.143
   if(walk&&amberPlot(p)){
    const landing=pointAt(p)
    if(landing===8||landing===1||landing===0)this.pitch=head?-.22:landing===8?-.229:landing===0?-.217:-.17
    else if(landing===7||landing===6)this.pitch=.017
   }
   this.prevMode=p.mode;snap=true
  }
  this.lookTime=max(0,this.lookTime-dt)
  if(roofs){
   if(snap){this.pitch=head?.09:.296;this.roofLevel=p.y}
   if((roofs.line||!roofs.free&&assist)&&this.lookTime<=0){
    this.yaw=snap?roofs.facing(p):turn(this.yaw,roofs.facing(p),roofs.line?6.9:7.631,dt)
    this.pitch=decay(this.pitch,head?.095:roofs.line?.137:.31,3.86,dt)
   }
  }
  if(this.lookTime<=0&&!walk){
   this.yaw=turn(this.yaw,p.yaw,air?5.7:abs(p.speed)>2?6:2.6,dt)
   this.pitch=decay(this.pitch,air?.228:this.view===1?.26:.156,5,dt)
  }
  const a=(dash&&(!p.sidecar||!this.lookTime)?p.yaw:this.yaw)+(this.reverse?Math.PI:0)
  const v=clamp(abs(p.speed)/64)
  if(head){
   const stride=bob&&!p.air?clamp(p.speed/6):0
   const pitch=this.pitch,side=sin(p.step)*stride*.023
   const eye=offset(p,a,.137+.143*p.duck+.045*stride,side)
   const height=1.555-(roofs?.742:.312)*p.duck-.893*p.swim
   const eyeY=p.y+height+stride*(.023*sin(p.step*2)-.041)+.022*p.swim*sin(t*3.2)
   this.position.set(eye.x,eyeY,eye.z)
   this.subject.set(eye.x+sin(a)*cos(pitch),eyeY-sin(pitch),eye.z-cos(a)*cos(pitch))
   cam.position.copy(this.position);cam.lookAt(this.subject)
   const fov=71+smooth(3,8,p.speed)*4+(cam.aspect<1?13:0)
   cam.fov=snap?fov:decay(cam.fov,fov,7,dt)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   return false
  }
  if(roofs){
   const speed=clamp(p.speed/10),zoom=this.walkView===1?1.43:1
   const pitch=clamp(this.pitch,-.37,1.175)
   this.roofLevel=decay(this.roofLevel,p.y,p.air&&!roofs.line?9:19,dt)
   const lift=this.roofLevel
   const swing=roofs.line?.elapsed||0,side=roofs.fromGround?1.56:swing?.46+1.21*sin(swing*1.23):.571
   const boom=(4.096+.57*speed)*zoom
   const eye=offset(p,a,-boom*cos(pitch),side),focus=offset(p,a,roofs.fromGround?0:2.668,.223)
   const impact=bob?.118*sin(19*(t%6))*max(0,1-(roofs.clock-roofs.landingTime)*3.562):0
   const height=lift+1.464+boom*sin(pitch)+.246+impact
   const low=surface(eye.x,eye.z)
   this.position.set(eye.x,max(height,low+.631),eye.z)
   this.subject.set(focus.x,lift+1.27+(roofs.fromGround?.62:0)+min(1.77,-sin(pitch)*1.74)-.22*p.duck,focus.z)
   cam.position.copy(this.position);cam.lookAt(this.subject)
   if(bob)cam.rotateZ(.011*sin(swing*2.48)+.023*roofs.stretch*sin(p.step))
   const fov=63.8+speed*4+roofs.stretch*3+(cam.aspect<1?18:0)
   cam.fov=snap?fov:decay(cam.fov,fov,8,dt)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   return false
  }
  const length=walk?(this.walkView===1?6:3.64):air?16.5:boat?12:p.large?(this.view===1?21.4:15.47):p.bicycle?(this.view===1?6.081:3.779+v*1.486):p.sidecar?(this.view===1?7.873:4.214+v*1.16):p.bike?(this.view===1?8.46:4.69+v*.86):this.view===1?11.97:7.65+v*.88
  const h=walk?1.35-.25*p.duck-.62*p.swim:air?2.5:boat?2.21:p.large?3.87:p.bicycle?1.128:p.sidecar?1.227:p.bike?1.48:1.41
  const baseY=p.y+h
  const f=air?8:walk?2:boat?6:p.large?12:4.65+v*1.7
  let pos=offset(p,a,-length*cos(this.pitch),walk?.47:0),alt=baseY+sin(this.pitch)*length+.29
  const target=offset(p,a,f,walk?.35:0)
  let lookY=baseY-f*sin(this.pitch)*.48+(walk?.14:0)
  if(this.pitch<-.064&&!dash){
   // Lift the aim with the camera above the road instead of orbiting below it.
   const up=-this.pitch-.064
   alt=max(alt,p.y+(p.deck?1.319:walk?.74:.59))
   lookY=alt+Math.tan(up)*(length*cos(this.pitch)+f)
  }
  if(!air&&!walk&&!boat&&!p.air&&this.lookTime<=0){
   const dh=inTower(p)?camSlope(p,p.y,a)*8:clamp(this.w.ground(offset(p,a,4),p.y)-this.w.ground(offset(p,a,-4),p.y),-.58,.58)
   alt-=dh*.8;lookY+=dh*.42
  }
  if(dash){
   pos=offset(p,a,p.bus?-6.41:p.truck?4.072:boat?-1.4:.16,boat?0:.39);alt=p.y+(p.bus?2.43:p.truck?2.347:boat?2.34:p.model===1||p.model===7?1.77:1.28)
   if(!boat){
    const forward=offset(pos,a,f)
    target.x=forward.x;target.z=forward.z
   }
   const slope=boat?0:inTower(p)?camSlope(p,p.y,a,2.267):clamp((this.w.ground(offset(p,a,3),p.y)-this.w.ground(offset(p,a,-3),p.y))/6,-.09,.09)
   lookY=alt-.04+f*(p.air?p.pitch*.31:slope)
   if(p.sidecar){
    const mate=p.chairView,r=mate?-.377:.431,eye=mate?1.12:1.478
    pos=offset(p,p.yaw,mate?.037:.077,r*cos(p.roll)-eye*sin(p.roll))
    alt=p.y+eye*cos(p.roll)+(p.roll<0?r-.431:r+.859)*sin(p.roll)
    const look=offset(pos,a,f)
    target.x=look.x;target.z=look.z
    lookY=alt+f*(slope-Math.tan(clamp(this.pitch+(mate?-.094:.068),-.64,.77)))
   }
   if(p.bike){
    const roll=p.roll,lift=p.wheelie,head=1.466
    // Mount the lens in the rolled frame. The head stabilizes the horizon
    // independently from the chassis to keep the road visible while banking.
    pos=offset(p,p.yaw,-.043-lift*1.24,-sin(roll)*head)
    alt=p.y+head*cos(roll)+sin(lift)*.649
    const forward=offset(pos,a,f)
    target.x=forward.x;target.z=forward.z
    lookY=alt+f*(slope-.164+.209*lift)
   }
   if(p.bicycle){
    const pulse=sin(p.legs.angle),sprint=smooth(.443,.964,p.legs.effort)
    const roll=p.roll+.091*sprint*pulse
    const head=1.429-.072*smooth(1,13,p.speed)
    pos=offset(p,p.yaw,.016,-sin(roll)*head+.048*sprint*pulse)
    alt=p.y+head*cos(roll)+(bob?.012:0)*sprint*sin(p.legs.angle*2)
    const forward=offset(pos,a,f)
    target.x=forward.x;target.z=forward.z
    lookY=alt+f*(slope-.206)
   }
  }else if(p.rail){
   alt=min(alt,platformHeight+4.39)
   // Keep the shoulder camera on the platform, out of the passing train.
   const a=p.rail,cz=a.station.cz,side=(cz-pos.z)*a.dir
   if(side<4.23||side>10.25){
    const cur=(cz-p.z)*a.dir,ratio=clamp((clamp(side,4.23,10.25)-cur)/(side-cur),.09,1)
    pos=mix(p,pos,ratio);alt=lerp(baseY,alt,ratio)
   }
  }else{
   const steps=walk?14:19
   for(let i=1;i<=steps;i++){
    const f=i/steps,q=mix(p,pos,f)
    let obstruction=0
    for(const b of this.w.near(q)){
     const y=lerp(baseY,alt,f)
     if(y>b.h+.09||b.clearance&&y<b.clearance-.14)continue
     if(abs(q.x-b.x)>b.w*.5+.22||abs(q.z-b.z)>b.d*.5+.22)continue
     obstruction=max(obstruction,b.h+.23)
    }
    if(!obstruction)continue
    // A top-down shoulder view clears low planters and railings without
    // forcing the lens inside the avatar. Tall walls still shorten the boom.
    const lift=baseY+(obstruction-baseY)/f
    if(lift<p.y+(walk?5.54:7.21))alt=max(alt,lift)
    else{
     const frac=max(.12,(i-.75)/steps);pos=mix(p,pos,frac);alt=lerp(baseY,alt,frac);break
    }
   }
  }
  if(!air&&!boat&&!dash&&inTower(p))alt=fitLens(p,pos,alt)
  if(!air&&!dash&&p.z>958&&p.z<1047&&abs(p.x-610)<20&&p.y<9.4)alt=min(alt,11.02)
  if(!air&&!boat&&p.z>1206&&p.swim<.5&&!dash){
   alt=max(alt,this.w.ground(pos,p.y)+.39)
  }
  this.shake=decay(this.shake,0,6,dt)
  const jitter=(this.shake+(p.boosting?p.bicycle?(bob?.006:0):.045:0))*(dash&&(p.bike||p.sidecar||p.bicycle)?.218:1)
  this.position.set(pos.x+jitter*sin(72*t),max(-.88,alt+jitter*sin(95*t)),pos.z)
  this.subject.set(target.x,lookY,target.z)
  cam.position.copy(this.position);cam.lookAt(this.subject)
  if(p.sidecar&&!this.reverse)cam.rotateZ(p.roll*(dash?.32:.125))
  if(p.bicycle&&!this.reverse)cam.rotateZ(p.roll*(dash?.339:.086))
   if(p.bike&&!this.reverse)cam.rotateZ(p.roll*(dash?.406:.068))
  const fov=(walk?60:air?66:dash?p.bicycle?79:p.sidecar?79:p.bike?76:73:p.bicycle?55:61)+v*7+(p.boosting?p.bicycle?4:7:0)+(cam.aspect<1?11:0)
  cam.fov=snap?fov:decay(cam.fov,fov,5,dt);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  return dash
 }
}

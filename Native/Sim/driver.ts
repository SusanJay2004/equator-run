import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {Strait} from '../../src/sg/life/strait'
import {Shifts} from './shifts'
import {Listener} from './listener'
import type {Excursion} from './excursion'
import {landing} from '../../src/sg/places'
import {Shop} from './indoor'
import {doorsAround,doorAt,type Entrance} from '../../src/sg/doorways'
import {PerspectiveCamera,Vector3} from 'three'
import {clamp,wrap,lerp,smooth,offset} from '../../src/math'
import {bikeModel,type Input} from '../../src/motion'
import type {Atlas} from '../../src/sg/atlas'
import type {Journey} from '../../src/sg/book'
import {cameraLens} from './wire'
import {cameraLabels} from '../../src/sg/follow'
import {Island,type Visit} from '../../src/sg/island'
import {Career} from '../../src/sg/life/career'
import {DriveLog} from '../../src/sg/life/driveLog'
import {Guidance} from '../../src/sg/guidance'
import {castStyles} from '../../src/sg/costume'
import {roofLevel} from '../../src/sg/impulse'
import {Planted,JumpTrack} from '../../src/sg/stride'
import {rememberGuest} from '../../src/sg/inbetween'
import {beside} from './clearance'
import {AccessCamera,takePose} from './takeoverRig'
import {Motion,FLOATS} from './actor'
import {reply} from './sightline'
import {Residence} from './residence'
import {MotorPool,vehicleIndex} from './motor'

export const Keys={
 Forward:1,Back:2,Left:4,Right:8,Run:16,Space:32,Slow:64,Lower:128,
 SideL:256,SideR:512,Rear:1024,Attack:2048,Aim:4096,Brake:8192,Fire:16384
} as const
export type ControlFrame={dt:number,held:number,dx:number,dy:number,aspect:number,scroll?:number,axisX?:number,axisY?:number}
export const fixed=1/60
export class Driver{
 nourished=0
 film=0
 expose(){this.film=Math.max(this.film+1,Date.now());return 'EQR_'+this.film+'.png'}
 readonly prints:Record<string,number>
 room?:Shop
 tour?:Excursion
 private front?:{x:number,z:number,list:Entrance[]}
 readonly i:Island
 readonly cars:MotorPool
 readonly index:Residence
 readonly shifts=new Shifts(this)
 readonly sound:Listener
 readonly career:Career
 readonly nav:Guidance
 readonly log:DriveLog
 readonly camera=new PerspectiveCamera(56,16/9,.045,15500)
 private accessView=new AccessCamera()
 readonly models=new Map<number,Motion>()
 readonly planted=new Planted()
 readonly jump=new JumpTrack()
 readonly ray=new Vector3()
 readonly rig=new Float32Array(FLOATS)
 readonly lens=new Float64Array(7)
 readonly place=new Float64Array(8)
 air=0
 remainder=0
 crewWave=0
 routine=0
 changes=0
 warp=0
 notice=''
 until=0
 attack=false
 lock=false
 motion=1
 constructor(atlas:Atlas,readonly dir:string,readonly save:Journey){
  // A cockpit may be the first view after loading a save. Match the
  // yaw / pitch / roll convention without relying on a prior chase view.
  this.camera.rotation.order='YXZ'
  this.prints=JSON.parse(readFileSync(join(dir,'Stationery','index.json'),'utf8'))
  const i=this.i=new Island(atlas,save.profile)
  this.cars=new MotorPool(dir)
  this.index=new Residence(i,dir)
  this.nav=new Guidance(i)
  this.log=new DriveLog(i,save.profile,this.nav,()=>this.changes++)
  this.career=new Career(i,()=>save.profile,this.nav,{
   save:()=>this.changes++,note:(msg,sec)=>this.notify(msg,sec),
   open:()=>this.changes++,refresh:()=>this.warp++
  })
  this.sound=new Listener(this)
  i.quality=2
  i.active=save.actor
  i.onReset=msg=>{this.notify(msg);this.warp++}
 }
 notify(text:string,seconds=2.2){this.notice=text;this.until=this.i.clock+seconds}
 get note(){return this.i.clock<=this.until?this.notice:''}
 board(t:Excursion){
  if(this.tour||this.shifts.run||this.career.live||this.room)return false
  this.i.street.hands.clear()
  this.attack=false
  this.nav.set()
  this.planted.reset();this.jump.reset()
  this.tour=t
  t.start()
  return true
 }
 endTour(){
  const tour=this.tour
  if(!tour)return
  const point=tour.exit()
  this.tour=undefined
  tour.leave()
  this.warp++
  if(point&&this.enter(landing(point))){this.changes++;this.notify(point.title)}
  else if(point)this.notify('落点暂时被占用，已返回出发点')
 }
 enter(where:Visit){
  if(this.tour)return false
  const {i}=this
  if(!i.visit(where))return false
  this.routine=0
  this.room=undefined;this.front=undefined
  this.remainder=0;this.air=0
  this.planted.reset();this.jump.reset()
  this.log.reset()
  this.warp++
  i.sky.step(i.p,0,Date.now(),true)
  i.populate()
  return true
 }
 snapshot(){
  const {i,save}=this
  const p=i.p
  save.actor=i.active
  save.updated=Date.now()
  if(this.career.custody)save.last={...this.career.custody.exit,mode:'foot',model:p.model,hp:100,boost:100}
  else if(i.takeover)save.last={...i.takeover.path[0],mode:'foot',model:p.model,hp:p.durability,boost:p.boost}
  else if(!this.tour&&!this.shifts.run&&!p.air&&!p.drowned)save.last={x:p.x,y:p.y,z:p.z,yaw:p.yaw,mode:p.mode,model:p.model,hp:p.durability,boost:p.boost}
  return JSON.stringify(save)
 }
 threshold(){
  const {i,room,career}=this,p=i.p
  if(this.tour||room||p.mode!=='foot'||p.air||p.swim>.09||this.shifts.run||career.live)return
  if(!this.front||(p.x-this.front.x)**2+(p.z-this.front.z)**2>4.42**2){
   this.front={x:p.x,z:p.z,list:doorsAround(i.atlas,p,16.77)}
  }
  return doorAt(p,this.front.list,i.mesh)
 }
 key(k:string){
  const {i,career}=this,p=i.p
  if(career.custody||i.takeover)return
  if(this.tour){
   if(k==='Escape'||k==='R'&&!this.tour.retry||k==='Back')this.endTour()
   else this.tour.key(k)
   return
  }
  if(/^[1-4]$/.test(k)){
   i.active=Number(k)-1
   this.planted.reset()
   this.notify(castStyles[i.active].name)
   this.changes++
   return
  }
  if(this.room){this.room.key(this,k);return}
  if(k==='V'){i.follow.change();this.notify(cameraLabels[i.follow.mode]);this.warp++;return}
  if(this.shifts.run){
   if(this.shifts.key(k))return
   if(k==='B'&&!p.flying)this.notify('结束活动后即可叫车')
   return
  }
  if(k==='F'||k==='B'||k==='R'){
   if(k!=='F'&&career.patrol.heat&&!career.playing){
    this.notify('先摆脱追踪再叫车');return
   }
   if(k==='B'&&p.flying)return
   if(k==='B'&&(career.live||p.mode==='boat'||p.flying)){
    this.notify('自由探索时可以叫摩托');return
   }
   if(k==='R'&&career.recall()){this.warp++;return}
   const s=career.stage
   if(k==='F'&&s){
    if((s.trigger==='land'||s.trigger==='dock')&&career.use())return
    if(p.mode==='boat'||p.flying){this.notify('请前往接驳点');return}
   }
   const result=k==='F'?i.toggle():i.recall(k==='B'?bikeModel:undefined)
   if(i.takeover){this.attack=false;this.routine=this.until=0;return}
   if(k==='F'&&career.patrol.heat&&p.mode==='foot'&&!result.effect&&result.message?.includes('按 R')){
    this.notify('靠近停下或慢行的车，再按 F');return
   }
   if(result.effect){
    this.planted.reset();this.jump.reset()
    this.warp++;this.changes++
    this.notify(result.vehicle||result.message||'')
   }else if(result.message)this.notify(result.message)
   return
  }
  if(k==='E'&&career.use())return
  if(k==='J'&&career.patrol.heat){career.patrol.pulse();return}
  if(p.mode!=='foot')return
  if(k==='X'){p.crouch=!p.crouch;return}
  if(k==='E'){
   const door=this.threshold()
   if(door){
    i.street.hands.clear()
    this.attack=false
    this.room=new Shop(door,i.follow.inside,this.prints)
    this.warp++
    this.notify(this.room.plan.lift?'上楼请乘前台旁的电梯':'')
    return
   }
  }
  if(k==='E'&&i.street.greet()){this.notify(i.street.reply,2.35);return}
  if(['Q','5','6','Switch'].includes(k)&&!career.playing&&p.swim<=.1){
   const {hands}=i.street
   if(k==='Q')hands.toggle()
   else hands.switchWeapon(k==='5'?'ak':k==='6'?'rotary':undefined)
   this.notify(!hands.drawn?'徒手':hands.weapon==='ak'?'AK-47    按住左键连发':'加特林    按住左键预热并开火')
  }
 }
 input(held:number):Input{
  const {i}=this,foot=i.p.mode==='foot',heli=i.p.flying
  const v=(k:number)=>Number(!!(held&k))
  const can=foot&&!this.shifts.run&&!this.career.playing&&i.p.swim<=.1
  return {view:i.follow.yaw,cameraFoot:foot,stroll:foot&&!!(held&Keys.Slow),
   gas:v(Keys.Forward)-v(Keys.Back),steer:v(Keys.Right)-v(Keys.Left),
   strafe:v(Keys.SideR)-v(Keys.SideL),brake:!!(held&(heli?Keys.Brake:Keys.Space)),
   lift:v(Keys.Space)-v(Keys.Lower),boost:!!(held&Keys.Run),jump:!!(held&Keys.Space),
   fire:!!(held&Keys.Fire),attack:can&&(this.attack||!!(held&Keys.Attack)),aim:can&&i.street.hands.drawn&&!!(held&Keys.Aim)}
 }
 private advance(a:Input){
  const {i,career}=this
  this.save.profile.time+=fixed
  this.nourished=Math.max(0,this.nourished-fixed)
  if(this.tour){
   i.advance(a,fixed,false,false)
   this.tour.step(a,fixed)
   return
  }
  if(career.custody){
   i.advance(a,fixed,false,false)
   career.update(fixed);return
  }
  if(this.room){
   i.advance(a,fixed,false,false)
   this.room.tick(this,a,fixed)
   return
  }
  const before=i.p.odometer,r=this.shifts.run
  const vehicles=r?.cars??career.patrol.cars
  for(const c of vehicles)rememberGuest(c,i.clock+fixed)
  if(r instanceof Strait)for(const e of r.rivals)rememberGuest(e.body,i.clock+fixed)
  const grab=i.takeover
  i.advance(r?r.control(a):a,fixed,!r?.locked,!r&&!career.playing)
  if(grab&&!i.takeover&&i.p.mode==='car'){
   const patrol=career.patrol,n=Math.min(5,patrol.heat+1)
   if(career.playing)patrol.start(n)
   else patrol.alert(n,'patrol')
   this.planted.reset();this.jump.reset()
   this.changes++
  }
  if(this.nourished>0&&!r&&!career.live&&i.p.mode==='car'&&!a.boost)i.p.boost=Math.min(100,i.p.boost+5.6*fixed)
  this.log.step(fixed,i.p.odometer-before,!!r?.locked,!r&&!career.live)
  if(r)this.shifts.step(fixed,a)
  else career.update(fixed)
  i.others.length=0
  for(const u of r?.cars??career.patrol.cars)if(!u.echo&&Math.abs(u.x-i.p.x)<735&&Math.abs(u.z-i.p.z)<735)i.others.push(u)
 }
 step(f:ControlFrame){
  const {i,camera}=this,p=i.p,follow=i.follow
  const dt=this.lock?0:clamp(f.dt,0,.15)
  if(this.tour)this.tour.look(f)
  else if(this.room)this.room.look(f)
  else{
   if(f.dx||f.dy)follow.look(f.dx,f.dy,p.mode==='foot')
   if(f.scroll)follow.scroll(f.scroll)
   if(!i.takeover&&f.held&Keys.Attack)this.attack=true
  }
  i.sky.step(p,dt)
  this.index.tick(p)
  this.remainder=Math.min(fixed*9,this.remainder+dt)
  const input=this.input(f.held)
  if(input.gas||input.steer||input.jump||input.attack||input.fire||p.mode!=='foot'||this.tour||this.room)this.routine=0
  if(!input.gas&&f.axisY)input.gas=f.axisY
  if(!input.steer&&f.axisX)input.steer=f.axisX
  while(this.remainder>=fixed-1e-10&&!this.shifts.interrupt){
   this.remainder-=fixed
   this.advance(input)
   this.sound.physics()
   this.attack=false
   input.attack=!!(f.held&Keys.Attack)&&!!input.attack
  }
  if(dt>0&&!this.tour)this.nav.update(dt)
  camera.aspect=clamp(f.aspect,.64,3.56)
  const view=i.takeover?i.p:i.sampleDriver(Math.max(0,this.remainder/fixed))
  if(this.room){
   const hide=this.room.sample(this,dt,Math.max(0,this.remainder/fixed))
   return {lens:this.lens,rig:this.rig,place:this.place,view,foot:true,motor:undefined,cockpit:false,helmet:false,hide}
  }
  const foot=p.mode==='foot',rear=!!(f.held&Keys.Rear)
  const hands=i.street.hands
  const gesture=foot&&hands.active?hands:undefined
  const patrol=this.career.patrol
  const halt=foot&&!p.air&&view.swim<.01&&patrol.heat&&patrol.officer<2.18?
   smooth(2.44,3.723,patrol.lock)*(1-smooth(.122,1.916,view.stride))*
    (1-Math.max(hands.guard,hands.draw))*(1-view.duck):0
  follow.focus=gesture?hands.focus:0
  follow.draw=gesture?hands.draw:0
  follow.conversation=rear?0:i.street.conversation
  const cockpit=!foot&&follow.inside&&!rear
  const motor=foot?undefined:this.cars.variant(vehicleIndex(view.mode,view.model))
  const stamp=i.clock+this.remainder
  motor?.move(view,stamp,i.sky.rain,i.door)
  const traffic=!cockpit&&(foot||p.mode==='car')?i.lensBodies(view,Math.max(0,this.remainder/fixed)):undefined
  follow.frame(camera,view,dt,rear,motor?.pilot,this.motion,traffic)
  if(foot&&!rear)hands.sight(camera.position,camera.getWorldDirection(this.ray))
  cameraLens(this.lens,camera.position,camera.rotation,camera.fov)
  this.accessView.sample(this)
  const performer=this.resolve()
  const group=performer.actor.group
  const y=view.y-view.swim*(.663-.208*smooth(.262,1.927,view.stride))
  if(foot){
   performer.stand()
   group.rotation.set(0,-view.yaw,0,'YXZ')
   group.position.set(view.x,y,view.z)
   this.place.set([-view.z*100,view.x*100,y*100,0,0,Math.sin(.5*view.yaw),Math.cos(.5*view.yaw),performer.actor.scale])
   const feet=this.planted.sample(view,i.active,stamp,!p.air&&view.swim<.08&&view.duck<.15)
   const floorAt=(x:number,z:number)=>{
    if(p.air||view.swim>.25)return 0
    const q=offset(view,view.yaw,-z,x)
    if(p.roof){
     const support=roofLevel(p.roof,q.x,q.z)
     return support===undefined?-.149:clamp(support-view.y,-.209,.271)
    }
    return clamp(p.terrain.at(q.x,q.z,view.y,.213,1)-view.y,-.184,.188)
   }
   const rise=(side:number)=>{
    const f=feet[side],mid=.043*performer.actor.scale
    return floorAt(f.x+Math.sin(f.open)*mid,f.ankle-Math.cos(f.open)*mid)
   }
   this.air=lerp(this.air,p.air?1:0,1-Math.exp(-17*dt))
   const a=wrap(follow.yaw-view.yaw)
   const wall=!i.takeover&&!gesture&&!this.routine&&!halt&&!this.tour&&!this.room&&!p.air&&!p.roof&&
    view.swim<.045&&view.duck<.16&&this.air<.16?beside(view,i.mesh,i.blockers,i.traffic.cars):undefined
   this.rig.set(performer.sample({
    street:true,routine:this.routine,gesture,halt,eye:gesture&&follow.inside&&!rear?camera:undefined,
    feet,axisX:view.axisX,axisF:view.axisF,driveLean:view.driveLean,crossLean:view.crossLean,
    talk:i.street.wave?reply(1.57-i.street.wave,i.active):0,
    greeting:i.street.wave?2.55-i.street.wave*1.624:this.crewWave,waveSide:i.street.waveSide,
    clock:stamp,speed:view.stride,phase:view.step,air:this.air,
    flight:this.jump.sample(view,stamp),crouch:view.duck,swim:view.swim,
    left:rise(0),right:rise(1),floorAt,onRoof:!!p.roof&&!p.air,kerb:view.kerb,lean:view.lean,
    look:lerp(clamp(a,-1,1)*.551*(1-smooth(1.5,2.62,Math.abs(a))),i.street.gaze,Math.abs(i.street.conversation)),
    pitch:.346*follow.tilt},wall))
   if(i.takeover){takePose(this,i.takeover,performer,stamp);this.rig.set(performer.pack())}
  }else{
   this.planted.reset();this.jump.reset();this.air=0
   motor!.seat(performer,stamp,view.steering,cockpit,this.place)
   this.rig.set(performer.pack())
  }
  return {lens:this.lens,rig:this.rig,place:this.place,view,foot,motor,cockpit,helmet:motor?.bp.id===9,hide:follow.hide}
 }
 resolve(active=this.i.active){
  let actor=this.models.get(active)
  if(!actor)this.models.set(active,actor=new Motion(active))
  return actor
 }
 dispose(){this.tour?.leave();this.tour=undefined;this.shifts.leave(false);this.index.close();this.i.sky.feed.stop()}
}

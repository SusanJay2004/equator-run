import {clamp,cos,sin,wrap,turn,decay,smooth,fmtTime} from '../../math'
import {Motor,Input} from '../../motion'
import {RidgeMarkers} from '../../ridgeMarkers'
import {Gelam,district,ladderAt,ladderSites} from '../gelamCourse'
import {corner,fromLane,onStreet,roofAngle} from '../gelamTiles'
import {L} from '../optics'
import type {Session} from '../client/main'
import {el} from '../client/dom'
import {entry} from '../client/ui'
import type {Performer} from '../performer'
import type {Exposure} from '../follow'
import {Stage} from './stage'
import {Programme} from './program'
import {roofHUD} from './ridgeChart'
import {courier} from './courier'
import {byId} from '../places'

export class Ridges extends Programme{
 roofs!:Gelam
 p!:Motor
 private stage!:Stage
 private markers!:RidgeMarkers
 private board
 private restore!:()=>void
 private tap=false
 private held=false
 private yawTime=0
 private camH=0
 private guide=0
 private stop=-1
 private climb=false
 private slot=0
 private cam={yaw:0}
 get yaw(){return wrap(this.a.i.follow.yaw-roofAngle)}
 get profile(){return this.a.db}
 get prefs(){return this.a.g.screen}
 get entrance(){return byId('roofs')!}
 constructor(a:Session,door:string,street:boolean){
  super(a,'roofs')
  this.board=roofHUD(a.i.atlas)
  el('roofCue').dataset.action='cue'
  this.slot=door==='roofs=2'?1:door==='roofs=3'?2:Math.max(0,ladderAt(a.point))
  this.climb=street
  const i=street?0:door.startsWith('roofs=')?+door.slice(-1):-1
  this.setup(district.rooftopRoutes.map((q,j)=>({
   name:q.title,sign:j?'play':'star',detail:q.sub,
   tag:j?this.profile.roofBest[j-1]?fmtTime(this.profile.roofBest[j-1]):'金牌 '+fmtTime(q.gold):this.profile.roofCards.length+' / 8'
  })),Math.max(0,i),i>=0)
 }
 protected actions(){
  return entry('toggle-guide','map','路线辅助',this.prefs.assist?'前进时沿标记转向，首次尝试时在障碍前减速':'手动控制跑动方向',this.prefs.assist?'开':'关')
 }
 command(id:string,e?:Event){
  if(this.lobby!=='play'&&id==='toggle-guide'){
   this.prefs.assist=!this.prefs.assist;this.a.book.config();this.display()
   return
  }
  super.command(id,e)
 }
 protected begin(track:number){
  const {i}=this.a
  const r=this.roofs=new Gelam(track,this.profile.roofCards,this.slot,this.climb)
  this.restore=i.borrow()
  const p=this.p=new Motor(this.climb?district.stairs[this.slot]:r.checkpoint)
  p.mode=i.p.mode='foot'
  i.p.place(onStreet(p))
  this.camH=p.y;this.held=this.tap=this.climb=false;this.yawTime=0;this.guide=0;this.stop=this.slot
  this.sync()
  i.sync()
  i.follow.set(i.p.yaw,0)
  this.stage=new Stage(this.a,corner.x,0,corner.z,undefined,roofAngle)
  this.markers=new RidgeMarkers(this.stage,district,L.ui)
 }
 protected teardown(){
  this.a.r.v.landmarks.roofView=undefined
  this.stage.dispose()
  this.board.active(false)
  this.restore()
  if(this.stop>=0){
   const {i}=this.a,v=ladderSites[this.stop]
   const q=i.access.plaza(v,v.yaw,undefined,.71)
   if(q){
    i.p.mode='foot';i.p.place(q);i.sync()
   }
  }
  this.options.forEach((row,j)=>row.tag=j?(this.profile.roofBest[j-1]?fmtTime(this.profile.roofBest[j-1]):'金牌 '+fmtTime(district.rooftopRoutes[j].gold)):this.profile.roofCards.length+' / 8')
 }
 private sync(){
  const a=this.a.point,p=this.p,c=cos(roofAngle),s=sin(roofAngle)
  Object.assign(a,onStreet(p))
  a.vx=p.vx*c-p.vz*s;a.vz=p.vz*c+p.vx*s;a.vy=p.vy
  a.step=p.step;a.stride=a.speed=p.speed;a.air=p.air||this.roofs.fromGround;a.grounded=!a.air
  a.duck=p.duck
 }
 protected action(s:string){
  if(s==='jobs')this.press('Tab')
  if(s==='cue')this.press(el('roofCue').dataset.command||'')
 }
 protected press(k:string){
  const r=this.roofs
  if(r.free){
   const map=this.board.atlas
   if(k==='KeyT'||k==='KeyM'){map.toggle();return}
   if(/^Digit[1-8]$/.test(k)){
    r.select(+k.slice(-1)-1)
    if(map.large)map.toggle()
    return
   }
   if(map.large&&(k==='Escape'||k==='Tab')){map.toggle();return}
  }
  if(k==='KeyR'){
   r.reset(this.p);this.sync();this.a.i.follow.set(this.a.point.yaw)
   this.camH=this.p.y;this.yawTime=0
   this.a.r.d.invalidate()
  }else if(k==='KeyE')r.request()
  else if(k==='KeyX')r.crouch()
  else if(k==='Space')this.tap=true
  else if(k==='KeyV')this.a.i.follow.change((this.a.i.follow.mode+1)%3)
  else if(k==='KeyY')void this.a.controls.pointer()
  else{
   if(k==='Escape'||k==='Tab')this.a.controls.clear()
   this.shortcuts(k)
  }
 }
 drag(dx:number,dy:number){
  if(this.lobby!=='play')return
  this.a.i.follow.look(dx*.00381,dy*.00361,true)
  this.yawTime=1.79
 }
 zoom(d:number){if(this.lobby==='play')this.a.i.follow.scroll(d)}
 protected advance(k:Input,dt:number){
  const r=this.roofs,a=this.a,p=this.p,f=a.i.follow
  const key={...k,jump:this.tap||k.jump&&!this.held}
  this.held=k.jump;this.tap=false
  const assisted=this.prefs.assist
  const rate=!assisted||this.profile.roofBest[r.track-1]||k.boost?1:r.practiceRate(p)
  const result=r.update(p,key,dt*rate,assisted)
  this.sync()
  this.yawTime=Math.max(0,this.yawTime-dt)
  if(result==='save'||result==='drop'||result==='lift'){
   f.set(a.point.yaw);this.camH=p.y;this.yawTime=0
   a.r.d.invalidate()
  }else if(r.line||r.fromGround||!r.free&&assisted&&this.yawTime===0){
   const yaw=r.fromGround?0:r.facing(p)
   f.yaw=turn(f.yaw,yaw+roofAngle,r.line?7.54:8.46,dt)
   f.tilt=decay(f.tilt,0,4.1,dt)
  }
  if(result==='street'){this.stop=r.entry;a.rooms.exit();return}
  if(result==='tape'){
   this.profile.money+=r.cards.length===8?1750:250
   a.save()
  }
  if(result==='end'){
   const m=r.award,q=this.profile.roofBest,old=q[r.track-1],best=!old||r.elapsed<old
   if(best)q[r.track-1]=r.elapsed
   const reward=r.path.pay+(m==='金'?600:m==='银'?300:0)+(r.falls?0:180)
   this.profile.money+=reward
   this.finish({title:r.path.title+'　·　'+m+'牌',score:fmtTime(r.elapsed)+(best?'　新纪录':''),
    detail:'起跳 '+r.jumped+' 次　滑铲 '+r.rolled+' 次　滑索 '+r.grabbed+' 段　复位 '+r.falls+' 次',reward})
  }else if(result==='time')this.finish({title:'超出交接时间',detail:'已通过 '+r.gate+' / '+r.path.gates.length+' 个检查点'})
 }
 private act=(body:Performer)=>courier(body,this.p,this.roofs)
 private frame(dt:number):Exposure{
  const {p,a,roofs:r}=this,f=a.i.follow
  const far=f.mode===1,head=f.mode===2
  const run=smooth(.3,9,p.speed),w=clamp(.93/a.r.d.camera.aspect,1,1.56)
  // Spring only the vertical component. A narrow ridge should not pull
  // the lens sideways when the runner crosses it at speed.
  this.camH=decay(this.camH,p.y,r.fromGround?31.13:p.air?8.57:21,dt)
  this.guide=decay(this.guide,run,6.56,dt)
  const along=r.line&&!head?r.through:0
  const yaw=this.cam.yaw=wrap(this.yaw-.348*along)
  const pitch=clamp((r.fromGround?.236:head?-.059:far?-.311:-.196)+f.tilt,-1.11,.924)
  const range=head?.015:(far?9.078:r.fromGround?3.82:4.493)*f.zoom*(1+(w-1)*.357)
  const sign=head?.018:r.fromGround?.391:.244+.352*along
  const x=p.x-range*sin(yaw)*cos(pitch)+sign*cos(yaw)
  const z=p.z+range*cos(yaw)*cos(pitch)+sign*sin(yaw)
  const h=head?1.583-.935*p.duck:r.fromGround?1.55:1.672-.912*p.duck+.207*this.guide-.227*along
  let y=(head?p.y:this.camH)+h-range*sin(pitch)
  if(!r.fromGround&&!head)y=Math.max(y,district.surface(x,z)+.517)
  const roll=a.g.reduced||!this.prefs.shake?0:r.line?.037*sin(Math.PI*r.timeOnLine):0
  a.r.v.landmarks.roofView={target:p,eye:{x,z}}
  this.stage.camera.position.set(x,y,z)
  return {...fromLane(x,z),y,yaw:yaw+roofAngle,pitch,roll,fov:(head?71:58)+this.guide*6.54+12*(w-1)}
 }
 protected paint(dt:number){
  const a=this.a,r=this.roofs
  const pose=this.frame(dt)
  this.markers.update(r,this.p,{awnings:[]},false,this.prefs.assist)
  a.r.render(dt,{pose,steady:!this.prefs.shake,hide:a.i.follow.mode===2,freeze:this.lobby!=='play',act:this.act})
  if(this.lobby==='play')this.board.update(this,{cam:this.cam},a.touch)
  else this.board.active(false)
 }
}

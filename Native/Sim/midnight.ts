import {Match} from './match'
import {Motor,type Input} from '../../src/motion'
import {Relay,relayStart,relayLabels,beamKeys,dodge,buttonVerbs} from '../../src/relay'
import {trackHeight} from '../../src/rail'
import {sin,cos} from '../../src/math'
import {relayPose} from '../../src/sg/venues/riderPose'
import {byId,type Waypoint} from '../../src/sg/places'
import type {Driver} from './driver'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import type {Ticket} from './excursion'
import {relayDeck,atNight,relayCamera,span,yaw} from './nightArt'

export function relayTickets(g:Driver,d:Waypoint):Ticket|undefined{
 if(d.id!=='relay')return
 return {title:d.title,latin:'MIDNIGHT RELAY / EAST COAST',detail:'W S 前后移动，A D 侧移。E 截取或换轨，J 反制，按住 Shift 集中。请勿在现实中模仿。',
  rows:[{head:'东海岸 · 午夜换轨',tag:'最佳 '+g.save.profile.relayBest,note:'取回四份录音证物，再抓住吊索。空格起跳，X 滑铲，R 从检查点重试。',go:()=>new Midnight(g)}]}
}
export class Midnight extends Match{
 readonly retry=true
 readonly p=new Motor(relayStart)
 readonly race=new Relay()
 private restoreSky?:()=>void
 private depart=false
 get nightExpress(){return this.race.t}
 constructor(g:Driver){super(g,byId('relay')!,{...span,y:span.y-trackHeight},{x:0,z:670},yaw)}
 start(){
  const {i}=this.g,{sky}=i
  this.restore=i.borrow()
  const {weather,hour,mode}=sky
  this.restoreSky=()=>{sky.setTime(mode,hour);sky.weather=weather;sky.step(i.p,0,Date.now(),true)}
  this.p.mode=i.p.mode='foot'
  this.race.place(this.p);this.sync()
  i.follow.set(i.p.yaw,0)
  sky.setTime('hold',.28);sky.weather='after';sky.step(i.p,0,Date.now(),true)
  this.cut()
 }
 leave(){
  super.leave();this.restoreSky?.()
  if(this.depart){
   const {i}=this.g,p=i.p
   i.applyCar();p.mode='heli';p.place(atNight(this.race.chopper))
   p.speed=22;p.vx=22*sin(p.yaw);p.vz=-22*cos(p.yaw)
   i.sync();i.follow.set(p.yaw,0)
   this.g.changes++
  }
 }
 exit(){return this.depart?undefined:this.door}
 private sync(){
  const {p,race:r}=this,v=this.g.i.p
  Object.assign(v,atNight(p))
  v.vx=cos(yaw)*p.vx-sin(yaw)*p.vz;v.vz=sin(yaw)*p.vx+cos(yaw)*p.vz
  v.step=r.step;v.speed=v.stride=p.speed
  v.air=p.air;v.grounded=!p.air
 }
 key(k:string){
  if(this.finished&&k==='F'){this.depart=true;this.g.endTour();return}
  super.key(k)
 }
 protected press(k:string){
  const r=this.race
  if(k==='V'){r.view=(r.view+1)%3;this.g.warp++}
  if(k==='R'&&r.t>0){r.retry();r.place(this.p);this.sync();this.g.warp++}
  if(k==='J'&&r.counter())this.sound('pulse0',.364,1.42)
  if(k==='E')r.request()
  if(k==='Space')r.takeoff()
  if(k==='X')r.crouch()
 }
 protected play(k:Input,dt:number){
  const {p,race:r,g}=this,db=g.save.profile
  const e=r.update(p,k,dt)
  this.sync()
  if(e==='back')g.warp++
  if(e==='grab'||e==='rope')this.sound('latch0',.34,1.36)
  if(e==='leap'||e==='jump'||e==='slide')this.sound('swish',.32,e==='jump'?1.12:.794)
  if(e==='bump'||e==='touchdown')this.sound('blow4',.571,.72)
  if(e==='warning')this.sound('pulse1',.218,1.532)
  if(e==='avoid')this.sound('latch1',.16,1.708)
  if(e==='finish'){
   const best=db.relayBest<r.total
   db.relayRuns++;if(r.perfect)db.relayClean++
   db.relayBest=Math.max(db.relayBest,r.total)
   this.finish('午夜换轨  /  '+r.rank,r.total.toLocaleString('en-US')+' 分'+(best?'  新纪录':''),
    '避开 '+r.evaded+' / 9  ·  反制 '+r.jam+' / 3  ·  F 接管直升机',r.payout)
  }
 }
 protected info(){
  const r=this.race,avoid=r.avoid,h=avoid&&r.eta<1.79,near=r.window!==-1
  const prompt=r.failed?'R  重试':h?beamKeys[avoid.type]+'  '+dodge[avoid.type]:r.synced?'J  反制':r.ready?'E  '+buttonVerbs[r.index]:
   r.close||r.lift||r.leap?'V  视角':r.dx>0?'W  前进':'S  后退'
  const detail=r.t<0?'即将发车  ·  '+Math.ceil(-r.t):r.lift?'接应中  /  '+r.rank:
   '距目标 '+Math.abs(r.dx).toFixed(1)+' m  ·  '+r.total+' 分'
  const body=r.failed?r.why:h?'扫描倒计时 '+Math.max(0,r.eta).toFixed(2)+' s':near?r.synced?'信号重合  ·  立即反制':'J 反制  /  等待 '+Math.max(0,r.offset).toFixed(2)+' s':
   r.flashTime>0?r.flash:r.close&&r.opening>r.t?'距离交接窗口 '+(r.opening-r.t).toFixed(1)+' 秒':'Shift 集中 '+r.focus.toFixed(1)+' s  ·  V 切镜  ·  R 重试'
  return {header:'午夜换轨  /  东海岸',label:relayLabels[r.index],detail,prompt,body,meter:r.focus/6}
 }
 protected pose(a:Frame){
  const {race:r,p}=this,actor=this.frame()
  actor.group.position.set(p.x,p.y,p.z);actor.group.rotation.set(0,-p.yaw,0)
  relayPose(actor,r)
  relayCamera(p,r,this.cam)
  a.hide=r.boarding>.666
 }
 props(s:SceneProps){relayDeck(s,this.race,this.p)}
}


export function nightReel(g:Driver,j:number){
 const t=new Midnight(g),r=t.race
 g.board(t)
 r.view=[0,1,0,1,0,2,1,0,1,2,1,0,1,2,0][j]
 const target=[-1.739,1.27,8.28,10.18,16.03,16.728,24.731,34.76,35.971,36.247,44.81,59.2,65.62,67.07,69.38][j]
 for(let h=0;h<5600&&r.t<target&&!t.finished;h++){
  const a=r.avoid
  let bits=r.close?0:r.dx>0?1:2
  if(a&&r.eta<.524){
   if(a.type===0&&!r.jump)t.key('Space')
   if(a.type===1&&!r.slide)t.key('X')
   if(a.type>1)bits|=a.type===2?4:8
  }
  if(r.window>=0&&r.offset<.022)t.key('J')
  if(r.ready)t.key('E')
  t.step(g.input(bits),1/60)
 }
}

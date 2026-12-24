import {relayPose} from './riderPose'
import {Motor,type Input} from '../../motion'
import {offset,type Pose,cos,sin} from '../../math'
import {Relay,relayStart} from '../../relay'
import {RelayHUD} from '../../relayHUD'
import {RelayView} from '../../relayView'
import {trackHeight} from '../../rail'
import {el} from '../client/dom'
import {entry} from '../client/ui'
import type {Session} from '../client/main'
import {alignments,nightCentre} from '../expressLine'
import {L} from '../optics'
import {seaLevel} from '../ground'
import {Programme} from './program'
import {Stage} from './stage'

const span=alignments[1].at(nightCentre)
const origin={x:0,y:trackHeight,z:670}
export function onExpress(p:Pose){
 return {...offset(span,span.angle+Math.PI/2,p.x,p.z-670),y:p.y+span.y-trackHeight,yaw:p.yaw+span.angle}
}
export class Midnight extends Programme{
 r!:Relay
 private p!:Motor
 private view!:RelayView
 private stage!:Stage
 private restore!:()=>void
 private board=new RelayHUD()
 private away=false
 constructor(a:Session){
  super(a,'relay')
  for(const k of el('relayBoard').querySelectorAll<HTMLElement>('[data-relay]')){
   const s=k.dataset.relay!
   if(['Space','KeyE','KeyJ','KeyV','KeyR','KeyX'].includes(s))k.dataset.key=s
   else k.dataset.hold=s
  }
  this.setup([{name:'午夜换轨',detail:'东海岸 · 收集四件录音证物，抓住接应机吊索。请勿在现实中模仿。',tag:'海岸线',sign:'train'}],0,true)
 }
 protected actions(){
  if(this.lobby==='result')return entry('pickup','heli','接管直升机','空格上升，X 下降。沿着海岸飞回市中心。')
  return ''
 }
 command(id:string,e?:Event){
  if(id==='pickup'&&this.lobby==='result'){
   this.away=true
   this.a.rooms.exit()
  }else super.command(id,e)
 }
 protected begin(){
  const {a}=this,{i}=a
  this.away=false
  this.restore=i.borrow()
  const r=this.r=new Relay()
  this.p=new Motor(relayStart)
  this.p.mode=i.p.mode='foot'
  r.place(this.p);i.p.place(onExpress(this.p))
  i.sky.setTime('hold',.28);i.sky.weather='after'
  i.sync()
  this.stage=new Stage(a,span.x,span.y,span.z,origin,span.angle)
  this.view=new RelayView(this.stage,L.small,()=>false)
  a.r.v.express.night=r
  a.controls.clear()
 }
 protected teardown(){
  const {a}=this,{i}=a
  a.r.v.express.night=undefined
  this.stage.dispose()
  this.restore()
  this.board.active(false)
  if(this.away){
   const p=i.p
   i.applyCar();p.mode='heli'
   p.place(onExpress(this.r.chopper))
   p.speed=22;p.vx=22*sin(p.yaw);p.vz=-22*cos(p.yaw)
   i.sync();i.follow.set(p.yaw)
  }
  a.r.apply(false,true)
 }
 protected advance(k:Input,dt:number){
  const r=this.r,p=this.p,a=this.a,v=a.point
  const event=r.update(p,k,dt)
  Object.assign(v,onExpress(p))
  const s=sin(span.angle),c=cos(span.angle)
  v.vx=c*p.vx-s*p.vz;v.vz=s*p.vx+c*p.vz
  v.step=r.step;v.speed=v.stride=p.speed
  v.air=p.air;v.grounded=!p.air
  if(event==='back')a.r.d.invalidate()
  if(event==='finish'){
   const db=a.db,best=db.relayBest<r.total
   db.relayRuns++;if(r.perfect)db.relayClean++
   db.relayBest=Math.max(db.relayBest,r.total)
   db.money+=r.payout
   a.log.check()
   this.finish({title:'午夜换轨　/　'+r.rank,score:r.total.toLocaleString()+' 分'+(best?'　新纪录':''),
    detail:r.brief+'。可接管接应机继续飞行。',reward:r.payout})
  }
 }
 protected press(code:string){
  switch(code){
   case 'KeyV':this.r.view=(this.r.view+1)%3;this.a.r.d.invalidate();break
   case 'KeyR':this.r.retry();this.a.r.d.invalidate();break
   case 'KeyJ':this.r.counter();break
   case 'KeyE':this.r.request();break
   case 'KeyX':this.r.crouch();break
   case 'Space':this.r.takeoff();break
   default:this.shortcuts(code)
  }
 }
 protected action(code:string){if(code==='jobs')this.pause()}
 protected paint(dt:number){
  const {a,r,stage}=this
  stage.reflow()
  this.view.update(r,this.p,!a.g.reduced&&a.g.screen.shake,false)
  a.r.render(dt,{pose:stage.worldLens(),act:b=>relayPose(b,r),steady:true,hide:r.boarding>.666,
   mirror:seaLevel,freeze:this.lobby!=='play'})
  if(this.lobby==='play')this.board.update(r,a.touch)
  else this.board.active(false)
 }
}

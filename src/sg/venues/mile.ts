import {aliases,liftSide} from '../../amberVisit'
import {visitSky} from '../../amberPlan'
import {directory,directoryKey} from '../../amberMenu'
import {PinHUD} from '../../pinHud'
import {PinTable,pinGoal} from '../../pins'
import {machineSpot,PinMachine} from '../../pinMachine'
import {Stage,type Interior} from './stage'
import type {Session} from '../client/main'
import {fill,visible,toast} from '../client/dom'
import {golden,mileAt,mileDoors,mileGate,mileLink,toBeach,toMile} from '../goldenMile'
import type {Input} from '../../motion'

export class MileVisit implements Interior{
 readonly id='amber'
 readonly directoryPlace:number
 directory:string
 pins?:PinTable
 private stage?:Stage
 private machine?:PinMachine
 paidAtPins=0
 constructor(readonly a:Session,readonly hud:PinHUD){
  const i=this.directoryPlace=mileAt(this.a.point)
  this.directory=liftSide(this.p)?'lift':i>=2&&i<=5||i===7||i===9?'shop':'guide'
  this.display()
 }
 get p(){
  const p=this.a.point
  return {...toMile(p.x,p.z,p.y,p.yaw),mode:p.mode}
 }
 get hour(){return this.a.i.sky.hour}
 get yaw(){return this.a.point.yaw}
 get profile(){return this.a.db}
 display(){
  visible('mile',!this.pins)
  if(this.pins)this.hud.show(this)
  else fill('amDialog',directory(this,mileDoors))
 }
 private jump(i:number,lens=false){
  const t=mileLink(aliases[i]||'')
  if(!t)return
  const guide=!lens&&(i>=2&&i<=5||i===7||i===9)
  if(!guide)t.group='街区'
  void this.a.go(t).then(()=>{
   if(lens&&this.a.playing&&!this.a.rooms.active)this.a.show('camera')
  })
 }
 private begin(){
  const d=toBeach(machineSpot)
  if(!this.stage){
   this.stage=new Stage(this.a,d.x,d.y,d.z,machineSpot,golden.angle)
   this.machine=this.a.r.v.landmarks.machine
   this.a.r.v.landmarks.concentrating=true
  }
  this.a.controls.clear()
  this.pins=new PinTable()
  this.paidAtPins=0
  this.display()
 }
 private settle(p:PinTable){
  if(!p.over||p.paid)return
  p.paid=true
  const b=this.profile.pins,record=p.score>b.best,won=p.score>=pinGoal
  b.balls+=3;b.jackpots+=p.jackpots
  b.best=Math.max(b.best,p.score)
  this.paidAtPins=(record?120:0)+(won?180:0)+(won&&!b.clears?650:0)+Math.min(900,Math.floor(p.score/100)*2)
  if(won)b.clears++
  this.profile.money+=this.paidAtPins
  this.a.save()
 }
 tick(k:Input,dt:number){
  if(!this.pins)return
  const key=(s:string)=>!!this.a.controls.has(s)
  this.pins.update(dt,{left:key('KeyA')||key('ArrowLeft'),right:key('KeyD')||key('ArrowRight'),
   pull:key('Space')||key('ArrowDown'),bump:key('KeyX')||key('ArrowUp')})
  this.pins.cues.length=0
  this.settle(this.pins)
 }
 draw(dt:number){
  if(!this.pins||!this.machine||!this.stage){this.a.r.render(dt,{steady:true});return}
  const s=this.stage,p=this.pins
  s.reflow()
  this.machine.step(s,p,p.clock)
  this.machine.frame(s,p,!this.a.g.reduced&&this.a.g.screen.shake)
  s.draw(dt)
  this.hud.show(this)
 }
 key(k:string){
  const p=this.pins
  if(p){
   if(k==='KeyF'){this.a.rooms.exit();return}
   if(k==='KeyR'&&p.over){this.begin();return}
   if(k==='KeyV')p.view=1-p.view
   if(k==='Escape'||k==='Tab'){
    if(p.over){this.a.rooms.exit();return}
    p.pause=!p.pause
    this.a.controls.clear()
   }
   this.display()
   return
  }
  const op=directoryKey(this,k)
  if(op)this.command('am-'+op)
 }
 command(cmd:string){
  const a=this.a,i=this.directoryPlace
  if(cmd.startsWith('pin-')&&this.pins){this.key(cmd.slice(4));return}
  if(this.pins)return
  const op=cmd.slice(3)
  if(cmd==='resume'||op==='back'){a.rooms.exit();return}
  if(op==='guide'){this.directory='guide';this.display();return}
  if(/^go\d$/.test(op)){this.jump(+op.slice(-1));return}
  if(/^level[0-3]$/.test(op)){
   const s=liftSide(this.p)
   if(s)void a.go({...mileGate,...toBeach(visitSky(+op.slice(-1),s)),tilt:0,group:'街区'})
   return
  }
  if(this.directory!=='shop')return
  if(i===2&&op==='order'&&this.profile.money>=6){
   this.profile.money-=6;a.rooms.nourished=240;a.rooms.exit()
   a.hud.note('青柠船面  ·  漫游氮气加速回充 4 分钟',3.43)
  }
  if(i===3&&(op==='lens6'||op==='lens8'))this.jump(+op.slice(-1),true)
  if(i===4){
   const h=op==='morning'?6.75:op==='sunset'?18+50/60:op==='night'?22.5:undefined
   if(h!==undefined||op==='live'){
    a.g.clock=h===undefined?'sg':'hold'
    if(h!==undefined)a.g.hour=h
    a.changed(true)
    a.rooms.exit()
    toast(h===undefined?'已跟随新加坡时间':'时钟已固定，按 T 恢复新加坡时间。')
   }
  }
  if(i===5&&op==='game')this.begin()
  if(i===7&&op==='bus'||i===9&&op==='taxi'){
   a.agenda.start({kind:i===7?'bus':'taxi',id:i===7?0:a.db.taxi%3})
  }
 }
 close(){
  this.a.r.v.landmarks.concentrating=false
  this.stage?.dispose()
  this.hud.hide()
  visible('mile',false);fill('amDialog','')
 }
}

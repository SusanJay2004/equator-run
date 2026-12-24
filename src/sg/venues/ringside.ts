import * as T from 'three'
import {clamp,sin} from '../../math'
import {kickPose} from './kickPose'
import type {Input} from '../../motion'
import {guild} from '../../guild'
import {sparKeys,Sparring} from '../../spar'
import {SparHUD} from '../../sparHUD'
import {SparView} from '../../sparView'
import {el} from '../client/dom'
import type {Session} from '../client/main'
import {castStyles} from '../costume'
import {L} from '../optics'
import {Performer} from '../performer'
import {Athlete} from './athlete'
import {Programme} from './program'
import {Stage} from './stage'
import {ring} from './rooftopGym'

const origin={...guild,y:0}
export class SparVisit extends Programme{
 bout!:Sparring
 private stage!:Stage
 private view!:SparView
 private board=new SparHUD()
 private actors:Athlete[]=[]
 private here=new T.Vector3()
 constructor(a:Session){
  super(a,'spar')
  for(const b of el('sparBoard').querySelectorAll<HTMLElement>('[data-spar]')){
   const k=b.dataset.spar!
   b.dataset.hold=k
  }
  this.setup([{name:'南拳擂台',tag:'三场',detail:'W S 进退，A D 绕步，J 冲拳，K 侧踢，Shift 闪身。金色提示亮起时按空格格挡，蓄满气后按 E 双推掌。'}])
 }
 protected begin(){
  const {a}=this,{cast}=a.r.v
  this.bout=new Sparring()
  this.stage=new Stage(a,ring.x,ring.y,ring.z,origin,ring.yaw)
  this.view=new SparView(this.stage,L.ui,L.small)
  const user=a.i.active
  const ids=[user,1,2,3]
  const alt=[3,3,0,1]
  const tones=[0x61ffdf,0xff5537,0xff5eae,0xf7b244]
  const trim=[0x102134,0x421b22,0x220c38,0x342315]
  this.actors=ids.map((id,j)=>{
   const b=new Performer(j&&user===id?alt[id]:id,cast.f,cast.words,cast.data,true,undefined,
    {kit:'boxing',stripe:tones[j],second:trim[j]})
   b.group.visible=!j
   this.stage.scene.add(b.group)
   return new Athlete(b)
  })
 }
 protected advance(k:Input,dt:number){
  const b=this.bout,a=this.a
  b.update(k,dt)
  b.sounds.length=0
  if(!b.done)return
  const db=a.db,top=b.win&&b.score>db.sparBest
  if(b.win){
   db.sparWins++;db.sparBest=Math.max(db.sparBest,b.score)
   db.parries=Math.max(db.parries,b.parries);db.money+=b.reward
  }
  this.finish({title:b.win?'三战全胜':'切磋结束',detail:b.summary+(b.win?'':'。看到金色提示，按空格精准格挡。'),
   score:b.score+' 分'+(top?'　新纪录':''),reward:b.reward})
 }
 protected action(k:string){if(k==='jobs')this.pause()}
 protected press(k:string){
  const type=sparKeys[k]
  if(type)this.bout.request(type)
  else this.shortcuts(k)
 }
 protected paint(dt:number){
  const {a,stage:s,bout:b,actors}=this
  const bow=sin(Math.PI*clamp((b.intro-.5)/.981))
  const time=b.elapsed-b.intro
  const all=actors.map((o,j)=>o.body.group.visible=!j||j===1+b.level)
  kickPose(actors[0],b.me,time,bow)
  kickPose(actors[1+b.level],b.foe,time+.8,bow)
  s.reflow()
  this.view.update(b,dt,!a.g.reduced&&a.g.screen.shake)
  s.draw(dt,()=>{
   for(let i=0;i<actors.length;i++)if(all[i]){
    const v=this.here.copy(actors[i].body.group.position).applyQuaternion(s.scene.quaternion).add(s.offset)
    a.r.v.spots.put(v.x,s.focus.y+.257,v.z,ring.yaw,.791,.814,.612)
   }
  })
  if(this.lobby==='play')this.board.update(b,castStyles[a.i.active].name)
  else this.board.active(false)
 }
 protected teardown(){
  this.board.active(false)
  for(const p of this.actors)p.body.dispose()
  this.actors=[]
  this.stage.dispose()
 }
}

import {Vector3} from 'three'
import {Rally,meetings} from '../../rally'
import {RallyHUD} from '../../rallyUI'
import {RacketHall} from '../../rallyCourt'
import {courtPose} from '../../rallyPose'
import {rallyKey} from '../../rallyKeys'
import {Performer} from '../performer'
import {castStyles} from '../costume'
import {Athlete} from './athlete'
import {Stage} from './stage'
import {Programme} from './program'
import {courts} from './grounds'
import type {Session} from '../client/main'
import type {Input} from '../../motion'
const origin={x:0,y:0,z:0}
export class ShuttleVisit extends Programme{
 play!:Rally
 private view!:RacketHall
 private stage!:Stage
 private ui=new RallyHUD()
 field:Athlete[]=[]
 private n:number
 private here=new Vector3()
 constructor(a:Session,id:string){
  super(a,id)
  this.n=courts.findIndex(t=>t.id===id)
  const event=meetings[this.n],s=a.db.swings
  this.setup([
   {name:'对阵'+event.name,detail:event.bio,tag:s.games[this.n]?s.won[this.n]+' 胜 / '+s.games[this.n]+' 场':this.n?'7 分制':'5 分制'},
   {name:'同屏双人',detail:'玩家一用 WASD 和 J K L，玩家二用方向键和数字 1 2 3。',tag:'7 分制'}
  ])
 }
 protected begin(i:number){
  const a=this.a,cast=a.r.v.cast,n=this.n,where=courts[n],user=a.i.active
  const rig=(id:number,first:boolean)=>{
   const body=new Performer(id,cast.f,cast.words,cast.data,true,undefined,
    {kit:'hall',stripe:first?0x42dadf:0xff673e,second:first?0x202a48:0xe3e6d6})
   this.stage.scene.add(body.group)
   return new Athlete(body)
  }
  this.play=new Rally(n+3*i,((Math.random()*1e7)|0)+1,castStyles[user].name)
  this.play.skill={...this.play.skill,court:where.name}
  a.r.v.landmarks.badminton={id:this.id,game:this.play}
  this.stage=new Stage(a,where.x,where.y,where.z,origin,where.angle)
  this.view=new RacketHall(this.stage)
  this.field=[rig(user,true),rig([3,2,1][n],false)]
 }
 protected action(){}
 protected press(key:string){
  if(!this.shortcuts(key))rallyKey(this.play,key,k=>this.a.controls.has(k))
 }
 protected advance(k:Input,dt:number){
  const v=this.play,a=this.a
  const has=(s:string)=>a.controls.has(s)
  if(v.pair){
   v.setAxes(0,has('KeyD')-has('KeyA'),has('KeyW')-has('KeyS'))
   v.setAxes(1,has('ArrowRight')-has('ArrowLeft'),has('ArrowUp')-has('ArrowDown'))
  }else v.setAxes(0,k.steer,k.gas)
  v.advance(dt)
  v.sounds.length=0
  if(v.phase!=='done')return
  const r=v.result(a.db.swings)
  if(!r)return
  a.db.money+=r.reward
  this.ui.active(false)
  this.finish({title:(r.winner?v.opponent:r.pair?'玩家一':v.user)+'获胜',
   score:r.score.join('  –  '),detail:'最长回合 '+r.longest+' 拍  ·  精准击球 '+r.perfect+' 次'+
    (r.smash?'\n最快扣杀 '+r.smash+' km/h':''),reward:r.reward})
 }
 protected paint(dt:number){
  const {a,play:v,stage:s}=this
  s.reflow()
  this.view.camera(v,!a.g.reduced&&a.g.screen.shake,origin)
  this.view.match(v,(p,frame,bat)=>{
   const player=this.field[p.side]
   const t=frame.spin/31.317
   courtPose(player,bat,p,frame,p.x,p.z,t,player.body.scale)
   player.solve(t,.059,bat,p.side*Math.PI)
  })
  s.draw(dt,()=>{
   for(const hero of this.field){
    const v=this.here.copy(hero.body.group.position).applyQuaternion(s.scene.quaternion).add(s.offset)
    a.r.v.spots.put(v.x,s.focus.y+.209,v.z,courts[this.n].angle,.857,.961,.657)
   }
  })
  if(this.lobby==='play')this.ui.show(v,a.touch)
 }
 protected teardown(){
  this.a.r.v.landmarks.badminton=undefined
  this.ui.active(false)
  for(const p of this.field)p.body.dispose()
  this.view.dispose()
  this.stage.dispose()
 }
}

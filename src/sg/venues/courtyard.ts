import {TableGame,chessID} from '../../teaHouse'
import {TeaUI} from '../../teaUI'
import {TeaView} from '../../teaView'
import {Performer} from '../performer'
import {smooth} from '../../math'
import {Slide,tail,landAt} from '../../playground'
import {Playground} from '../../playgroundView'
import {dragon as origin} from '../../residents'
import {ParkUI} from '../../parkUI'
import {Motor,type Input} from '../../motion'
import {decodeScore} from '../../scorebook'
import {playLot,teaCentre} from './neighbours'
import {Stage,type Interior} from './stage'
import {toast} from '../client/dom'
import type {Session} from '../client/main'
import {byId} from '../places'

export const chessLink=()=>chessID(location.hash)>=0||location.hash.startsWith('#xq=')?byId('chess'):undefined

export class TeaVisit implements Interior{
 readonly id='chess'
 readonly yaw=0
 readonly chess:TableGame
 readonly stage:Stage
 readonly view:TeaView
 private player?:Performer
 private opponent=-1
 private companion(){
  const {chess:q,a}=this
  const id=q.place
  if(this.opponent!==id){
   const cast=a.r.v.cast
   this.opponent=id
   this.player?.dispose()
   const guest=[
    {n:1,age:.22,hair:0x281d1c,skin:0xc2855a,palette:[0xf1d393,0x3e543a,0xf8edc5,0x31585f]},
    {n:4,age:0,hair:0x4a1b2d,skin:0xefbb9e,palette:[0x649bb4,0xffe2d1,0xe89e32,0x405363]},
    {n:3,age:1,hair:0x918880,skin:0xca8866,palette:[0x184b54,0x205b5b,0xe07624,0xd5cd9c]}
   ][id]
   const player=this.player=new Performer([1,2,3][id],cast.f,cast.words,cast.data,true,guest)
   const body=player.group
   body.position.set(teaCentre.x,teaCentre.y+.612-.347*player.scale,teaCentre.z-1.004)
   body.rotation.y=Math.PI
   this.stage.scene.add(body)
  }
  const player=this.player!,time=a.i.clock
  const glance=.24*Math.sin(time*.83)+.11*Math.sin(time*1.39)
  player.pose({clock:time,phase:0,speed:0,seated:1,rest:1,pitch:q.panel==='tables'?-.16:-.54,look:glance,talk:q.motion?.14:0})
 }
 constructor(private a:Session,private ui:TeaUI){
  const t=teaCentre
  this.stage=new Stage(a,t.x,t.y,t.z,t)
  this.view=new TeaView(this.stage,undefined,t)
  const s=decodeScore(location.hash)
  this.chess=new TableGame(s?.id??Math.max(0,chessID(location.hash)),a.db.chess)
  if(s)this.chess.visit(s)
  else if(location.hash.startsWith('#xq='))toast('这份棋谱不完整，请检查分享链接。')
 }
 private commit(){
  const q=this.chess
  if(q.changed){
   this.a.db.money+=q.prize;q.prize=0;q.changed=false;this.a.save()
  }
 }
 tick(k:Input,dt:number){
  const q=this.chess
  q.tick(dt)
  if(q.nextSound)this.a.rooms.sound(q.nextSound)
  q.nextSound=undefined
  this.commit()
 }
 draw(dt:number){
  const {a,stage:s,chess:q}=this
  s.reflow()
  this.companion()
  this.view.draw(q,a.i.clock,dt,a.i.sky.sun.alt<0?1:0)
  s.draw(dt)
  this.ui.paint(q,this.view)
 }
 key(code:string){if(this.ui.key(code,this)==='leave')this.a.rooms.exit()}
 command(id:string){
  if(id.startsWith('tea-')&&this.ui.control(id.slice(4),this)==='leave')this.a.rooms.exit()
 }
 close(){
  this.commit()
  this.ui.close()
  this.player?.dispose()
  this.view.cleanup()
  this.stage.dispose()
 }
}

export class SlideVisit implements Interior{
 readonly id='dragon'
 readonly yaw=0
 readonly stage:Stage
 readonly ui=new ParkUI()
 readonly p=new Motor(tail)
 readonly view:Playground
 dragon!:Slide
 constructor(private a:Session){
  const t=playLot
  this.stage=new Stage(a,t.x,t.y,t.z,{...origin,y:0})
  this.view=new Playground(this.stage)
  this.startJob()
 }
 sound(label:string){this.a.rooms.sound(label)}
 startJob(){
  this.dragon=new Slide(this.a.db.slide)
  this.p.move(tail)
  this.a.r.d.invalidate()
 }
 tick(k:Input,dt:number){
  const q=this.dragon
  if(q.tick(this.p,dt)){this.a.db.money+=q.award;this.a.save()}
  q.sound=0
 }
 draw(dt:number){
  const {a,stage:s,dragon:q}=this,p=q.pos
  s.reflow()
  this.view.render(q,a.i.clock)
  s.draw(dt,actor=>{
   const body=actor.group
   body.visible=true
   body.position.set(p.x,p.y-(.118+.043*smooth(landAt,landAt+.4,q.t))*p.fold,p.z).add(s.offset)
   body.rotation.set(-p.incline*.82,-p.yaw,0,'YXZ')
   body.scale.setScalar(.901*actor.scale)
   actor.pose({clock:a.i.clock,speed:p.speed,phase:p.stride,seated:p.fold,slide:p.fold,pitch:.68*p.incline,
    left:p.stepHeight*Math.cos(p.stride),right:-p.stepHeight*Math.cos(p.stride)})
  })
  this.ui.paint(this,s.canvas)
 }
 key(code:string){if(this.ui.key(code,this)==='leave')this.a.rooms.exit()}
 command(id:string){
  if(id.startsWith('park-')&&this.ui.control(id.slice(5),this)==='leave')this.a.rooms.exit()
 }
 close(){
  this.ui.hide()
  this.stage.dispose()
 }
}

import {el,fill,ink,toast,visible} from '../client/dom'
import {slim} from '../client/ui'
import type {Session} from '../client/main'
import {byId,landing} from '../places'
import {liftDoors,liftNames,liftStops,liftIndex,LineRide} from '../lineRide'
import type {Input} from '../../motion'
import {Stage} from './stage'
import {PanoramaPod} from './skyPod'
import {Programme} from './program'

const words=[
 '离开港口，越过跨海航道。在英比奥下车，步行可换乘圣淘沙线。',
 '高层候车厅设在港湾第二大厦。从这里可继续前往花柏山或圣淘沙。',
 '缆车越过山脊，回望吉宝港、游轮码头和森林。',
 '车站靠近圣淘沙心之音步道，站外可前往名胜世界。',
 '穿过圣淘沙的树林。这里可以步行换乘花柏山线。',
 '往西望向海峡。出站后可前往炮台和西乐索海滩。'
]
const views=['随舱','舱内','环绕']
export class CableVisit extends Programme{
 private from:number
 private next:number[]
 private lens!:PanoramaPod
 private stage!:Stage
 private hidden=false
 private rate=1
 ride!:LineRide
 constructor(a:Session,id:string){
  super(a,id)
  this.from=liftIndex(id)
  this.next=liftStops(this.from)
  this.setup(this.next.map(k=>({name:'开往'+liftDoors[k].title,detail:words[k],tag:liftNames[Math.floor(k/3)],sign:'cable'})))
 }
 protected begin(i:number){
  const t=this.ride=new LineRide(this.from,this.next[i],this.a.i.clock)
  this.stage=new Stage(this.a,0,0,0)
  this.lens=new PanoramaPod(this.stage,t)
  this.a.r.v.landmarks.lift=t
  this.hidden=false
  this.rate=1
  const d=liftDoors[t.to]
  const key=(k:string)=>'<kbd>'+k+'</kbd>'
  fill('lift-ui','<header><div><small>'+liftNames[t.link.line]+'　/　'+d.en.toUpperCase()+'</small>'+
   '<strong>'+d.title+'</strong></div><div class="rope-readout"><span id="lift-mode"></span><b id="lift-alt"></b></div>'+
   '<div class="trip-rail"><i id="lift-pin"></i></div></header>'+
   '<div class="lift-nav">'+slim('lift-pause','暂停','pause')+slim('lift-shutter','拍照','camera')+'</div>'+
   '<footer><button data-cmd="lift-view">'+key('V')+'<span id="lift-view"></span></button>'+
   '<button data-hold="KeyW">'+key('W')+'按住快放</button>'+
   '<button data-cmd="lift-end">'+key('E')+'到站</button></footer>')
 }
 protected paint(dt:number){
  const t=this.ride
  this.lens.draw(dt)
  visible('lift-ui',!this.hidden&&this.lobby==='play')
  if(this.hidden)return
  ink('lift-mode',t.phase+(this.rate>1.133?'  ×'+this.rate.toFixed(1):''))
  ink('lift-view',views[t.view]+'视角')
  ink('lift-alt',Math.round(t.car.y+1.37)+' m')
  el('lift-pin').style.width=(t.progress*100).toFixed(2)+'%'
 }
 protected advance(k:Input,dt:number){
  const t=this.ride
  this.rate+=(k.gas>.376?5-this.rate:1-this.rate)*(1-Math.exp(-7.51*dt))
  t.step(dt*this.rate)
  if(t.arrived)this.stopAt(t.to)
 }
 private stopAt(id:number){
  const a=this.a,v=byId(liftDoors[id].id)!
  this.rate=1
  a.rooms.exit(true)
  if(a.i.visit(landing(v))){
   a.i.populate();a.i.follow.look(0,-.193,true)
   a.nav.set()
   a.r.d.invalidate()
   a.hud.welcome(performance.now())
   a.hud.note(v.title+'   /   '+v.en,3.48)
   a.save()
  }else toast('站台暂不可用，已返回上车站')
  a.refresh()
 }
 protected press(k:string){
  if(k==='KeyR'||k==='KeyF'){this.stopAt(this.from);return}
  if(k==='KeyE'){this.stopAt(this.ride.to);return}
  if(k==='KeyV'){this.ride.view=(this.ride.view+1)%3;return}
  if(k==='KeyH'){this.hidden=!this.hidden;return}
  this.shortcuts(k)
 }
 drag(x:number,y:number){if(this.lobby==='play')this.lens.drag(x,y)}
 protected action(op:string){
  if(op==='lift-view')this.press('KeyV')
  if(op==='lift-end')this.press('KeyE')
  if(op==='lift-shutter')this.press('KeyP')
  if(op==='lift-pause')this.press('Escape')
 }
 protected teardown(){
  this.a.r.v.landmarks.lift=undefined
  this.stage.dispose()
  visible('lift-ui',false);fill('lift-ui','')
 }
}

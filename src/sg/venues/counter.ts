import {type Input} from '../../motion'
import {Inlay,murals} from '../../inlay'
import {inlayKeys,inlayPrint} from '../../inlayPrint'
import {meal,rush,fairMenu,heatMeters} from '../../mealPrint'
import {onShift} from '../../nightOut'
import {Service} from '../../hawker'
import {plates} from '../../nightMenu'
import {point} from '../../apartment'
import {atCounter,findStall,hallStalls} from './stalls'
import {el,fill,toast,visible} from '../client/dom'
import {resource} from '../media'
import {byId} from '../places'
import type {Interior} from './stage'
import type {Session} from '../client/main'
import type {StudioVisit} from './studio'

abstract class Counter implements Interior{
 abstract id:string
 constructor(readonly a:Session){}
 get yaw(){return this.a.point.yaw}
 get profile(){return this.a.db}
 get p(){return this.a.point}
 get hour(){return this.a.i.sky.hour}
 get hasStreetExit(){return true}
 draw(dt:number){this.a.r.render(dt,{steady:true})}
 abstract render():string
 abstract submit(op:string):void
 abstract key(k:string):void
 command(cmd:string){
  if(!cmd.startsWith('ee-'))return
  const op=cmd.slice(3)
  if(op==='guide'||op==='back'&&this.id==='peony'){
   this.a.rooms.exit()
   if(op==='guide'&&this.id==='peony')this.a.show('rooms')
   return
  }
  this.submit(op)
  if(this.a.rooms.active===this&&!this.a.busy)this.paint()
 }
 protected paint(){
  const panel=el('counter'),y=panel.firstElementChild?.scrollTop??0
  fill('counter','<div class="dialog eeDialog">'+this.render()+'</div>')
  visible('counter',true)
  if(panel.firstElementChild)panel.firstElementChild.scrollTop=y
 }
 tick(_k:Input,_dt:number){}
 close(){visible('counter',false);fill('counter','');this.a.save()}
}
export class PeonyVisit extends Counter{
 readonly id='peony'
 inlay?:Inlay
 get east(){return this}
 constructor(a:Session){super(a);this.paint()}
 render(){return inlayPrint(this)}
 key(k:string){
  if(k==='KeyF'){this.a.rooms.exit();return}
  if(this.inlay){
   const act=inlayKeys(this.inlay,k)
   if(act)this.command('ee-'+act)
  }else if(k==='Escape')this.a.rooms.exit()
  else if(k==='Enter'||k==='Space')this.command('ee-art0')
  else if(/^Digit[123]$/.test(k))this.command('ee-art'+(+k.slice(-1)-1))
 }
 private async viewWall(){
  const a=this.a
  await a.go(byId('home'))
  if(a.rooms.active?.id!=='home')return
  const u=a.rooms.active as StudioVisit,h=u.home
  h.skip();h.close();h.view=1
  const yaw=-Math.PI/2
  u.p.move(point(1.873,-2.542,yaw))
  h.roomYaw=yaw;h.pitch=-.164
  h.say('加东手艺 · 餐区和卧室的花砖已经上墙。',4)
 }
 submit(s:string){
  const i=Number(s.replace(/^\D+/,''))
  if(s.startsWith('art')&&murals[i]){
   this.inlay=new Inlay(this.profile.ceramics,i)
   return
  }
  const a=this.inlay
  if(!a)return
  if(s==='wall'&&a.done){void this.viewWall();return}
  if(s==='exit'){
   if(a.confirm)a.confirm=false
   else if(a.peek)a.peek=false
   else if(a.chosen>=0)a.chosen=-1
   else this.inlay=undefined
   return
  }
  if(s==='browse'){this.inlay=undefined;return}
  if(s==='restart'){
   if(!a.confirm){a.confirm=true;return}
   a.reset();this.a.save();return
  }
  if(a.done||a.confirm)return
  if(s==='look'){a.peek=!a.peek;return}
  if(s==='help'){a.mark();this.a.save();return}
  if(s==='undo'){if(a.undo())this.a.save();return}
  if(s.startsWith('pos')||s==='right'||s==='left'){
   const changed=s.startsWith('pos')?a.pick(i):a.rotate(s==='left'?-1:1)
   if(changed){
    if(a.done)this.profile.money+=a.payout
    this.a.save()
   }
  }
 }
}
export class MarketVisit extends Counter{
 readonly id='hawker'
 row:typeof hallStalls[number]
 page:'menu'|'meal'|'kitchen'
 receipt=''
 service?:Service
 get east(){return {id:this.row.i,row:this.row,receipt:this.receipt}}
 constructor(a:Session){
  super(a)
  const at=atCounter(this.p)
  this.row=at||hallStalls[0]
  this.page=at?'meal':'menu'
  el('counter').style.setProperty('--malam','url("'+resource('pasarmalam.webp')+'")')
  this.paint()
 }
 render(){
  return this.page==='menu'?fairMenu(this,findStall,true):this.page==='meal'?meal(this):rush(this,this.service!)
 }
 private order(){
  const {i,dish}=this.row
  if(this.page!=='meal'||this.receipt||!onShift(i,this.hour))return
  const [cn,,price,,detail]=plates[dish],b=this.profile
  if(b.money<price){toast('余额不足，可以先帮厨。');return}
  const first=!(b.night.tastes&(1<<dish))
  b.money-=price;b.night.tastes|=1<<dish
  const bonus=first&&b.night.tastes===63?860:0
  b.money+=bonus;this.a.rooms.nourished=248
  this.receipt=detail+(bonus?'　六味集齐，奖励 S$ 860。':'　已付 S$ '+price+'。')
  this.a.save()
  toast(cn+' · 氮气回充加快'+(bonus?' · S$ 860':''),3170)
 }
 private stop(){
  this.service=undefined
  this.page='meal'
 }
 tick(_k:Input,dt:number){
  const s=this.service
  if(!s?.running)return
  if(s.tick(dt)==='finish'){
   this.profile.money+=s.settle(this.profile.night)
   this.a.save()
   this.paint()
  }
 }
 draw(dt:number){
  super.draw(dt)
  if(this.service&&!this.service.finished)heatMeters(this.service)
 }
 submit(op:string){
  const s=this.service
  if(op.startsWith('find')){
   const dish=+op.slice(4)
   if(!plates[dish])return
   const b=findStall(this.p,this.hour,dish)
   void this.a.go({...byId('hawker')!,...b.receipt,y:.194,yaw:b.yaw,tilt:0,title:plates[dish][0]})
   return
  }
  if(op==='eat')this.order()
  else if(op==='begin'&&(!s||s.finished)&&onShift(this.row.i,this.hour)){
   this.service=new Service(this.row.dish)
   this.service.toggle();this.page='kitchen'
  }else if(op.startsWith('hit')&&s){
   s.hit(+op.slice(3))
  }else if(op==='pause')s?.toggle()
  else if(op==='leave')this.stop()
  else if(op==='menu'){this.stop();this.page='menu'}
  else if(op==='back'){
   if(this.page==='kitchen')this.stop()
   else this.a.rooms.exit()
  }
 }
 key(k:string){
  const s=this.service
  if(k==='KeyF'){this.a.rooms.exit();return}
  if(s&&!s.finished){
   if(k==='Escape'&&!s.running)this.command('ee-leave')
   else if(k==='Escape'||k==='Space'||k==='Enter')this.command('ee-pause')
   else if(/^Digit[1-3]$/.test(k))s.hit(+k.slice(-1)-1)
   return
  }
  if(k==='Escape'||k==='Backspace'){this.command('ee-back');return}
  if(this.page==='menu'){
   if(/^Digit[1-6]$/.test(k))this.command('ee-find'+(+k.slice(-1)-1))
   else if(k==='Enter')this.command('ee-find0')
  }else if(k==='Enter')this.command('ee-begin')
  else if(k==='Space'||k==='KeyE')this.command('ee-eat')
  else if(k==='KeyM')this.command('ee-menu')
 }
 command(cmd:string){
  if(cmd.startsWith('ee-hit')){this.service?.hit(+cmd.slice(6));return}
  super.command(cmd)
 }
}

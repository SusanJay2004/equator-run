import {dist,wrap} from '../../math'
import {landing,shipTransfer,roomName} from '../../liner'
import {sleeveNear,sleeves,destinations} from '../../vinyl'
import {Purser} from '../../purser'
import {onFloor,rhythms} from '../../reception'
import {finale,summary} from '../../undertow'
import {TideRaid} from '../../tide'
import {el,ink,toast} from '../client/dom'
import {cruiseAngle,jetty,launch,pad} from '../port'
import {Manifest,escapeBy,gangOrigin} from '../crossing'
import type {Session} from '../client/main'
import type {Input} from '../../motion'
import type {Interior} from './stage'
import {ShipLens} from './shipLens'

const tap=(c:string,label:string)=>'<button data-key="'+c+'">'+label+'</button>'
const acts=new Set(['Enter','Space','KeyE'])
export class Sailing implements Interior{
 readonly trip
 readonly tide?:TideRaid
 readonly guide?:Purser
 readonly lens
 private restore
 private transfer?:'boat'|'heli'
 private ending=false
 private bar=el('liner-bar')
 private panel=el('wake-pause')
 private action=''
 private mobile?:boolean
 dance=0
 deckPin=-1
 sleeve=-1
 playAt=-30
 paused=false
 get t(){return this.a.i.clock}
 get p(){return this.trip.p}
 get profile(){return this.a.db}
 get touring(){return !this.tide}
 get yaw(){return wrap(this.a.i.follow.yaw-(this.trip.offshore?0:cruiseAngle))}
 get prefs(){return {shake:this.a.g.screen.shake&&!this.a.g.reduced}}
 constructor(readonly a:Session,readonly id:'liner'|'tide',private from:'walk'|'boat'|'heli'='walk'){
  const {i}=a
  this.restore=i.borrow()
  if(id==='tide'){
   this.tide=new TideRaid(true,escapeBy)
   i.sky.setTime('hold',this.tide.hour);i.sky.weather='after'
  }else this.guide=new Purser()
  this.trip=new Manifest(i,this.tide,gangOrigin(from))
  i.follow.set(a.point.yaw,0)
  i.parked.push({...a.point.car(),...pad,id:-72,mode:'heli',yaw:cruiseAngle-Math.PI*.5,power:0,durability:100,boost:100},
   {...a.point.car(),...launch,id:-73,mode:'boat',power:0,durability:100,boost:100})
  this.lens=new ShipLens(this)
  const raid=this.tide
  a.r.v.landmarks.gala=raid
  if(raid)a.controls.atSea=()=>raid.phase
  document.exitPointerLock?.()
  if(this.touring)this.hud()
 }
 close(){
  this.a.r.v.landmarks.gala=undefined
  this.a.controls.atSea=undefined
  this.lens.dispose()
  for(const e of [this.bar,this.panel]){e.hidden=true;e.replaceChildren()}
  const {i,r}=this.a
  this.restore()
  if(this.transfer||this.from!=='walk'){
   const p=i.p,k=this.transfer
   if(k!==this.from)i.applyCar()
   p.mode=k||'foot';p.place(k==='heli'?{...pad,y:pad.y+.432,yaw:cruiseAngle-Math.PI*.5}:k==='boat'?launch:jetty)
   i.sync();i.follow.set(p.yaw,0)
  }
  if(this.tide)r.apply(false,true)
 }
 lead(){
  const v=this.guide
  if(!v||this.p.air)return
  if(v.active){v.cancel();return}
  const n=v.toggle(this.p,this.deckPin,this.profile.sleeves)
  if(n<0){toast('走到平整的甲板上，再请船员领航。');return}
  this.deckPin=n;this.dance=0
 }
 deckSelect(n:number){
  if(!this.guide||!destinations[n])return
  this.guide.cancel();this.deckPin=n===this.deckPin?-1:n
 }
 private collect(n:number){
  this.guide!.cancel()
  this.playAt=this.t;this.sleeve=n
  if(this.deckPin===n)this.deckPin=-1
  const p=this.profile
  if(!p.sleeves.includes(n)){
   p.sleeves.push(n)
   const all=p.sleeves.length===6,pay=all?880:160
   p.money+=pay
   toast((all?'收齐六张黑胶唱片':sleeves[n].name+'　'+p.sleeves.length+' / 6')+'　 +S$ '+pay,2950)
   this.a.save()
  }
 }
 private use(mount:boolean){
  const k=shipTransfer(this.p)
  if(k==='lift'||k==='launch'){
   this.transfer=k==='lift'?'heli':'boat'
   this.a.rooms.exit();return
  }
  if(mount)return
  const slot=sleeveNear(this.p)
  if(slot>=0)this.collect(slot)
  else if(!this.p.air&&onFloor(this.p)){
   this.guide!.cancel()
   this.dance=(this.dance+1)%4
  }else if(dist(this.p,landing)<4.64&&!this.guide?.active)this.a.rooms.exit()
  else this.lens.key('KeyT')
 }
 private stop(){
  this.paused=!this.paused
  this.panel.hidden=!this.paused
  if(this.paused){
   this.a.controls.clear()
   this.panel.innerHTML='<article><small>MARINA SOUTH　/　00</small><h2>潮汐行动</h2><p>离开后将返回邮轮中心，当前行动进度不会保存。</p>'+
   '<nav>'+tap('Escape','继续　Esc')+tap('Tab','离开　Tab')+'</nav></article>'
  }
 }
 private receipt(){
  if(this.ending)return
  this.ending=true
  const r=this.tide!,book=this.profile,k=r.slot
  const q=r.receipt(!book.tideBest[k])
  book.tideBest[k]=Math.max(book.tideBest[k],q.value)
  book.money+=q.pay;this.a.save()
  const [name,story]=finale[k]
  this.panel.hidden=false
  this.panel.innerHTML='<article><small>ON AIR　　 /　　 0'+(1+k)+'　·　收录结局　'+book.tideBest.filter(Boolean).length+' / 4</small><h2>'+name+'</h2><p>'+story+'</p>'+
  '<p>'+summary(q)+'</p><strong>'+q.value+' PTS　　+S$ '+q.pay+'</strong><nav>'+tap('Enter','返回邮轮中心　↵')+'</nav></article>'
 }
 key(k:string){
  if(this.ending){if(acts.has(k)||k==='Escape')this.a.rooms.exit();return}
  if(this.paused){
   if(k==='Tab')this.a.rooms.exit()
   else if(k==='Escape'||acts.has(k))this.stop()
   return
  }
  if(this.lens.key(k))return
  if(k==='Escape'||k==='Tab'){
   if(this.tide&&k==='Escape')this.stop()
   else this.a.rooms.exit()
   return
  }
  if(this.tide){
   if(this.trip.key(k)){
    if(this.tide.gameOver)this.receipt()
    return
   }
  }else{
   if(k==='KeyU')this.lead()
   if(k==='KeyE'||k==='KeyF')this.use(k==='KeyF')
   if(k==='KeyR'){this.p.move(landing);this.guide!.cancel();this.a.i.follow.set(jetty.yaw)}
   if(k==='KeyX'&&!this.p.air)this.p.crouch=!this.p.crouch
  }
  if(k==='KeyV')this.a.i.follow.change()
 }
 command(id:string){this.key(id)}
 drag(x:number,y:number){
  if(this.tide?.locksCamera||this.paused||this.lens.open)return
  this.lens.cam.lookTime=2.15
  this.a.i.follow.look(x*.00412,y*.00368,!this.trip.offshore)
 }
 zoom(d:number){if(!this.tide?.locksCamera&&!this.paused&&!this.lens.open)this.a.i.follow.scroll(d)}
 tick(k:Input,dt:number){
  if(this.paused||this.ending||this.lens.open)return
  const {a,guide:v,tide:r}=this
  if(r){
   const shoot=r.phase==='fight'&&(!!a.controls.has('KeyJ')||a.controls.button(7)>.39)
   this.trip.advance({...k,fire:shoot},dt)
   a.i.sky.setTime('hold',r.hour%24)
   if(r.gameOver)this.receipt()
   return
  }
  if(v?.active){
   const input=v.input(this.p,k,dt)
   if(typeof input==='string'){
    if(input==='lost')toast('领航暂停 · 走出窄处再按 U')
    else if(destinations[this.deckPin]){
     const place=destinations[this.deckPin]
     this.p.yaw=place.p.yaw
     a.i.follow.set(this.p.yaw+cruiseAngle)
     this.deckPin=-1
     toast('已抵达 · '+place.name,2010)
    }
    v.cancel()
   }else k=input
  }
  this.trip.advance(k,dt)
  if(this.p.speed>.249||this.p.air||!onFloor(this.p))this.dance=0
  if(this.p.z<872.1)a.rooms.exit()
 }
 private hud(){
  const {bar:b,p}=this
  b.hidden=!!this.lens.deck?.open
  if(b.hidden)return
  if(this.mobile!==this.a.touch){
   this.mobile=this.a.touch
   this.action=''
   b.innerHTML='<header><span id="port-room"></span>'+tap('KeyV','视角 V')+tap('Escape','下船')+'</header>'+
   '<div class="jetty-keys">'+(this.mobile?'<div class="move" data-hold="move"><i id="stick"></i></div><aside>'+tap('ShiftLeft','跑')+tap('Space','跳')+tap('KeyX','蹲')+'</aside>':'')+
   '<nav><button data-key="KeyE" id="port-prompt"></button></nav></div>'
  }
  ink('port-room',roomName(p))
  const n=sleeveNear(p),m=shipTransfer(p)
  const text=m==='lift'?'F　驾驶直升机':m==='launch'?'F　驾驶快艇':
   n>=0?(this.profile.sleeves.includes(n)?'E　查看封套':'E　收藏黑胶')+' · '+sleeves[n].name:
   onFloor(p)?'E　'+(this.dance?'切换舞步 · '+rhythms[this.dance-1]:'加入舞池'):
   this.guide?.active?'U　停止领航　 /　 Shift　加快':dist(p,landing)<4.64?'W　登船　 /　 E　回到码头':'T　甲板图'
  if(text!==this.action){
   const node=el('port-prompt')
   this.action=text;node.dataset.key=m?'KeyF':text.startsWith('T')?'KeyT':this.guide?.active?'KeyU':'KeyE'
   node.textContent=this.mobile?(this.guide?.active?'暂停领航':text.replace(/^[TEF]　/,'').replace('W　登船　 /　 E　','')):text
  }
 }
 draw(dt:number){
  this.lens.draw(this.paused||this.lens.open?0:dt)
  if(this.touring)this.hud()
 }
}

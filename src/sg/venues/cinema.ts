import {FilmHUD,filmKey} from '../../filmHUD'
import {PictureView} from '../../pictureView'
import {canPrint,PrintRoom} from '../../printRoom'
import {completeTrilogy,credits,marquee} from '../../marquee'
import {Matinee,type Print} from '../../matinee'
import {roofPoint} from '../../studioRoad'
import {jadeLocation,redLocation} from './locations'
import {lithograph,odeonRoof} from './odeon'
import {seaLevel} from '../ground'
import {Touring} from '../touring'
import {Performer} from '../performer'
import {Stage} from './stage'
import {Programme} from './program'
import type {Session} from '../client/main'
import type {Input} from '../../motion'
import {entry,sub} from '../client/ui'
import {el,toast} from '../client/dom'
import {resource} from '../media'

const quiet={gas:0,steer:0,brake:false}
const locations=['东海岸外海 · 白浪号','如切 → 加东 · 星辰 68','丽华天台 · 三人现场']
type Cut='live'|'trail'|'film'
export class CinemaVisit extends Programme{
 stage!:Stage
 play!:Matinee
 private view!:PictureView
 private car?:Touring
 private driver?:Performer
 private printer=new PrintRoom()
 private version:Cut='live'
 private print=false
 private busy=false
 draw(dt:number){
  if(this.built){super.draw(dt);return}
  const a=this.a
  a.r.render(dt,{steady:true,pose:{x:5583.08,y:4.276,z:-2009.44,yaw:-.735,pitch:.203,roll:0,fov:52}})
 }
 constructor(a:Session,private ui:FilmHUD,private reels:Map<number,Print>){
  super(a,'rivoli')
  this.setup(marquee.map((f,j)=>({
   name:f.name+'  /  '+f.title,sign:'camera',tag:a.db.marquee.best[j]?a.db.marquee.best[j]+' 分':String(j+1),detail:locations[j]
  })))
 }
 protected actions(){
  const {lobby:m,reels,a}=this
  const gallery=Array.from(reels.values()).filter(r=>m==='list'||m==='result'&&r.id===this.selection)
  let body=m==='list'?'<small class="rvFoot">以加东旧戏院为灵感的虚构影院和影片。每部达到 43 分，解锁星辰 68。</small>':''
  if(completeTrilogy(a.db.marquee))body+=entry('rv-car','car','驾驶星辰 68','东海岸路 · 露天敞篷')
  for(const r of gallery){
   const k=r.id
   body+=sub('《'+marquee[k].name+'》  ·  本次拍摄',r.grade+' 分')
   body+=entry('rv-view|'+k+'|trail','play','精彩剪辑','七个镜头 · 慢放')+
    entry('rv-view|'+k+'|film','play','放映全片','V 切镜 · 方向键前后跳转')
   if(canPrint())body+=entry('rv-save|'+k+'|trail','camera','导出短片','无声画面 · 仅存到本机')+
    entry('rv-save|'+k+'|film','camera','导出全片','无声画面 · 仅存到本机')
  }
  return body
 }
 protected display(){
  super.display()
  this.ui.active(false)
  if(this.lobby!=='list')return
  const best=this.a.db.marquee.best
  const desk=el('lobby')
  for(let i=0;i<3;i++){
   const item=desk.querySelector<HTMLButtonElement>('[data-cmd="desk-go|'+i+'"]')!
   item.classList.add('rvDoor')
   const cover=document.createElement('i')
   cover.style.backgroundImage='url("'+resource('rivoli.webp')+'")'
   cover.style.backgroundPosition=i*50+'% 50%'
   item.firstElementChild?.replaceWith(cover)
   item.querySelector('kbd')!.textContent=best[i]?best[i]+' 分':String(i+1)
  }
 }
 command(cmd:string,e?:Event){
  const [op,arg,kind]=cmd.split('|')
  if(this.lobby!=='play'&&op==='rv-car'&&completeTrilogy(this.a.db.marquee)){
   void this.a.go({...this.entrance,x:5596,z:-2012,yaw:-123*Math.PI/180,mode:'car',onLane:true,tilt:0,model:12,title:'星辰 68'})
   return
  }
  if(this.lobby!=='play'&&(op==='rv-view'||op==='rv-save')&&this.reels.has(+arg)){
   this.version=kind==='trail'?'trail':'film'
   this.print=op==='rv-save'
   this.start(+arg)
   this.version='live';this.print=false
   return
  }
  super.command(cmd,e)
 }
 protected begin(i:number){
  const {a}=this
  const c=a.r.v.cast
  const f=this.play=new Matinee(i,a.g.screen.assist,this.version,this.version==='live'?undefined:this.reels.get(i),
   i===0?jadeLocation():i===1?redLocation(a.i):undefined)
  const t=odeonRoof
  this.stage=i===2?new Stage(a,t.x,t.y,t.z,roofPoint):new Stage(a,0,i?0:seaLevel+1.636,0)
  this.view=new PictureView(this.stage,i===1?lithograph(a.r.d):undefined)
  if(i===1){
   this.car=new Touring(a.r.d,c.words,12,0xc4240d)
   this.driver=new Performer(1,c.f,c.words,c.data,true)
   this.stage.scene.add(this.car.group)
  }
  if(this.print){
   this.busy=true
   if(!this.printer.begin(f,undefined,s=>{
    if(this.play!==f||!this.busy)return
    this.busy=false
    toast(s,5400)
    this.list()
   })){
    this.busy=false
    toast('浏览器无法导出，已切换到放映。')
   }
  }
 }
 protected action(){}
 protected press(k:string){
  const f=this.play
  if(this.busy){
   if(k==='KeyF'||k==='Escape')this.printer.finish(false)
   return
  }
  if(f.replay&&(k==='KeyF'||k==='Escape')){this.list();return}
  if(!this.shortcuts(k))filmKey(f,k)
 }
 protected advance(k:Input,dt:number){
  const f=this.play
  if(this.busy)return
  f.tick(k,dt)
  f.signals.length=0
  if(!f.end)return
  if(f.replay){this.list();return}
  const r=f.develop(this.a.db.marquee)
  if(!r)return
  this.reels.set(r.id,r)
  this.a.db.money+=r.award
  this.finish({title:f.film.name+(r.finale?' · 三部曲达成':''),score:r.grade+' 分 · '+r.stars+' 星',reward:r.award,
   detail:credits[f.id][r.stars?0:1]+'\n精彩镜头 '+r.perfect+' / '+r.events.length})
 }
 protected paint(dt:number){
  const {a,play:f,stage:s,printer,car,driver}=this
  const step=this.busy?printer.step(f):0
  if(this.busy&&step!==0){
   const stride=step??dt,n=step?3:Math.max(1,Math.ceil(dt*90))
   for(let i=0;i<n;i++)f.tick(quiet,stride/n)
   f.signals.length=0
  }
  s.reflow()
  const p=f.pose()
  if(f.strip){
   s.focus.set(p.x,p.y+s.offset.y,p.z)
   s.moving={yaw:p.yaw,mirror:f.id===1?f.strip.at(f.elapsed).y:seaLevel,drive:f.id===1}
  }
  this.view.show(f,p,false,a.g.screen.shake)
  if(car&&driver){
   car.group.position.set(p.x,p.y,p.z)
   car.group.rotation.y=-p.yaw
   car.pose({...p,lights:1,brake:f.press})
   car.seat(driver,f.elapsed,p.steering,false)
  }
  s.draw(dt,()=>{car?.floor(a.r.v.spots,a.r.v.lights)})
  if(this.lobby==='play')this.ui.show(f,a.touch)
  if(this.busy&&step!==0){
   if(f.end)printer.finish(true)
   else printer.frame(f)
  }
 }
 protected teardown(){
  this.busy=false;this.printer.finish(false)
  this.ui.active(false)
  if(this.car&&this.driver){
   this.car.leave(this.driver)
   this.driver.dispose();this.car.dispose()
   this.driver=this.car=undefined
  }
  this.stage.dispose()
 }
}

import {Fieldwork,apertures,exposureTitles,tips,counts} from '../../src/fieldwork'
import {refuges} from '../../src/sg/refuges'
import {byId,type Waypoint} from '../../src/sg/places'
import {Excursion,type Ticket} from './excursion'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import type {Frame} from './desk'
import type {Input} from '../../src/motion'

export function fieldTickets(g:Driver,d:Waypoint):Ticket|undefined{
 if(d.group!=='动物')return
 const n=Number(d.id.slice(-1))-1,h=refuges[n],book=g.save.profile.fieldbook
 if(!h)return
 return {title:h.name+' · '+h.place,latin:h.en+' / '+counts(book)+' OF 12',
  detail:'鼠标或 WASD 取景，滚轮或 Q、E 变焦，X 调光圈，空格或左键拍照　Shift 慢放，F 定格，J 等一会儿',
  rows:h.call.map((head,j)=>{
   const entry=book[n*2+j]
   return {head,tag:entry?entry.score+' 分':'未收录',note:h.tasks[j]+'　'+tips[n][j],go:()=>new WildLens(g,n,j)}
  })}
}
export class WildLens extends Excursion{
 readonly retry=true
 readonly work:Fieldwork
 private click=false
 private priorSky?:()=>void
 constructor(g:Driver,n:number,private task=0){
  super(g)
  this.work=new Fieldwork(n,g.save.profile.fieldbook,refuges)
  this.work.choose(n,task)
 }
 get quietRadar(){return true}
 get wildlife(){return this.work}
 get optics(){return {focusM:this.work.lens().focal,fStop:apertures[this.work.aperture]}}
 start(){
  const {g,work}=this,{i}=g,{sky}=i
  const {mode,hour,weather}=sky
  this.restore=i.borrow()
  this.priorSky=()=>{sky.setTime(mode,hour);sky.weather=weather;sky.step(i.p,0,Date.now(),true)}
  i.p.mode='foot';i.p.place(work.site.visitor);i.follow.set(i.p.yaw,0)
  sky.weather='after';sky.setTime('hold',work.site.hour);sky.step(i.p,0,Date.now(),true)
  this.cut()
 }
 leave(){super.leave();this.priorSky?.()}
 exit(){return byId('wild='+(this.work.site.id+1))}
 private photograph(){
  const {g,work:w}=this
  if(w.cooldown>0)return
  const shot=w.expose(g.expose())
  if(!shot)return
  g.sound.effect('latch0',.268,1.429)
  const {verdict:v}=shot
  if(v.improved){
   g.save.profile.money+=v.pay;g.changes++
   g.sound.effect('unlock',.22,1.497,0,.202)
  }
 }
 look(f:ControlFrame){
  if(f.dx||f.dy)this.work.move(f.dx*.613,f.dy*.584)
  if(f.scroll)this.work.zoomBy(-Math.sign(f.scroll)*.117)
 }
 key(k:string){
  const w=this.work
  if(k==='Space'||k==='Enter')this.photograph()
  if(k==='J'){w.skip();this.task=w.expected();this.g.warp++}
  if(k==='F')w.frozen=!w.frozen
  if(k==='C')w.toggleLock()
  if(k==='V'){w.view=1-w.view;this.g.warp++}
  if(k==='X')w.aperture=(w.aperture+1)%4
  if(k==='Q'||k==='E')w.zoomBy(k==='E'?.127:-.127)
  if(k==='R'){w.reframe();this.g.warp++}
  if(k==='1'||k==='2'){this.task=+k-1;w.choose(w.site.id,this.task);this.g.warp++}
 }
 step(k:Input,dt:number){
  const shot=!!(this.buttons&2048)
  if(shot&&!this.click)this.photograph()
  this.click=shot
  this.work.update(dt,k.steer,k.gas,0,k.boost)
 }
 props(s:SceneProps){
  const t=this.work.group.focus,e=this.work.lens().eye
  const side=Math.atan2(e.x-t.x,e.z-t.z)
  const point=(turn:number,d:number)=>({x:t.x+d*Math.sin(side+turn),z:t.z+d*Math.cos(side+turn)})
  s.lamp(33258,point(-.72,1.067),t.y+.573,0xffebcf,25,2.8,.414)
  s.lamp(33259,point(2.342,.855),t.y+.741,0xc5e6ff,44,2.53,.369)
 }
 compose(a:Frame){
  const w=this.work,l=w.lens(),e=l.eye,t=l.target
  this.aim(a,e,e.y,t,t.y,Math.atan(Math.tan(l.angle*.5)*Math.max(1,1.5/this.g.camera.aspect))*360/Math.PI)
  a.hide=true
 }
 status(){
  const w=this.work,h=w.site,k=w.action<0?this.task:w.action,shot=w.last,v=shot?.verdict
  const head={header:'自然观察  /  '+h.name,label:h.call[k],prompt:'Space  快门'}
  if(w.reveal>0&&v)return {...head,detail:v.reason.replace('按 T','按 R').replace('绿色取景框亮起时','动作开始时'),
   body:v.index<0?'R 重新取景   ·   J 快进   ·   Shift 慢放':v.score+' 分  ·  '+'★'.repeat(v.stars)+'  ·  已收录 '+counts(w.book)+' / 12',
   award:v.pay?'+S$ '+v.pay:''}
  const stats=w.lens().mm+' mm   '+exposureTitles[w.aperture]+'  ·  '+(w.lock?'追焦':'锁焦')
  return {...head,detail:stats+(w.frozen?'  ·  定格':''),
   body:w.action>=0?h.tasks[k]:'V 机位  ·  C 对焦  ·  R 复位  ·  J 等待  ·  1 / 2 选题',
   prompt:w.action>=0?'Space  抓拍':'Space  快门',meter:w.action>=0?1:w.beat/17}
 }
}

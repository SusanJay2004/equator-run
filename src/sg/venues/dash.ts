import {clamp,dist,heading,sin} from '../../math'
import {cars,modelsForSale,type Input} from '../../motion'
import {line,Quarter,readDash,strips,type Timing,type VehicleOrder} from '../../quarter'
import {el,fill,ink,visible,toast,saveFile} from '../client/dom'
import {baseURL} from '../life/echo'
import type {Session} from '../client/main'
import type {Interior} from './stage'
import {Speedway,quarters} from '../speedway'
import {StartLine} from './startLine'
const seconds=(x:number)=>x.toFixed(3)
const signed=(x:number)=>(x>0?'+':'')+x.toFixed(1)
const hot=(k:string,l:string,m='')=>'<button data-cmd="dash|'+k+'" class="'+m+'">'+l+'</button>'
const stat=(k:string,v:string)=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>'

export class DashVisit implements Interior{
 id='dash'
 get yaw(){return this.a.point.yaw}
 private restore
 private tape
 private order:VehicleOrder
 race!:Quarter
 private scene!:StartLine
 private photo=false
 private finish=false
 private root=el('dash-ui')
 constructor(private a:Session,order?:VehicleOrder){
  const {i,db}=a
  this.restore=i.borrow()
  this.tape=order?undefined:readDash(location.hash)
  const model=modelsForSale.includes(db.model)?db.model:0
  const t=this.tape?.order
  this.order=t?{...t,color:t.color===3?4:3}:order??{model,color:db.colors[model]??cars[model].color,power:db.tune[model]||0,finish:db.finishes[model]||0}
  this.reset(this.tape?.track??0)
  if(!this.tape&&!order&&location.hash.startsWith('#dash='))toast('这封战书无法读取，已切换到本地对手。')
 }
 private reset(n:number){
  const a=this.a,{i}=a,p=i.p,v=a.r.v
  this.photo=this.finish=false
  const q=this.race=new Quarter(this.order,n,()=>{},this.tape?.track===n?this.tape:undefined)
  q.best=a.db.stripTimes[q.key]
  const h=new Speedway(i.r,n),at=h.sample(0,-h.pitch)
  this.scene?.dispose()
  i.stage?.(at);i.applyCar(this.order.model);i.parked.length=0
  p.mode='car';p.place(at)
  i.traffic.clear();i.crowd.clear()
  i.traffic.closure=(x,y,z,r)=>h.blocks(x,y,z,r)
  i.crowd.closure=p=>h.blocks(p.x,p.y,p.z,.284)
  i.sky.setTime('hold',strips[n].hour)
  i.sky.weather=(['after','rain','mist'] as const)[n]
  i.sync();i.follow.set(p.yaw,0)
  v.props=this.scene=new StartLine(v,h,q)
  this.scene.move(0)
  a.r.d.invalidate()
  if(document.pointerLockElement)document.exitPointerLock()
  visible(this.root.id,true)
  this.root.style.setProperty('--race','#'+h.spec.light.toString(16).padStart(6,'0'))
  this.root.innerHTML='<header><div class="qs-bib"><i>402<small> M</small></i><div><small>'+h.spec.en.toUpperCase()+'</small><b>'+cars[q.order.model].name+'　LV '+(q.order.power+1)+'</b></div></div>'+
   '<nav>'+hot('KeyV','镜头 V')+hot('KeyR','重来 R')+hot('Tab','暂停')+hot('Escape','退出')+'</nav></header>'+
   '<section id="qs-scene"><div id="qs-timing"><div><b id="qs-clock"></b><small id="qs-meta"></small></div><div id="qs-gap"></div></div>'+
    '<div id="qs-bulbs"><i></i><i></i><i></i></div>'+
    '<div id="qs-bottom"><div id="qs-head"></div><div id="qs-grid">'+this.tracks()+
    '<p id="qs-intro">'+h.spec.cn+'　 /　'+(q.tape?'同学的战书　'+seconds(q.tape.time)+' s':'对手　'+q.opponent+(q.best?'　·　最佳 '+seconds(q.best/1000)+' s':''))+'</p></div>'+
    '<div class="qs-clutch"><div id="qs-rpm"><div><b id="qs-n"></b><strong id="qs-v"></strong><small>KM/H</small></div>'+
    '<div class="qs-scale"><div><em></em><i id="qs-arm"></i></div><small id="qs-range"></small></div></div>'+
    '<button data-key="Space" id="qs-action"><strong id="qs-key"></strong><span>空格</span></button></div></div></section>'+
    '<article id="qs-finish" data-wheel hidden></article><div id="qs-pause" hidden>'+hot('Tab','继续试驾','qs-fast')+hot('Escape','退出')+'</div>'
  this.hud()
 }
 private tracks(){
  return '<nav class="qs-routes">'+quarters.map((h,j)=>hot('Digit'+(j+1),(this.tape?.track===j?'★ ':'' )+(j+1)+' '+h.cn,this.race.track===j?'qs-lit':'')).join('')+'</nav>'
 }
 close(){
  const {a}=this
  this.scene.dispose()
  a.i.traffic.closure=a.i.crowd.closure=undefined;a.r.v.props=undefined
  this.restore()
  a.r.apply(false,true)
  this.root.replaceChildren();this.root.hidden=true
 }
 tick(_:Input,dt:number){
  const q=this.race
  q.update(dt)
  if(q.completed&&!this.finish){
   if(q.settle(this.a.db))this.a.save()
   this.finish=true
   this.a.r.d.invalidate()
   this.summary()
  }
 }
 key(k:string){
  if(k==='KeyF'||k==='Escape'||k==='KeyG'){this.a.rooms.exit();return}
  const q=this.race,tap=['Space','Enter','KeyE','KeyW','KeyZ'].includes(k)
  if(k==='Tab'||q.paused&&tap){q.paused=!q.paused;this.hud();return}
  if(q.paused)return
  if(/^Digit[1-3]$/.test(k)){this.reset(Number(k[5])-1);return}
  if(k==='KeyR'||q.completed&&tap){this.reset(q.track);return}
  if(k==='KeyV'&&!q.completed){q.view=(q.view+1)%3;this.a.r.d.invalidate()}
  if(k==='KeyP')this.photo=true
  if(k==='KeyC'&&q.invite)void this.share()
  if(tap){q.click();this.hud()}
 }
 command(s:string){
  if(s.startsWith('dash|'))this.key(s.slice(5))
 }
 private shot(frame?:Timing){
  const {race:q,scene:{lane:h},photo}=this,p=q.a
  const portrait=innerHeight>innerWidth,stage=q.phase==='stage'||q.phase==='tree'&&q.tree===1
  const f=frame?.a??p.distance,centre=-h.pitch,small=p.bike
  const aim=(along:number,across:number,high:number,lead:number,shift:number,height:number,fov:number)=>{
   const b=h.sample(f+along,across),c=h.sample(f+lead,shift)
   return {x:b.x,z:b.z,y:b.y+high,yaw:heading(b,c),pitch:Math.atan2(c.y+height-b.y-high,dist(b,c)),roll:0,fov}
  }
  const sway=this.a.g.reduced?0:sin(q.clock*.58)
  if(frame){
   const back=clamp((f-line)*.073,-1.15,1.15)
   // Stay inside the barrier even on the narrow ECP section. Keep
   // the subject in the unoccupied part of the frame on either layout.
   const fov=portrait?73:45,side=-h.spec.width+.714
   const clip=aim((portrait?7.81:7.21)+(photo?0:back*.47),side,1.17+(photo?0:.18*sway),.22,centre,.722,fov)
   if(!photo){
    if(portrait)clip.pitch-=.289
    else clip.yaw+=Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.956,innerWidth/innerHeight)*.296)
   }
   return clip
  }
  if(q.view===2)return
  if(q.view===1)return aim(5.65+.68*sway,centre+2.92,1.104,0,centre,.823,portrait?75:44)
  if(stage){
   if(portrait){
    const ratio=innerWidth/innerHeight
    const fov=clamp(Math.atan((h.pitch+1.45)/(ratio*10.75))*360/Math.PI,68,103)
    return aim(13.694,.348*sway,1.79,0,0,.33,fov)
   }
   return aim(9.47+.39*sway,1.67+.82*sway,1.075,.476,.29,.712,small?43.8:48)
  }
  const v=clamp(p.speed/69),shift=centre*(portrait?.79:.399)
  return aim(-(small?6.76:8.46)-v*.928,shift,(small?1.876:2.36)+v*.381,7.355,shift,1.337,54+v*7+(portrait?21:0))
 }
 draw(dt:number){
  const q=this.race,a=this.a,step=q.paused?0:dt
  const frame=this.scene.move(step,this.photo)
  const cam=q.view===2&&!frame?2:0
  if(a.i.follow.mode!==cam)a.i.follow.set(a.point.yaw,cam)
  a.r.render(step,{steady:true,freeze:!step,pose:this.shot(frame)})
  if(this.photo){
   this.photo=false
   this.poster()
  }
  this.hud()
 }
 private hud(){
  const q=this.race,p=q.a,stage=q.phase==='stage',dark=q.phase==='tree'||q.phase==='launch'
  visible('qs-pause',q.paused)
  visible('qs-scene',!q.completed)
  visible('qs-finish',q.completed)
  this.root.classList.toggle('qs-end',q.completed)
  if(q.completed)return
  const braking=q.phase==='stop'||q.phase==='brake',lit=braking?q.inBox||Math.abs(p.error)<=10:p.optimum||q.phase==='launch'
  visible('qs-bulbs',dark)
  if(dark){
   el('qs-bulbs').dataset.count=String(q.tree)
   el('qs-bulbs').classList.toggle('jump',p.red)
  }
  visible('qs-grid',stage);visible('qs-timing',!stage);visible('qs-rpm',!stage)
  this.root.classList.toggle('qs-ready',lit)
  this.root.classList.toggle('qs-park',braking)
  ink('qs-key',stage?'准备发车':q.cue)
  const note=stage?'看绿灯起步　·　金色区升挡　·　过线后绿区刹停':
   q.clock<q.until?q.note:braking?'预估停车偏差　'+signed(p.error)+' m':dark?q.cue:''
  visible('qs-head',!!note)
  ink('qs-head',note)
  if(stage)return
  ink('qs-clock',seconds(p.time||Math.max(0,q.t))+' s')
  ink('qs-meta',p.time?'已冲线　'+Math.round(p.trap)+' KM/H':'终点　'+Math.max(0,Math.ceil(line-p.distance))+' m')
  ink('qs-gap',p.time&&q.b.time?q.win?'领先 '+seconds(q.b.score-p.score)+' s':'落后 '+seconds(p.score-q.b.score)+' s':
   q.opponent+'　'+signed(q.b.distance-p.distance)+' m')
  ink('qs-v',String(Math.round(p.speed*3.6)))
  ink('qs-n',String(p.gear))
  const dial=braking?clamp(.5+p.error/135):clamp(this.a.point.rpm)
  el('qs-arm').style.left=(dial*100)+'%'
  ink('qs-range',braking?'过早　 / 　定点停车　 / 　过晚':p.maxGear?'全速通过终点':'转速　 / 　金色区升挡')
 }
 private summary(){
  const q=this.race,p=q.a,b=q.b
  const note=q.gold?'同车胜出 · 定点刹停':p.red?'见绿灯后再起步。':!q.win?'转速指针进入金色区时按空格升挡。':'冲线后等指针进入绿色区，再按空格刹车。'
  fill('qs-finish','<small>PHOTO FINISH　/　'+this.scene.lane.spec.cn+'</small><h2>'+(q.gold?'金牌试驾':p.red?'抢跑罚时':q.win?'率先冲线':'再战一场')+'</h2>'+
   '<strong>'+seconds(p.score)+' <small>s</small></strong><p>'+(p.red?'抢跑加时 0.680 秒':(q.win?'领先 ':'落后 ')+seconds(Math.abs(b.score-p.score))+' 秒')+
   (q.prize?'　·　奖励 S$ '+q.prize:'')+(q.record?'　·　个人最佳':'')+'</p>'+
   '<div>'+stat('绿灯反应',p.red?'抢跑':seconds(p.reaction)+' s')+stat('破百',p.hundred.toFixed(2)+' s')+
   stat('冲线速度',Math.round(p.trap)+' km/h')+stat('完美升挡',p.perfect+' / '+(p.perfect+p.late+p.early))+
   stat(q.opponent,seconds(b.time)+' s')+stat(q.inBox?'停入框内':'停车偏差',signed(p.error)+' m')+'</div><p>'+note+'</p>'+
   this.tracks()+'<nav>'+hot('Space','再战','qs-fast')+hot('KeyP','海报 P')+(q.invite?hot('KeyC','战书 C'):'')+hot('Escape','退出')+'</nav>'+
   '<input readonly id="qs-url" aria-label="战书链接" hidden>')
 }
 private async share(){
  const field=el<HTMLInputElement>('qs-url')
  field.value=baseURL+this.race.invite
  try{await navigator.clipboard.writeText(field.value);toast('已复制战书，可以把链接发给同学了。')}catch{
   field.hidden=false;field.focus();field.select();toast('长按或按 Ctrl + C 复制链接')
  }
 }
 private poster(){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  if(!ctx)return
  const view=this.a.r.d.canvas,q=this.race,p=q.a,h=this.scene.lane.spec,car=cars[p.order.model]
  const w=c.width=Math.min(3072,Math.max(view.width,1440)),z=Math.round(w*view.height/view.width)
  c.height=z+Math.round(.173*w)
  ctx.drawImage(view,0,0,w,z)
  ctx.scale(w/1600,w/1600);ctx.translate(0,z*1600/w)
  ctx.fillStyle='#06151e';ctx.fillRect(0,0,1600,282)
  ctx.fillStyle=this.root.style.getPropertyValue('--race')
  ctx.fillRect(0,0,1600,6)
  ctx.font='bold 29px Space, sans-serif'
  ctx.fillText('EQUATOR  •  2070      /      '+h.en.toUpperCase(),57,65)
  ctx.font='104px Display, sans-serif'
  ctx.fillStyle='#f9f9ee'
  ctx.fillText(car.name.toUpperCase(),53,165,839)
  ctx.textAlign='right'
  ctx.fillText(seconds(p.score||Math.max(0,q.t))+'  S',1546,165)
  ctx.font='bold 29px Space, sans-serif';ctx.fillStyle='#bbd3e2'
  ctx.fillText(p.time?'0–100    '+p.hundred.toFixed(2)+'s       /       '+Math.round(p.trap)+' KM/H':'402.336 M',1546,226)
  ctx.textAlign='left'
  ctx.fillText(h.cn+'　 /　'+(q.gold?'金牌':p.red?'抢跑 +0.68s':q.completed?'终点定格':'试驾')+'　 /　LV '+(p.order.power+1),57,226)
  c.toBlob(blob=>{if(blob)saveFile(blob,'402m-'+h.id+'-'+Date.now()+'.png')})
 }
}

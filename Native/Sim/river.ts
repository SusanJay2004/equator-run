import {mod,offset,sin,cos,clamp} from '../../src/math'
import type {Input} from '../../src/motion'
import {byId,type Waypoint} from '../../src/sg/places'
import {angler,tripPlan,voyage} from '../../src/sg/venues/waterway'
import {fieldOfView,viewNames,reels,type RiverFilm} from '../../src/riverFilm'
import {voyageDuration} from '../../src/boatPath'
import {BayShow,scenes,invite,messageForSky,decodeBay,bayLength,skyShells} from '../../src/bay'
import {illuminate,type Rocket} from '../../src/pyro'
import {showTime} from '../../src/sg/marinaShow'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import type {Frame} from './desk'
import {Excursion,type Ticket,lens} from './excursion'
import {Motion} from './actor'

const numberOf=(name:string)=>/^EQR_[0-9]{13}\.png$/.test(name)?Number(name.slice(4,-4)):0
const filters=['原色','蜜糖','月光','银盐']
export function riverTickets(g:Driver,d:Waypoint):Ticket|undefined{
 const a=g.save.profile.river
 if(d.id==='letters')return {title:d.title,latin:'LIGHT LETTERS  /  MERLION PARK',
  detail:'1 – 4 选烟花，空格点燃，X 撤回。K 粘贴 8 个汉字以内的短句或节目码，C 复制节目码给同学。',
  rows:scenes.map((head,j)=>({head,tag:(16*j)+' 秒',note:'左右键跳到另一幕。V 机位，回车暂停，R 重播。',go:()=>new Marina(g,d,j)}))}
 if(d.id!=='boat'&&d.id!=='prints')return
 const prints=a.photos.flatMap((v,j)=>numberOf(v)?[{head:tripPlan[j].name,tag:a.best[j]+' 分',note:'V 换相纸，E 挂回公寓。',go:()=>new Prints(g,d,j)}]:[])
 const ride=[...reels.map((r,j)=>({head:r.name,tag:a.sheets[j]+' / 600',note:tripPlan.slice(j*6,j*6+6).map(v=>v.name).join(' · '),go:()=>new Cruise(g,d,j)})),
  {head:'随船自由摄影',tag:'当前天气',go:()=>new Cruise(g,d,2)}]
 return {title:d.title,latin:'SOUTH WIND  /  '+prints.length+' OF 12',detail:'E 或空格拍摄，C 慢放，V 换机位，U 自动或手动，滚轮变焦，R 重拍。整卷完成后到星海照相冲印。',
  rows:d.id==='prints'?[...prints,...ride]:[...ride,...prints]}
}
abstract class Waterfront extends Excursion{
 private prior?:()=>void
 constructor(g:Driver,readonly door:Waypoint){super(g)}
 get quietRadar(){return true}
 start(){
  const {i}=this.g,{sky}=i,{hour,weather,mode}=sky
  this.restore=i.borrow();i.p.mode='foot'
  i.p.place({x:this.door.x,z:this.door.z,y:this.door.y??.3,yaw:this.door.yaw??0})
  this.prior=()=>{sky.setTime(mode,hour);sky.weather=weather;sky.step(i.p,0,Date.now(),true)}
  this.place()
  this.cut()
 }
 abstract place():void
 leave(){super.leave();this.prior?.()}
 exit(){return this.door}
}

export class Marina extends Waterfront{
 show=new BayShow()
 private kind=0
 private clip?:{copy?:string;paste?:boolean}
 private requested=false
 constructor(g:Driver,d:Waypoint,from=0){super(g,d);this.show.seek(from*16)}
 place(){
  const {sky,p}=this.g.i
  sky.setTime('hold',21.33);sky.weather='after';sky.step(p,0,Date.now(),true)
 }
 showCard(){const t=this.clip;this.clip=undefined;return t}
 receive(raw:string){
  if(!this.requested)return
  this.requested=false
  if(raw.startsWith('#')){
   const card=decodeBay(raw)
   if(!card){this.show.say('没有识别出滨海节目码');return}
   this.show=new BayShow(card);this.show.say('正在放映 · '+card.message)
  }else{
   const message=raw==='!'?'':messageForSky(raw)
   if(!message){this.show.say('请先复制一行短句');return}
   this.show.compose();this.show.closeEditor(message)
  }
  this.g.warp++
 }
 key(k:string){
  const q=this.show
  if(k==='F'){this.g.endTour();return}
  if(k==='V'){q.view=mod(q.view+1,3);this.g.warp++}
  if(k==='C'){this.clip={copy:invite(q).slice(invite(q).indexOf('#'))};q.say('节目码已复制  ·  在灯光秀中按 K 粘贴')}
  if(k==='K'){this.clip={paste:true};this.requested=true}
  if(k==='R')q.seek(0)
  if(k==='Enter')q.toggle()
  if(k==='X'||k==='Backspace')q.undo()
  if(k==='Right'||k==='Left'){q.change(k==='Right'?1:-1);this.g.warp++}
  if(/^[1-4]$/.test(k)||k==='Space'||k==='E'){
   if(k.length===1&&k!=='E')this.kind=Number(k)-1
   if(q.fire(this.kind))this.g.sound.effect('swish',.187,.84)
  }
 }
 step(_k:Input,dt:number){
  const q=this.show,start=q.t
  q.update(dt)
  if(q.scene!==Math.floor(start/16))this.g.warp++
  for(const c of q.cues){
   const v=c.tick*.05+.81
   if(start<v&&q.t>=v)this.g.sound.effect('blow3',.27,.511)
  }
 }
 compose(a:Frame){
  lens(a,showTime(this.show,this.g.camera.aspect,this.g.motion<.1));a.hide=true
 }
 props(s:SceneProps){s.show.paint(this.g,this.show)}
 status(){
  const q=this.show
  return {header:'滨海来信  /  '+(q.scene+1)+' · 5',label:scenes[q.scene]+'  ·  '+q.message,
   detail:(q.done?'落幕':q.paused?'暂停':skyShells[this.kind])+'  /  '+q.cues.length+' 发',
   body:q.toast>0?q.notice:'1 – 4 烟花  ·  V 视角  ·  K 粘贴  ·  C 复制  ·  左右键换幕',
   prompt:q.done?'R  重播':q.paused?'Enter  继续':'Space  点燃',meter:q.t/bayLength}
 }
}

const last:Rocket[]=Array.from({length:16},(_,j)=>({
 start:67.61+j*.349,kind:[0,0,1,2,3,0][j%6],x:834+((j*67)%191),y:137+(j*83)%129,z:14+(j*107)%296,
 size:20+(j*17)%31,seed:7741+j*419
}))
export class Cruise extends Waterfront{
 readonly retry=true
 readonly f:RiverFilm
 private visitor:Motion
 private pressed=false
 private paid=false
 constructor(g:Driver,d:Waypoint,id:number){
  super(g,d)
  this.f=voyage(id===1?1:0,id===2)
  this.visitor=new Motion(g.i.active)
 }
 place(){
  const {i}=this.g,{sky,p}=i,{f}=this
  const h=f.passenger
  p.x=h.x;p.z=h.z;p.y=h.y;p.yaw=h.yaw;p.speed=0
  if(!f.free){
   sky.setTime('hold',f.hour);sky.weather=f.reel?'after':'clear'
   sky.step(f.boat,0,Date.now(),true)
  }
 }
 private click(){
  const f=this.f,g=this.g
  f.capture()
  if(!f.pending&&!f.click)return
  const name=g.expose()
  if(f.pending)f.proofs[f.pending.frame]=name
  f.pending=undefined;f.click=false
  g.sound.effect('latch0',.272,1.442)
 }
 key(k:string){
  const {f,g}=this
  if(k==='F'||f.over&&['E','Enter','Space'].includes(k)){g.endTour();return}
  if(k==='R'){
   f.reset();f.moveTo(f.clock,g.i.clock);this.place();g.i.sync();g.warp++
  }
  if(k==='C')f.slow=!f.slow
  if(k==='U')f.toggle()
  if(k==='V'){f.switchView();g.warp++}
  if(k==='Q')f.magnify(-4)
  if(k==='X')f.magnify(4)
  if(['E','Space','Enter'].includes(k))this.click()
 }
 look(k:ControlFrame){
  const {f}=this
  if(k.dx||k.dy)f.drag(k.dx*.672,k.dy*.693)
  if(k.scroll)f.magnify(Math.sign(k.scroll)*3.5)
 }
 step(k:Input,dt:number){
  const {g,f}=this
  const click=!!(this.buttons&2048)
  if(click&&!this.pressed)this.click()
  this.pressed=click
  if(this.paid)return
  if(k.steer||k.gas)f.drag(k.steer*dt*.391,k.gas*dt*.391)
  const prev=f.shot
  f.advance(dt,g.i.clock)
  if(f.shot!==prev)g.warp++
  this.place()
  if(!f.over)return
  this.paid=true
  if(f.free)return
  const db=g.save.profile,a=db.river
  a.voyages++
  a.sheets[f.reel]=Math.max(a.sheets[f.reel],f.score)
  for(const [i,v] of f.frames.entries()){
   if(!v||!f.proofs[i])continue
   if(v.points>=a.best[v.key]){a.best[v.key]=v.points;a.photos[v.key]=f.proofs[i]}
   if(a.pick<0)a.pick=v.key
  }
  db.money+=f.pay;g.changes++;g.sound.effect('unlock',.29)
 }
 compose(a:Frame){
  const {f,g}=this,{eye,angle,yaw,pitch}=f.lens
  lens(a,{...eye,yaw,pitch,roll:0,fov:fieldOfView(angle,g.camera.aspect)})
  a.hide=true
  this.players.length=0
  const p=f.passenger,v=this.visitor
  if(f.key==='cabin')return
  v.stand();v.reset();v.actor.group.position.set(p.x,p.y,p.z)
  v.actor.group.rotation.set(f.boat.pitch,-p.yaw,f.boat.roll,'YXZ')
  v.actor.pose({clock:g.i.clock,seated:1,street:true,speed:0,phase:0,look:.286*Math.sin(f.clock*.619)})
  this.players.push({model:v,kit:g.save.profile.kit})
 }


 props(s:SceneProps){
  const {f}=this
  for(const [j,b] of f.launches.entries()){
   s.put(44500+j,445+j,b,b.y,b.yaw,b.pitch,b.roll)
   if(b.pace>.01)s.put(44502+j,448,b,b.y+.018,b.yaw,0,0,1,1,.764+b.pace*.081,2)
   for(const k of [-1,1]){
    const p=offset(b,b.yaw,2.618*k)
    s.lamp(44506+j*4+k,p,b.y+2.428,0xffd6a1,f.reel?89:34,4.26,.44)
   }
   for(let n=0;n<8;n++){
    if(j===0&&(n>4||n===0&&f.key==='cabin'))continue
    const h=2.59-1.39*(n>>1),u=n%2?-.938:1.084
    const p=offset(b,b.yaw,h,u)
    s.actor(3891+n*73+j*57,p,b.y+1.006+b.pitch*h+b.roll*u,b.yaw+.181*(n%3-1),.485,.184*cos(f.clock+n))
   }
  }
  if(!f.reel&&f.clock>22&&f.clock<34)s.animals.unshift(...[0,1,2].map(j=>angler(f.clock,j)))
  if(f.reel&&f.clock>67)illuminate(f.clock,last,(x,y,z,c,v,size)=>s.lights.push(x,y,z,c,v*2.71,size*1.672),this.g.i.quality>0)
 }
 status(){
  const {f}=this,header='南风号  /  '+(f.free?'随船摄影':f.plan.name)
  if(f.over)return {header,label:f.free?'已靠岸':f.score+' / 600  ·  S$ '+f.pay,detail:'本次航程结束',
    body:f.free?'照片存入本机截图文件夹':'整卷已冲印  ·  收录 '+f.count+' 张  ·  去星海照相挑选一张挂回家里',prompt:'E  离船'}
  return {header,label:f.view||f.free?viewNames[f.view]+'  ·  '+Math.floor(f.left)+' 秒':(f.shot+1)+' / 6  ·  '+f.scene.name,
   detail:f.hint||(f.view||f.free?'自由摄影':f.close?'取景窗口  ·  '+f.estimate+' 分':f.eta>0?'还有 '+f.eta.toFixed(1)+' 秒':'已过拍摄点'),
   body:f.free||f.view?'V 机位  ·  C 慢放  ·  U 回到导览  ·  Q X 变焦':f.scene.line,
   prompt:f.eta<0&&!f.close&&!f.free&&!f.view?'R  重拍':f.ready?'E  现在拍摄':'E  快门',meter:f.clock/voyageDuration}
 }
}
const wall={x:-703.79,z:-414.08,y:1153}
export class Prints extends Waterfront{
 private keys:number[]
 private index:number
 private filter:number
 private applied=false
 private get id(){return this.keys[this.index]}
 private get album(){return this.g.save.profile.river}
 get paper(){return numberOf(this.album.photos[this.id])}
 get shelter(){return true}
 constructor(g:Driver,d:Waypoint,key:number){
  super(g,d)
  this.keys=this.album.photos.flatMap((s,i)=>numberOf(s)?[i]:[])
  this.index=Math.max(0,this.keys.indexOf(key));this.filter=this.album.tint
 }
 place(){Object.assign(this.g.i.p,wall)}
 step(_k:Input,_dt:number){}
 key(k:string){
  const a=this.album
  if(k==='F'){this.g.endTour();return}
  if(k==='Left'||k==='Right'||k==='A'||k==='D'){
   this.index=mod(this.index+(['Left','A'].includes(k)?-1:1),this.keys.length)
   this.applied=false
  }
  if(k==='V'||k==='Up'||k==='Down'){this.filter=mod(this.filter+(k==='Down'?-1:1),4);this.applied=false}
  if(k==='E'||k==='Enter'){
   a.pick=this.id;a.window=a.photos[this.id];a.tint=this.filter
   this.g.save.profile.flat.frame=-1;this.applied=true
   this.g.sound.effect('latch3',.19,1.16);this.g.changes++
  }
 }
 compose(a:Frame){
  a.hide=true
  this.aim(a,{x:wall.x,z:wall.z-3.147},wall.y+.065,wall,wall.y,Math.max(51.78,2*Math.atan(.726/this.g.camera.aspect)*57.29578))
 }
 props(s:SceneProps){
  s.put(44401,447,wall,wall.y)
  s.put(44402,437+this.filter,wall,wall.y)
  s.lamp(44403,{...wall,z:wall.z-.879},wall.y+1.52,0xffebc5,104,5.8,.478)
  s.lamp(44404,{...wall,z:wall.z-1.61},wall.y-.38,0xffe0b2,56,5.2,.996)
 }
 status(){return {header:'星海照相  /  '+(this.index+1)+' · '+this.keys.length,label:tripPlan[this.id].name,
  detail:filters[this.filter]+'  ·  '+this.album.best[this.id]+' 分',body:this.applied?'已挂到 105 层客厅':'左右换片  ·  V 换色调  ·  F 离开',prompt:'E  挂回家'}}
}

export function riverReel(g:Driver,j:number){
 if(j<16){
  const t=new Cruise(g,byId('boat')!,j<12?Math.floor(j/6):2)
  g.board(t)
  const f=t.f
  f.moveTo(j<12?tripPlan[j].at:[9.637,33.268,42.385,27.59][j-12],j+.416)
  if(j>=12)f.view=j-11
  t.place();g.i.sync();g.i.populate();g.warp++
 }else if(j<28){
  const t=new Marina(g,byId('letters')!)
  g.board(t)
  if(j===21)t.show.message='新加坡见'
  t.show.seek([4.486,10.211,24.138,40.427,55.672,56.319,72.346,75.744,5.334,28.738,69.23,56.841][j-16])
  if(j>=24)t.show.view=j%2+1
 }else{
  g.save.profile.river.photos[0]='EQR_1000000000001.png'
  g.save.profile.river.best[0]=100
  g.save.profile.river.tint=j-28
  g.board(new Prints(g,byId('prints')!,0))
 }
}

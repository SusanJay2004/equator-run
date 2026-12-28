import {Euler,Quaternion,Vector3} from 'three'
import {sin,cos,smooth,mod,clamp,TAU} from '../../src/math'
import {Concert,inputLane,showLength} from '../../src/concert'
import {crate,NightSet,parseGroove,energy,audible} from '../../src/nightSet'
import {stepInside} from '../../src/clubCrowd'
import {tavern} from '../../src/riverPlan'
import {acts,PearlShow,archField} from '../../src/pearlShow'
import {orchestra} from '../../src/pearlPlan'
import {joints,taper,SilkFlight} from '../../src/silkFlight'
import {byId,type Waypoint} from '../../src/sg/places'
import {grasp} from '../../src/sg/grasp'
import type {Input} from '../../src/motion'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import type {Frame} from './desk'
import type {Ticket} from './excursion'
import {Match,command} from './match'
import {prop3} from './windRig'

export function performanceTickets(g:Driver,d:Waypoint):Ticket|undefined{
 const a=g.save.profile
 if(d.id==='concert')return {title:d.title,latin:'JEWEL  /  RAIN VORTEX',
  detail:'D F J K 或数字 1 – 4 。光点落到白线时按键，同排一起按。准确度达到 72% 通过。',
  rows:[{head:'光落成雨',tag:'四轨  ·  32 秒',note:'最佳 '+pct(a.concertBest)+'   ·   '+a.encores+' 次返场',go:()=>new RainScore(g,d)}]}
 if(d.id==='mix'){
  const take=a.booth.take
  return {title:d.title,latin:'QUAY 96.2  /  CLARKE QUAY',detail:'1 – 9 选灯片，A D 推到指定一侧，后半段踩拍按空格。V 机位，K 粘贴节目码。',
   rows:[{head:'八轮接力',tag:'64 秒',note:'最高 '+a.booth.top+' 分  ·  交接 '+a.booth.nights+' 晚',go:()=>new NightHouse(g,d,0)},
    {head:'自由调光',tag:'双台',note:'Q W E R 切换四种灯光，左右键调混合，X 反转，C 光爆，F 收尾。',go:()=>new NightHouse(g,d,1)},
    ...(take?[{head:'收藏的演出',tag:'回放',note:'C 复制节目码。',go:()=>new NightHouse(g,d,2,take)}]:[])]}
 }
 if(d.id==='pearl')return {title:d.title,latin:'ANGSANA GREEN  /  EAST COAST PARK',
  detail:'用鼠标或方向键舞龙，等光圈收拢。单人可按空格，双人要分红珠 J 和青珠 K 。V 切换机位。',
  rows:[...Array.from({length:6},(_,j)=>({head:acts[j%3].name+(j<3?'':'  ·  双人'),tag:a.bill.best[j%3]+' %',note:acts[j%3].tip,go:()=>new Dragon(g,d,j)})),
   {head:'自由排练',tag:'无计分',note:'Q 自动巡演。',go:()=>new Dragon(g,d,6)}]}
}
const pct=(v:number)=>(v/100).toFixed(2)+'%'
const number=(hex:string)=>parseInt(hex.slice(1),16)
const rain=[0x38e8fe,0x81f3a0,0xffd36c,0xff6f9e]
const zero={x:0,z:0}
abstract class Production extends Match{
 start(){
  const i=this.g.i,d=this.door
  this.restore=i.borrow();i.p.mode='foot'
  i.p.place({x:d.x,z:d.z,y:d.y??.188,yaw:d.yaw??0})
  i.follow.set(d.yaw??0,0)
  this.cut()
 }
 get quietRadar(){return true}
 lamp(s:SceneProps,id:number,x:number,y:number,z:number,c:number,power:number,r:number,size=.214){
  const v=this.point({x,y,z})
  s.lamp(id,v,v.y,c,power,r,size)
 }
}
export class RainScore extends Production{
 q=new Concert()
 playing=false
 constructor(g:Driver,d:Waypoint){super(g,d,{x:15326,y:.189,z:-8196})}
 get shelter(){return true}
 get scorecard(){
  if(this.finished)return
  const c=this.q
  return {type:'rain',blips:c.pulses.map(t=>clamp(1-(c.elapsed-t)*4)),notes:c.notes.flatMap(n=>{
   const dt=n.time-c.elapsed
   return !n.judgement&&dt<=1.8&&dt>=-.181?[[n.lane,dt]]:[]
  }),score:c.combo,text:!this.playing?'D    F    J    K':c.clock<-.15?String(Math.ceil(-c.clock)):c.elapsed-c.last<.51?c.verdict:'',
  accuracy:c.verdict==='GOOD'||c.verdict==='PERFECT'?c.offset:undefined}
 }
 protected press(k:string){
  if(!this.playing){if(['Space','E','Enter'].includes(k))this.playing=true;return}
  const c=this.q,lane=inputLane(command(k))
  if(lane>=0&&c.tap(lane))this.g.sound.effect('splash',.135,1.14+.193*lane,(lane-1.5)*.395)
 }
 protected play(_:Input,dt:number){
  if(!this.playing)return
  const c=this.q,before=c.clock
  c.update(dt)
  if(Math.floor(before*2)<Math.floor(c.clock*2)&&c.clock<32)this.sound('latch2',c.clock<0?.081:.047,1.43)
  if(!c.done)return
  const a=this.g.save.profile,first=c.pass&&!a.encores,record=c.score>a.concertBest
  a.concertBest=Math.max(a.concertBest,c.score)
  if(c.pass)a.encores++
  this.finish(c.pass?'雨过天青':'谢幕',c.grade+'    '+pct(c.score)+(record?'  ·  个人最佳':''),
   '精准 '+c.perfect+'  ·  命中 '+c.good+'  ·  错过 '+c.misses+'  ·  最长连击 '+c.best,
   Math.round(c.score*.089)+(c.pass?720:0)+(first?860:0))
 }
 protected pose(a:Frame){
  const t=this.q.elapsed,r=20.676+1.527*sin(t*.329),h=7.18+2.53*cos(t*.29+.281)+smooth(21,33.21,t)*4.24
  const phase=-.051+.382*sin(t*.121-1.92)
  const c=this.cam
  c.position.set(-sin(phase)*r,h,cos(phase)*r)
  c.lookAt(-4.7*cos(phase),h+6.716,-4.7*sin(phase));c.fov=78
  a.hide=true
 }
 props(s:SceneProps){
  const q=this.q,t=q.elapsed,v=1-mod(q.clock*2,1)
  for(let k=0;k<4;k++){
   const power=clamp(1-(t-q.lights[k])*2)
   const light=rain[k]
   this.lamp(s,44880+k,6.1*sin(k*1.571+t),4+9*power,6.1*cos(k*1.571+t),light,589+1494*power,12,1.57)
   for(let j=0;j<186;j++){
    const a=k*1.571+1.39*j/186+t*(.214+.036*k),r=6.63+.332*sin(j*.043+2.8*t),h=1.72+2.27*sin(k*1.571+5.53*j/186+t*.848)+.097*j+1.982*power
    const x=15326+sin(a)*r,z=-8196+cos(a)*r
    s.lights.push(x,h,z,light,.723+4*power+.432*v,.123+.093*power)
    if(j%4===0)s.lights.push(x,35.82-h*.94,z,light,.714+1.514*power,.153)
   }
  }
 }
 protected info(){
  const c=this.q
  return {header:'JEWEL   /   光落成雨',label:this.playing?'准确度  '+pct(c.score):'雨幕合奏',detail:'精准 '+c.perfect+'   命中 '+c.good+'   断拍 '+c.misses,
   body:'D  F  J  K   ·   光点落到白线时按下，双点同时按',meter:c.elapsed/showLength,prompt:this.playing?'':'Space  开始'}
 }
}


const cuts=[0,1,2,3,4,1,5,0,2,1,3,0,4,1,5,3]
const palette=crate.map(q=>number(q.color))
export class NightHouse extends Production{
 q:NightSet
 override readonly retry=true
 private clip?:{copy?:string;paste?:boolean}
 private requested=false
 constructor(g:Driver,d:Waypoint,index:number,tape=''){
  super(g,d,{x:-725.00346,y:748,z:-540.29295},zero,2.02372)
  this.q=new NightSet(index===0?'requests':index===1?'studio':'replay',g.save.profile.booth.nights,tape)
 }
 get finished(){return !!this.q?.finished}
 get shelter(){return true}
 get roomTone(){return 'foyer' as const}
 get scorecard(){
  const q=this.q,v=q.control
  if(q.finished||q.mode==='replay')return
  return {type:'quay',colors:palette,a:v.a,b:v.b,slider:v.slider,active:v.stems,
   cue:q.mode==='studio'?-1:q.requested,phase:mod(q.beat,16),bonus:q.synched}
 }
 showCard(){const v=this.clip;this.clip=undefined;return v}
 receive(raw:string){
  if(!this.requested)return
  this.requested=false
  if(!raw.startsWith('#mix=')||!parseGroove(raw.slice(5))){this.g.notify('没有识别出灯光节目码');return}
  this.q=new NightSet('replay',0,raw.slice(5))
  this.g.warp++
 }
 key(k:string){
  const q=this.q
  if(k==='K'){this.requested=true;this.clip={paste:true};return}
  if(k==='V'){q.camera=mod(q.camera+1,7);this.g.warp++;return}
  if(q.finished){
   if(k==='E'||k==='Enter')this.g.endTour()
   if(k==='X'){
    this.g.save.profile.booth.take=q.cut
    this.g.changes++;this.g.notify('已收藏这场灯光秀')
   }
   if(k==='Space'){this.q=new NightSet('replay',0,q.cut);this.g.warp++}
  }
  if(k==='C'&&(q.finished||q.mode==='replay')){
   this.clip={copy:'#mix='+q.cut};this.g.notify('已复制节目码  ·  进场后按 K 放映')
   return
  }
  if(!q.finished&&q.mode!=='replay')this.press(k)
 }
 protected press(k:string){
  const q=this.q
  if(/^[1-9]$/.test(k))q.cue(+k-1)
  else if(k==='A'||k==='D')q.fade(k==='D')
  else if(k==='Left'||k==='Right')q.move(q.control.slider+(k==='Left'?-1:1))
  else if(['Q','W','E','R'].includes(k))q.toggle('QWER'.indexOf(k))
  else if(k==='F')q.endBar()
  else if(['Space','X','C'].includes(k))q.accent(['','Space','X','C'].indexOf(k))
  else return
  this.sound('latch3',.079,1.562)
 }
 step(k:Input,dt:number){if(!this.q.finished)this.play(k,dt)}
 protected play(_:Input,dt:number){
  const q=this.q,b=this.g.save.profile.booth
  q.advance(dt)
  if(!q.finished)return
  if(q.mode==='requests'){
   this.g.save.profile.money+=60*q.hits+(q.score>b.top?200:0)+(q.hits===8?360:0)
   b.nights++;b.top=Math.max(b.top,q.score)
  }
  if(!b.take&&q.mode!=='replay')b.take=q.cut
  this.g.changes++
 }
 protected pose(a:Frame){
  const q=this.q,n=q.beat,j=q.camera?q.camera-1:cuts[Math.floor(n/8)%cuts.length]
  const x=sin(n*Math.PI/16),y=cos(n*Math.PI/16),c=this.cam
  const eye=(x:number,h:number,z:number,u:number,v:number,w:number,fov:number)=>{
   c.position.set(x,h,z);c.lookAt(u,v,w);c.fov=fov
  }
  if(j===0)eye(-.941+1.571*x,3.243+.247*y,11.424+.35*y,0,1.53,5,68)
  if(j===1)eye(.711+2.01*x,2.581+.422*y,-9.39+.68*y,.312,2.158,5.921,68)
  if(j===2)eye(1.264+.176*x,2.937+.163*y,9.572+.227*y,.042,2.17,8.079,59)
  if(j===3)eye(-.337+.836*x,2.581+.151*y,5.531+.327*y,0,2.47,8.4,53)
  if(j===4)eye(-4.858+.36*x,2.48+.32*y,-6.64+.241*y,.277,2.426,6.53,68)
  if(j===5)eye(1.75*x,4.55+.08*y,-4.671+.92*y,.088,1.981,5.73,78)
  const b=this.frame(),accent=(1-n%1)**3,shift=.097*sin(n*.791)
  b.group.position.set(shift,1.063,8.624)
  b.group.rotation.set(0,0,0)
  b.pose({clock:q.seconds,phase:q.seconds,speed:0,crouch:.028+.116*accent,pitch:.191+.117*accent,look:.14*cos(n*.398)})
  for(const k of [-1,1]){
   const jog=clamp((q.onAir.slider/16-.5)*k*3)
   grasp(b,k,k*(.116+.298*jog+.082*sin(n*.76+k))-shift,1.092+.023*cos(n*1.526)+.067*accent,-.305-.173*jog,1,.612*k,-.88,.42)
  }
  a.hide=false
 }
 props(s:SceneProps){
  const q=this.q,t=q.beat,v=q.onAir,h=v.slider/16
  const p=this.focus.position
  s.put(45200,449,p,p.y,this.heading)
  stepInside(tavern,t,21,v=>{
   if(v.x>tavern.x+12.09)return
   const loc=this.point({x:v.z-tavern.z,y:v.y,z:tavern.x-v.x})
   const a=s.actor(v.seed,loc,v.y+this.focus.position.y,this.heading-Math.PI*.5+v.yaw+sin(v.seed)*.25,v.sit||undefined)
   a.phase=v.step;a.routine=v.dance||undefined;a.clockBias=.63*sin(v.seed*.783)
  },true)
  const ca=palette[v.a],cb=palette[v.b],primary=palette[audible(v)],pulse=(1-mod(t,1))**3
  const power=.35+1.173*energy(v)+.49*pulse
  this.lamp(s,45310,-1.46,3.695,6.842,0xffccae,316,5,.384)
  this.lamp(s,45311,1.318,2.675,10.92,cb,261,6.31)
  this.lamp(s,45312,-2.38,3.492,9.14,ca,210,6.79)
  for(let j=0;j<6;j++){
   const x=(j%3-1)*4.318,z=j<3?3.069:-3.191
   this.lamp(s,45320+j,x,3.49,z,j%2?ca:cb,(166+336*(j%2?1-h:h))*power,8.663,.44)
  }
  const draw=(x:number,y:number,z:number,r:number,c:number,v:number)=>{
   const a=this.focus.position
   s.lights.push(a.x+x*cos(this.heading)-z*sin(this.heading),a.y+y,a.z+x*sin(this.heading)+z*cos(this.heading),c,v,r)
  }
  // The wall runs on the captured deck clock. A shared cut reconstructs
  // individual lights and layer changes, including the slider in mid-fade.
  for(let j=0;j<2;j++){
   const weight=j?h:1-h,id=j?v.b:v.a,c=palette[id]
   if(!weight)continue
   const tempo=t*(v.fill===2?-.65:.65),n=3+id%4
   for(let l=0;l<4;l++)if(v.stems&(1<<l))for(let k=0;k<212;k++){
    const u=k/212,a=u*TAU,spin=a+tempo*.639*(l%2?1:-1)
    const radius=.986+.156*l+.29*cos(n*a+tempo*1.417)+.283*pulse
    const x=l===0?(u-.5)*11.973:l===1?2.777*radius*cos(spin):l===2?4.44*sin(spin+sin(spin*n)*.365):5.391*sin(a)
    const y=l===0?1.526*sin(a*n+tempo)*sin(a+tempo*.387):l===1?radius*sin(spin):l===2?1.829*sin(n*a+tempo):1.276*cos(spin*2)+.427*sin(n*a+tempo)
    draw(x,3.623+y,11.818,.127+v.fill*.018,c,weight*power*(v.fill?3.6:2.217))
    if(!(k%4))draw(x,.254,y*3.033-.227,.11,c,power*weight*.586)
   }
  }
  for(let j=0;j<14;j++){
   const col=j%7,side=j<7?1:-1,x=(col-3)*2.077,z=side*4.918,a=t*.408+.163*col+side*1.52
   const dx=(col-3)*1.365+3.52*sin(a)-x,dz=-side*2.31+3.19*cos(a+col*.597)-z
   for(let k=0;k<72;k++){
    const u=k/72
    draw(x+u*dx,5.463-u*5.173,z+u*dz,.095+.394*u,j%3?primary:side>0?ca:cb,power*(k===0?2.53:k===71?.931:.097)*(1-.43*u))
   }
  }
 }
 protected info(){
  const q=this.q,demo=q.mode!=='requests',open=q.seconds<q.until
  const label=q.finished?q.mode==='requests'?q.score+' 分  ·  '+q.hits+' / 8':'演出结束':demo?crate[q.control.a].name+'  ×  '+crate[q.control.b].name:(q.requested+1)+'    '+crate[q.requested].name+'     →  '+(q.quiet?'D':'A')
  const desc=q.mode==='replay'?'节目回放':q.mode==='studio'?'自由调光':'第 '+(q.round+1)+' 轮   /   8      '+q.score+' 分'
  return {header:'QUAY   /   96.2',label,detail:desc+'     '+q.seconds.toFixed(1)+' s',meter:q.seconds/q.end,
   body:q.finished?'X 收藏  ·  C 复制节目码  ·  空格 回放':q.mode==='replay'?'V 切换机位   ·   C 复制节目码':!demo?(q.synched?'加花成功':q.loaded?q.cross?'后半段踩拍按空格加花':'推向 '+(q.quiet?'D 右台':'A 左台'):'按 '+(q.requested+1)+' 装入灯片')+'   ·   V 机位':open?q.message.replace('声部','图层').replace('收音','结束'):'左右混合   ·   空格 加花   ·   V 机位   ·   F 收尾',
   prompt:q.finished?'E  返回街面':''}
 }
}


const east={x:9478.7,y:.097+orchestra.y,z:-2429.1-orchestra.z}
const quat=(x:number,y:number,z:number)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YZX'))
const up=new Vector3(0,1,0)
export class Dragon extends Production{
 readonly q:PearlShow
 readonly flight=new SilkFlight()
 constructor(g:Driver,d:Waypoint,j:number){
  super(g,d,east)
  this.q=new PearlShow(j)
  this.flight.reset(0,0)
 }
 protected press(k:string){
  const q=this.q
  if(k==='V'){q.camera=(q.camera+1)%(q.free?3:2);this.g.warp++}
  if(k==='J')q.hit('drum')
  if(k==='K')q.hit('metal')
  if(['Space','Enter','E'].includes(k))q.hit('any')
  if(k==='Q'&&q.free){q.guide=!q.guide;q.pointer=false}
 }
 look(f:ControlFrame){
  const q=this.q
  if(this.g.lock||q.guide||Math.abs(f.dx)+Math.abs(f.dy)<.0001)return
  q.gesture(q.aim.x+f.dx*9.12,q.aim.y+f.dy*9.12)
 }
 protected play(k:Input,dt:number){
  const q=this.q,a=this.flight
  q.tick(dt,k.steer,k.gas)
  for(const hit of q.signal){
   if(hit==='drum')this.sound('blow0',.217,.72)
   if(hit==='metal')this.sound('latch0',.221,1.16)
   if(hit==='blaze')this.sound('swish',.122,1.32)
  }
  q.signal.length=0
  a.call=clamp(1-(q.poseTime-q.call)*2.46)
  a.advance(dt,q.poseTime,q.head)
  const r=q.review(this.g.save.profile.bill)
  if(r)this.finish(q.act.name+'  ·  谢幕',r.points+' / '+r.max+'     '+r.stars+' 星',
   '正中 '+r.perfect+' 颗   ·   最长连击 '+r.chain+'   ·   最佳 '+r.best+' %',r.reward)
 }
 protected pose(a:Frame){
  const q=this.q,c=this.cam,t=q.poseTime,sweep=q.camera===2,d=sweep?10.183+1.15*cos(t*.753):q.camera===1?11.84:10.372
  c.position.set(sweep?3.386*cos(t*.424):0,sweep?1.057*sin(t*.37):0,d)
  c.lookAt(0,0,0);c.fov=2*Math.atan(archField(c.aspect,q.camera)/d)*180/Math.PI
  a.hide=true
 }
 props(s:SceneProps){
  const q=this.q,a=this.flight,t=q.poseTime,p=a.points[0]
  const r=quat(.133*sin(t*3.51),a.face,a.tilt)
  this.shape(s,45500,450,p,r)
  const skull=this.point(p)
  const piece=(key:number,id:number,x:number,y:number,z:number,turn:Quaternion,height=1)=>{
   prop3(s,key,id,new Vector3(x,y,z).applyQuaternion(r).add(skull),r.clone().multiply(turn),1,height,1)
  }
  piece(45501,451,0,.246,0,quat(0,0,0),Math.max(.047,a.blink))
  const lift=.68+.223*sin(t*5.625)+.105*cos(t*6.97)
  piece(45502,452,.048,-.268,0,quat(0,0,-.179-.157*lift-.434*a.call))
  for(let j=0;j<2;j++)piece(45503+j,453+j,.659,.076,(2*j-1)*.351,quat(0,.104*cos(t*5.137+j*3.14),.282*sin(t*8.816-j*.716)+.223*a.call))
  a.points.forEach((u,i)=>{
   const v=a.points[i-1]
   if(v){
    const n=new Vector3(v.x-u.x,v.y-u.y,v.z-u.z).normalize()
    const e=quat(.173*sin(t*3.372-i*.529),Math.atan2(-n.z,n.x),Math.asin(clamp(n.y,-1,1)))
    this.shape(s,45510+i,455,u,e,taper(i))
    if(i===joints)this.shape(s,45535,456,u,e.multiply(quat(0,0,.18*cos(t*5.219))),.701)
   }
   if([0,6,11,16,21].includes(i)){
    const source=new Vector3(u.x+sin(t*2.457-i)*.212,orchestra.low-orchestra.y+.061,u.z-.485)
    const tip=new Vector3(u.x,u.y,u.z).sub(source),height=tip.length()
    prop3(s,45540+i,457,this.point(source.addScaledVector(tip,.5)),new Quaternion().setFromUnitVectors(up,tip.normalize()),1,height,1)
   }
  })
  this.lamp(s,45570,0,2.091,4.795,0xffebbe,860,11.159,1.16)
  this.lamp(s,45571,-4.742,1.385,-1.359,0xff3d16,416,8.35)
  this.lamp(s,45572,4.742,1.385,-1.359,0xffba47,416,8.35)
  const glow=(x:number,y:number,z:number,c:number,v:number,size:number)=>s.lights.push(east.x+x,east.y+y,east.z+z,c,v,size)
  for(let j=-12;j<=12;j++)glow(j*.731,2.136-orchestra.y,10.891+orchestra.z,j%2?0xff4726:0xffc355,1.136+2*a.call,.147+.077*sin(j*.571-q.pulse*1.57)+a.call*.146)
  for(const f of q.history){
   const since=t-f.hit
   if(since>1.14)continue
   const n=f.great?51:23
   for(let j=0;j<n;j++){
    const angle=TAU*j/n+1.183,travel=(1-Math.exp(-since*2.84))*(1.18+sin(j*13.571)*.596)
    glow(f.x+cos(angle)*travel,f.y+sin(angle)*travel-.818*since**2,1.621+since*cos(j*8.971),f.kind==='drum'?0xff9934:0x63f5ff,3.09*clamp(1-since),.082)
   }
  }
  for(const n of q.pearls.slice(q.index,q.index+2)){
   const ahead=n.t-q.clock
   if(ahead>q.lead)continue
   const v=n.i===q.index?1:.345,colour=n.voice==='drum'?0xff3d26:0x33fbff
   // Keep the ring on the same projected ray as the moving head.
   const z=1.236,scale=1-z/(q.camera===1?11.84:10.372)
   const x=n.x*scale,y=n.y*scale
   glow(x,y,z,colour,v*2.623,.42)
   for(let j=0;j<86;j++){
    const ang=j/86*TAU,radius=scale*(q.radius*.53+1.134*clamp(ahead/q.lead))
    glow(x+radius*cos(ang),y+radius*sin(ang),z,colour,v*1.93,.087)
    if(j%3===0)glow(x+q.radius*.53*scale*cos(ang),y+q.radius*.53*scale*sin(ang),z,0xffe895,v,.052)
   }
  }
 }
 protected info(){
  const q=this.q,v=q.pending,ready=q.mode==='ready'
  return {header:'珍珠戏台  /  '+(q.free?'自由排练':q.act.name),label:q.free?'月下巡游':q.points+'   /   '+q.peak,
   detail:ready?'鼠标或方向键移动  ·  V 机位':q.free?'Q 自动巡演   ·   V 机位':q.flash>0?q.message:q.intro?'准备  '+Math.ceil(-q.pulse):'连击 '+q.run+'   正中 '+q.perfect,
   body:q.free?'J 敲鼓  ·  K 击钹':'移动龙首，等外圈碰到金圈  ·  红珠 J  青珠 K'+(q.duet?'':'  ·  空格通用'),
   meter:q.free?undefined:clamp(q.clock/q.duration),prompt:ready?'Space  开始':!v?'':v.voice==='drum'?'J  敲鼓':'K  击钹'}
 }
}
export function stageReel(g:Driver,j:number){
 if(j<4){
  const m=new RainScore(g,byId('concert')!)
  g.board(m);m.key('Space')
  const n=[2.128,13.857,20.047,29.289][j]
  for(const v of m.q.notes)if(v.time<n){m.q.elapsed=v.time;m.q.tap(v.lane)}
  m.q.update(n-m.q.elapsed)
 }else if(j<10){
  const t=new NightHouse(g,byId('mix')!,0);g.board(t)
  t.q.camera=j-3;t.q.cue(t.q.requested);t.q.move(8);t.q.advance(4.032+(j-4)*2.159)
 }else{
  const v=new Dragon(g,byId('pearl')!,j<13?j-10:6)
  g.board(v);v.key('Space')
  if(v.q.free)v.key('Q')
  for(let k=0;k<434+(j-10)*112;k++){
   const n=v.q.pending
   if(n){v.q.gesture(n.x,n.y);if(v.q.clock>=n.t)v.key('Space')}
   v.step({steer:0,gas:0} as Input,1/60)
  }
  v.q.camera=j<13?0:j-13
 }
}

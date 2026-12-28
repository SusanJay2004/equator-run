import {Euler,Quaternion,Vector3} from 'three'
import {abs,clamp,cos,floor,lerp,max,min,offset,sin,smooth,wrap,TAU,type P} from '../../src/math'
import {Matinee,type Print,type Chassis} from '../../src/matinee'
import {marquee,credits,completeTrilogy,call,castLine,moonBar,flick} from '../../src/marquee'
import {byId,type Waypoint} from '../../src/sg/places'
import {redLocation,jadeLocation} from '../../src/sg/venues/locations'
import {seaSurface} from '../../src/sg/coastline'
import {grasp} from '../../src/sg/grasp'
import {placeHands,ribcage} from '../../src/sg/grip'
import type {Performer} from '../../src/sg/performer'
import {B} from '../../src/sg/cut'
import type {Input} from '../../src/motion'
import type {Driver,ControlFrame} from './driver'
import type {Frame} from './desk'
import type {Ticket} from './excursion'
import type {SceneProps} from './sceneProps'
import {Motion} from './actor'
import {Match} from './match'
import {prop3} from './windRig'

// The key bed is at 0.821 m above the stage. Pronation occurs in
// the avatar frame, before the palm and the last two finger links curl.
export function keyboardHands(a:Performer,u:number,raised:number){
 const b=a.flex
 b[B.waist].rotation.x-=.184+.029*cos(u*.353)
 b[B.chest].rotation.x-=.093+.023*sin(u*.521)
 b[B.neck].rotation.x+=.101
 for(const j of [B.tailL,B.tailR])b[j].rotation.x=-.642
 b[B.crown].rotation.x+=.156
 ribcage(a)
 for(let j=0;j<2;j++){
  const s=j?1:-1
  const strike=.5+.5*sin((j?2.316:1.433)*u+s*.976)
  const x=s*.194+.068*sin(.471*u)+s*.028*cos(.919*u)
  const y=.877+.015*strike
  const hand=new Vector3(x,y-raised,-.502-.012*cos(u*1.073+s)).divideScalar(a.scale)
  const roll=new Quaternion().setFromEuler(new Euler(-.113+.062*strike,.033*s,s*Math.PI*.5,'YXZ'))
     .multiply(new Quaternion().setFromEuler(new Euler(Math.PI*.5,0,0)))
  placeHands(a,j,hand,roll,1,.282+.084*(1.-strike),.391,.131)
  b[B.fingerL+4*j].rotation.x=.017
 }
}

const reels=new WeakMap<Driver,Map<number,Print>>()
const archive=(g:Driver)=>{
 let a=reels.get(g)
 if(!a){a=new Map();reels.set(g,a)}
 return a
}
const roof={x:5555,z:-2067,y:30.3},zero={x:0,z:0},level=seaSurface+1.636
const spot=(who:number,t:number)=>({x:-castLine(who,t)*4,z:who===1?-.916+.141*sin(t*1.013):who===0?.127:1.079})
const rotation=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
export function cinemaTickets(g:Driver,d:Waypoint):Ticket|undefined{
 if(d.id!=='rivoli')return
 const a=g.save.profile.marquee
 const rows:Ticket['rows']=marquee.map((f,j)=>({head:f.name+'  /  '+f.title,tag:a.best[j]+' 分',note:f.tip,go:()=>new Rivoli(g,d,j)}))
 if(completeTrilogy(a))rows.push({head:'驾驶星辰 68',tag:'东海岸路',go:()=>({...d,x:5596,z:-2012,yaw:-123*Math.PI/180,mode:'car' as const,onLane:true,tilt:0,model:12,title:'星辰 68'})})
 for(let i=0;i<3;i++){
  const src=archive(g).get(i)
  if(!src)continue
  for(const k of ['trail','film'] as const)rows.push({head:marquee[i].name+'  ·  '+(k==='trail'?'七镜剪辑':'放映全片'),tag:src.grade+' 分',
   note:'V 换机位，左右跳转，空格暂停。',go:()=>new Rivoli(g,d,i,k,src)})
 }
 return {title:d.title,latin:'RIVOLI  /  EAST COAST ROAD',detail:'完成拍摄后回到这里放映。本次打开游戏期间，每部片保留最后一次拍摄。三部都达 43 分，解锁星辰 68。',rows}
}

export class Rivoli extends Match{
 readonly f:Matinee
 private cast=[new Motion(1),new Motion(2),new Motion(3)]
 private old?:()=>void
 private instruments=new Map<number,{at:Vector3;turn:Quaternion}>()
 private lastScene=-1
 constructor(g:Driver,d:Waypoint,id:number,mode:'live'|'trail'|'film'='live',take?:Print){
  super(g,d,id===2?roof:{...zero,y:id===0?level:0},zero,id===2?2.618:0)
  this.f=new Matinee(id,take?.assisted??true,mode,take,id===0?jadeLocation():id===1?redLocation(g.i):undefined)
 }
 get quietRadar(){return true}
 start(){
  const {i}=this.g,{sky,p,trafficScale,population}=i,{hour,mode,weather}=sky,f=this.f
  this.restore=i.borrow()
  this.old=()=>{
   i.trafficScale=trafficScale;i.population=population
   sky.setTime(mode,hour);sky.weather=weather;sky.step(p,0,Date.now(),true)
  }
  sky.setTime('hold',f.film.hour)
  sky.weather=f.id===1?'after':'clear'
  i.trafficScale=0
  if(f.id===1){
   i.applyCar(12);i.parked.length=0;p.mode='car';p.color=0xc4240d
  }else p.mode='foot'
  const v=f.onStage?{...roof,yaw:2.618}:f.pose()
  p.place(v)
  i.follow.set(v.yaw,0)
  this.move()
  this.cut()
 }
 leave(){super.leave();this.old?.()}
 private move(){
  const f=this.f,p=this.g.i.p
  if(f.id===0){
   const v=f.pose()
   p.x=v.x;p.z=v.z;p.y=v.y+level;p.yaw=v.yaw
  }else if(f.id===1){
   Object.assign(p,f.pose())
   p.rpm=p.speed?clamp(.275+p.speed/54):.15
   p.gear=1+floor(p.rpm*4.21)
  }
 }
 look(v:ControlFrame){
  const f=this.f
  if(!this.g.lock&&!f.replay&&abs(v.dx)>.0001)f.aim=clamp((f.aim??f.bias)+v.dx*1.4,-1,1)
 }
 protected press(k:string){
  const f=this.f
  if(k==='V'){f.view();this.g.warp++}
  if(['Space','Enter','E'].includes(k))f.tap()
  if(f.replay){
   if(['A','Left','D','Right'].includes(k)){
    f.stepClip(k==='A'||k==='Left'?-1:1)
    this.move();this.g.warp++
   }
   if(k==='F')this.g.endTour()
  }else if(f.onStage&&['J','K','L'].includes(k))f.tap('JKL'.indexOf(k))
 }
 protected play(k:Input,dt:number){
  const f=this.f,old=f.elapsed
  f.tick(k,dt)
  this.move()
  if(abs(f.elapsed-old)>.214)this.g.warp++
  for(const cue of f.signals){
   if(cue==='splash')this.sound('splash',.381,.82)
   if(cue==='slide')this.sound('peel',.312,.924)
   if(cue==='catch'||cue==='lights'||cue==='snap')this.sound('latch1',.124,1.19)
   if(cue==='fold'||cue==='shred')this.sound('swish',.189,.919)
  }
  f.signals.length=0
  if(!f.end)return
  if(f.replay){this.finish(f.film.name+'   /   片尾','放映结束','回到戏院切换片目',0);return}
  const card=f.develop(this.g.save.profile.marquee)
  if(!card)return
  archive(this.g).set(f.id,card)
  this.finish(f.film.name+(card.finale?'  ·  三部曲达成':''),card.grade+' 分    '+card.stars+' 星    精彩镜头 '+card.perfect+' / '+card.events.length,credits[f.id][card.stars?0:1],card.award)
 }
 get scorecard(){
  const f=this.f,q=f.current
  if(this.finished||f.replay||!q)return
  return {type:'picture',aim:f.bias,goal:q.lane,slack:f.margin,seconds:f.cueTime,wait:q.hold,held:f.readyHold,
   cue:call[q.cue],ready:f.ready,key:f.onStage?'JKL'[q.slot]:'SPACE',action:q.hold?'按住':'点按'}
 }
 protected info(){
  const f=this.f,q=f.current,r=f.replay
  const title=f.film.name+'  /  '+f.film.title
  return {header:'丽华戏院    0'+(f.id+1)+'   /   '+(r?f.version==='trail'?'七镜剪辑':'放映厅':'拍摄中'),
    label:title,detail:r?(f.paused?'已暂停':'放映中')+'    '+f.elapsed.toFixed(1)+' s':f.first?'开机  '+Math.ceil(-f.clock):q?'第 '+(f.cursor+1)+' 镜  ·  '+f.combo+' 连击  ·  '+call[q.cue]:'杀青',
    meter:f.progress,body:r?'← → 跳转    ·    空格 暂停    ·    V 换机位    ·    F 结束':f.onStage?'A D 移动追光    ·    J K L 指定机位    ·    V 切镜':'A D 左右移动    ·    W S 快慢    ·    空格 特技    ·    V 机位'}
 }
 compose(a:Frame,dt:number){
  if(this.f.id!==1){super.compose(a,dt);return}
  // Retain the production roadster and its normal seated driver.
  this.cam.aspect=this.g.camera.aspect
  this.pose(a,dt)
  const c=this.cam,p=c.position,e=new Euler().setFromQuaternion(c.quaternion,'YXZ')
  a.lens.set([-p.z*100,p.x*100,p.y*100,-e.y,e.x,e.z,c.fov])
 }
 protected pose(a:Frame,_dt:number){
  const f=this.f,p=f.pose()
  a.cockpit=false;a.hide=f.onStage
  if(f.onStage){this.terrace();return}
  if(!f.id){
   const b=this.frame(),v=f.span(),duck=v?.cue==='duck'?f.press*flick(f.elapsed,v.t-1.586,2.722):0
   const turn=rotation(p.pitch,-p.yaw,p.roll)
   b.group.position.set(.486,.859-.417*b.scale-duck*.172,.186-duck*.122).applyQuaternion(turn).add(new Vector3(p.x,p.y,p.z))
   b.group.rotation.set(p.pitch-.163*duck,-p.yaw,p.roll+.222*duck-.054*f.lean,'YXZ')
   b.pose({clock:f.elapsed,speed:0,phase:f.elapsed,seated:1,look:.417*f.lean,steer:p.steering,pitch:-.374*duck})
   for(const j of [-1,1]){
    const rim=new Vector3(.486+j*.148,1.156+p.steering*.108*j,-.242).applyQuaternion(turn).add(new Vector3(p.x,p.y,p.z))
    const reach=b.group.worldToLocal(rim).multiplyScalar(b.scale)
    grasp(b,j,reach.x,reach.y,reach.z,1,.41*j,-1,.432)
   }
  }
  this.vehicle(f,p,this.g.motion>.1)
 }
 private take(q:P,h:number,v:P,y:number,degree:number,roll=0){
  const cam=this.cam
  cam.position.set(q.x,h,q.z)
  cam.lookAt(v.x,y,v.z)
  if(roll)cam.rotateZ(roll)
  cam.fov=clamp(degree+max(0,1.35-cam.aspect)*26,26,90)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 private vehicle(f:Matinee,p:Chassis,shake:boolean){
  const t=f.elapsed,s=f.strip!,sea=f.id===0,q=s.at(t),cue=f.span(t),track=q.yaw
  const h=sea?1.171:1.012,v=s.at(t+.51),portrait=this.cam.aspect<1.112
  const tight=sea?1-smooth(5,32,min(abs(q.z-275),abs(q.z+110))):1-smooth(2,6.42,q.width)
  const narrow=sea?0:1
  const bank=shake?(sea?.121*p.roll:clamp(q.turn*.06,-.029,.029))+.004*sin(t*4.317):0
  const lead=clamp(wrap(v.yaw-track),-.82,.82)
  // Replay edits are defined on footage time. Pausing or seeking the print
  // therefore gives the very same frame from any of the four prime lenses.
  const cut=cue&&f.version==='trail'?cue.n:floor((t+.67)/4.727)
  const high=cue?.cue==='leap'||cue?.cue==='paper'
  let cam=f.replay?f.director||([2,1,3,4,1,3,2,4,1,2][cut%10]):1
  if(f.replay&&f.director===0&&high)cam=2
  const yaw=track+.145*lead
  // In narrow conservation streets keep tracking dollies on the
  // carriageway instead of taking the camera through a shop house.
  if(!sea&&f.location&&cam===3&&abs(q.turn)<.131)cam=2
  if(cam===1){
   const mode=f.replay?0:f.camera
   const side=mode===1
   const top=mode===2
   const dist=(sea?10.883:7.875)+(top?3.76:side?-1.167:0)+(portrait?2.131:0)
   const bias=(side?(sea?-3.751:-2.183):0)*(1-.61*narrow)
   const a=offset(p,yaw,-dist,bias)
   const y=top?lerp(sea?7.86:8.417,sea?4.103:6.461,tight):side?sea?1.413:1.057:sea?3.642:2.455
   const u=offset(p,yaw,top?3.741:side?1.427:2.119,lead*(side?.421:.971))
   this.take(a,lerp(q.y,p.y,.818)+y,u,lerp(q.y,p.y,.746)+h+(top?-.644:side?-.162:.111),
    (sea?57:56)+(side?-4:top?-3:0)+clamp((f.rate-.971)*12,-3,4),bank)
  }else if(cam===2){
   const sign=sea?cut%2===0?1:-1:(narrow>.06?.026:Math.sign(-f.bias)||1)
   const cross=sea?9.28:lerp(7.326,.561,narrow)
   const drift=sea?cos(t*.892)*5.441:lerp(-3.53+cos(t*.943)*3.617,-6.319,narrow)
   const u=offset(p,track,drift,cross*sign)
   const y=(sea?2.172:1.287)+.462*sin(t*1.851)
   this.take(u,lerp(q.y,p.y,.671)+y,p,p.y+h*.926,sea?42.11:38.774,bank)
  }else if(cam===3){
   const a=offset(p,track,sea?9.171:6.597,cos(t*.567)*(sea?4.911:2.651-narrow*1.982))
   this.take(a,p.y+(sea?2.422:1.527),p,p.y+h,sea?39.838:35.314,-bank)
  }else{
   const a=offset(p,track,-(sea?7.612:6.529),sin(t*.578)*(sea?6.134:4.932-narrow*3.51))
   const eye=sea?lerp(14.163,4.176,tight):11.619
   this.take(a,q.y+eye,offset(p,track,sea?4.619:2.431),p.y+h,sea?51.757:46.533,bank)
  }
 }

 private terrace(){
  const f=this.f,t=f.elapsed,u=TAU*t*4/moonBar
  for(let j=0;j<3;j++){
   const a=this.frame(this.cast[j],[5,6,7][j]),p=spot(j,t)
   const yaw=j===1?-.294*sin(t*1.53):j===0?-.471-.18*cos(u*.259):1.076
   const raised=.59-.337*a.scale
   a.group.position.set(p.x,j===2?raised:0,p.z)
   a.group.rotation.set(0,-yaw,0)
   a.pose({clock:t,phase:u,speed:0,portrait:j===1?.385:.08,
    talk:j===1?.234+.518*abs(sin(u*1.16)):0,look:j===1?.146*sin(u*.271):.077*cos(u*.71),
    pitch:j===2?-.376:j===0?.148:.034,seated:+(j===2),rest:+(j===2)})
   const h=a.flex[B.crown]
   h.rotation.z+=.05*sin(u*.57+j*1.9)
   if(j!==2){
    // Both the visual prop and each grip use the same mouth socket.
    const mouth=h.localToWorld(new Vector3(-.0016,j===0?.0471:.0457,j===0?-.109:-.1066))
    const turn=a.group.getWorldQuaternion(new Quaternion()).multiply(j===0?
      rotation(-.147+.074*cos(u*.377),.082*sin(.336*u)):rotation(-.42,.112*cos(u*.475),-.243))
    const offset=j===0?new Vector3(0,0,-.022):new Vector3(-.076,-.036+.013*sin(u),-.114)
    const at=mouth.add(offset.applyQuaternion(turn))
    this.instruments.set(j,{at,turn})
    const reach=(s:number,x:number,y:number,z:number)=>{
     const point=a.group.worldToLocal(new Vector3(x,y,z).applyQuaternion(turn).add(at)).multiplyScalar(a.scale)
     grasp(a,s,point.x,point.y,point.z,1,.524*s,-.7,-.243)
     a.flex[s<0?B.fingerL:B.fingerR].rotation.x+=.64
    }
    if(j===0)for(const s of [-1,1])reach(s,s*.048,s<0?-.063:.03,-.213+.032*s)
    else reach(-1,-.029,-.161,.008)
   }
   if(j===1){
    const air=.5+.5*sin(.233*u)
    grasp(a,1,.46+.093*sin(u*.721),1.104+air*.488,-.176-.158*air,.892,.684,-.477,-.37)
   }else if(j===2)keyboardHands(a,u,raised)
  }
  const cam=this.cam,r=cam.aspect,cut=f.replay?f.director:0,replay=f.replay&&!cut
  const hit=f.mood>0&&f.since>=0&&f.since<(replay?1.491:f.camera===1?1.296:.859)
  const tight=cut===3||cut===4||hit&&(!f.replay&&f.camera!==2||replay)
  const crane=cut===2||f.camera===1&&!f.replay||replay&&!hit&&f.cursor%3===0
  if(tight){
   const who=cut===4?1:f.calledSlot,lead=spot(who,t),diva=who===1
   const eye=diva?1.402:who===2?1.171:1.519
   const x=diva?.688*sin(t*.651):who===0?1.624:-1.164
   const z=diva?2.266:who===2?2.561:2.327
   cam.position.set(lead.x+x,eye+(who===2?.343:.091)+.109*cos(t*.754),lead.z-z+.091*sin(t*1.417))
   cam.lookAt(lead.x+(who===0?-.132:who===2?.21:0),eye,lead.z)
   cam.fov=(cut===4?25.8:diva?31:who===2?34:32)+max(0,1.151-r)*24
  }else{
   const side=crane?2.996*cos(t*.422):sin(t*.422)*.379
   const distance=(crane?9.541:8.039)+(r<.93?1.023:0)
   cam.position.set(side,crane?3.47+.783*sin(.561*t):1.442+.189*cos(t*.52),-distance)
   cam.lookAt(0,crane?1.193:1.516,.059)
   cam.fov=2*Math.atan(max(crane?3.772:2.976,5.462/max(r,.28))/distance)*180/Math.PI
  }
  const seq=tight?10+f.calledSlot:crane?1:0
  if(this.lastScene>=0&&this.lastScene!==seq)this.g.warp++
  this.lastScene=seq
 }
 props(s:SceneProps){
  const f=this.f,t=f.elapsed
  if(f.id===1){this.street(s);return}
  if(!f.onStage){this.sea(s);return}
  const u=t*TAU*4/moonBar,bias=4*f.bias
  this.shape(s,46000,466,{x:0,y:0,z:0},rotation())
  const light=(n:number,x:number,y:number,z:number,c:number,p:number,r:number)=>{
   const a=this.point({x,y,z})
   s.lamp(46180+n,a,a.y,c,p,r,.26)
  }
  for(let j=0;j<3;j++){
   const v=spot(j,t)
   const nearest=Math.abs(v.x+bias)<f.margin*4
   const ink=[0xffb03d,0xff71ae,0x60caff][j]
   light(j,v.x,2.713,v.z-1.421,nearest?0xffdbba:0xffd2cf,nearest?314:154,4.88)
   light(3+j,v.x,1.167,v.z+1.027,ink,221,4.216)
   if(j===2)this.shape(s,46003,469,{...v,y:.013},rotation(0,-1.076))
   else{
    const grip=this.instruments.get(j)
    if(grip)prop3(s,46001+j,468-j,grip.at,grip.turn)
   }
   for(let k=0;k<69;k++){
    const theta=TAU*k/69-t*.88
    const p=this.point({x:v.x+.954*cos(theta),y:.044,z:v.z+.954*sin(theta)})
    s.lights.push(p.x,p.y,p.z,ink,nearest?1.49:.381,.095)
   }
  }
  for(let i=-21;i<=21;i++){
   const k=i*.182,ring=this.point({x:k,y:.016,z:-3.461+.217*k*k})
   s.lights.push(ring.x,ring.y,ring.z,0xfde1a5,abs(k+bias)<.51?2.44:.209,.122)
  }
  if(f.mood>0&&f.since<1.531)for(let j=0;j<183;j++){
   const u=f.since,az=TAU*j/183+t*.263
   const r=(1-Math.exp(-u*3.157))*(2.067+1.557*cos(j*14.316))
   const w=this.point({x:4.43*Math.sign(sin(j*9.823))+r*cos(az),y:4.713+r*sin(az)-1.189*u*u,z:5.71+1.112*cos(j*1.134)})
   s.lights.push(w.x,w.y,w.z,j%3===0?0xff6274:0xffcd68,2.84*clamp(1.53-u),.099)
  }
 }
 private sea(s:SceneProps){
  const f=this.f,t=f.elapsed,p=f.pose(),road=f.strip!,y=seaSurface
  const rot=rotation(p.pitch,-p.yaw,p.roll)
  this.shape(s,46000,458,p,rot)
  const aim=(x:number,h:number,z:number)=>new Vector3(x,h,z).applyQuaternion(rot).add(this.point(p))
  if(p.speed>1&&!p.air){
   const pace=clamp((p.speed-1)/17)
   s.put(46001,470,p,y+.026,p.yaw,0,0,.84+.16*pace,.24+.76*pace,.61+.39*pace)
  }else if(p.air){
   // Keep the wash at the launch point. The airborne hull must not
   // leave a fresh line of white water until it touches down again.
   const jump=f.span(t)
   if(jump){
    const since=t-f.leapAt(jump)
    if(since>=0&&since<.563){
     const at=f.pose(f.leapAt(jump)-.018)
     const fade=1.-smooth(.012,.563,since)
     s.put(46002,471,at,y+.019,at.yaw,0,0,1.+since*.42,.11+.57*fade,.072+fade)
    }
   }
  }
  const fleet=[[1.617,23.6,.294],[4.798,-32.3,-.37],[10.831,36.1,1.07],[15.004,-26,.573],[23.871,-25,-.38],[32.85,32,.24],[36.96,-37,-.25],[48.06,28,1.3],[60.066,-31,-.54],[64.338,26,-.76]]
  fleet.forEach(([stamp,side,turn],i)=>{
   if(abs(t-stamp)>19.28)return
   const q=road.at(stamp),h=q.yaw+turn,d=offset(offset(q,q.yaw,0,side),h,clamp(t-stamp,-12,12)*.567)
   s.put(46010+i,459,d,y+.171*cos(i*72+t),h,.019*sin(t*1.21+i),-.057*sin(i+t*1.38))
  })
  let count=0
  for(const q of f.script){
   const shot=f.results[q.n],near=abs(t-q.t)<14,got=!!shot?.grade&&t>=shot.t
   const here=road.at(q.t,q.lane),h=y+.081*sin(t*3.821+q.n)
   if(near&&!(q.cue==='duck'&&t>q.t+.027&&t<q.t+.497&&(!f.replay||f.director<2))){
    s.put(46040+q.n,q.cue==='reel'?460:q.cue==='duck'?461:462,here,h,here.yaw,.021*cos(t+q.n),-.027*sin(t*2.14-q.n))
   }
   if(q.cue!=='reel'||!near&&!got)continue
   const v=new Vector3(here.x,h+.951+.041*sin(t*11),here.z),r=rotation(1.181+.16*cos(t*3.56),-here.yaw+.24*cos(t*3.2),t*2.732)
   if(got){
    const u=clamp((t-shot.t)/.771),z=1.81+.511*Math.floor(count/3)
    const tow=aim(-.641+count%3*.611,.927,z)
    v.lerp(tow,u);v.y+=8.192*u*(1-u);r.slerp(rot,u);count++
   }
   prop3(s,46090+q.n,463,v,r,1.114)
  }
 }
 private street(s:SceneProps){
  const f=this.f,t=f.elapsed,road=f.strip!
  for(const q of f.script){
   if(abs(t-q.t)>7.913)continue
   const here=road.at(q.t,q.lane),v=f.results[q.n]
   if(q.cue==='paper'){
    s.put(46040+q.n,464,here,here.y,here.yaw)
    if(!v||t<q.t-.016)s.put(46070+q.n,465,here,here.y,here.yaw)
    else if(t-q.t<1.427){
     for(let j=0;j<164;j++){
      const u=t-q.t,p=offset(here,here.yaw,(13.81+14.471*sin(j*31.47))*u,cos(j*7.23)*(3.151+u*3.838))
      s.lights.push(p.x,here.y+2.149+2.134*sin(j*3.131)+u*(2.161+.973*sin(j*41))-2.438*u*u,p.z,j%2?0xffb542:0xff774a,1.531-u,.143)
     }
    }
   }else if(q.cue==='pass'){
    const u=v?.grade?clamp((t-v.t)/.576):0
    if(u<1){
     const p=road.at(t),x=lerp(here.x,p.x,u),z=lerp(here.z,p.z,u)
     s.put(46070+q.n,463,{x,z},here.y+1.581+3.714*u*(1-u),here.yaw+t*2.817,.818,0,1.426,1.426,1.426)
    }
   }
   for(let n=-42;n<=12;n++){
    const point=road.at(q.t+n*.017,q.lane)
    s.lights.push(point.x,point.y+.126,point.z,q.cue==='drift'?0xfd5933:0xffdc5a,1.735,.117)
   }
  }
 }
}

export function movieReel(g:Driver,j:number){
 const id=floor(j/6),u=j%6
 const t=new Rivoli(g,byId('rivoli')!,id),f=t.f
 g.board(t)
 const n=([['leap','reel','duck','leap','duck','reel'],['pass','paper','drift','drift','pass','paper'],['vocal','horn','piano','horn','vocal','piano']][id])[u]
 const list=f.script.filter(v=>v.cue===n),pick=list[u%list.length]??f.script[u]
 const target=pick.t+(u>=3?-.681:id===2?.17:n==='duck'?-.37:n==='leap'?.544:n==='paper'?-.351:-.137)
 while(f.clock<target&&!f.end){
  const v=f.current
  if(v){f.aim=v.lane;if(!v.hold&&f.clock>=v.t-.01)f.tap(v.slot)}
  t.step({steer:0,gas:0,brake:!!v?.hold&&f.clock>=v.t-v.hold} as Input,1/60)
 }
 f.camera=u>2?u%3:0
 g.i.sync();g.i.populate();g.warp++
}

import * as T from 'three'
import {neutral,type Input} from '../../src/motion'
import {calls,rankFor} from '../../src/alarms'
import {badges,liveries,requireStars,type ServiceCard} from '../../src/fireShift'
import {ladderLens} from '../../src/fireLens'
import {onWall,sampleJet} from '../../src/swiftRig'
import {receptionLine,rescuePosition} from '../../src/responders'
import {model} from '../../src/habitats'
import {clamp,cos,dist2,sin,smooth} from '../../src/math'
import {atHill,watch,emberLink} from '../../src/sg/hillStreet'
import {Response} from '../../src/sg/response'
import {B} from '../../src/sg/cut'
import type {Waypoint} from '../../src/sg/places'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import type {Frame} from './desk'
import {Excursion,type Ticket,lens} from './excursion'
import {Motion} from './actor'

export function emberTickets(g:Driver,d:Waypoint):Ticket|undefined{
 if(d.id!=='ember'&&!emberLink(d.id))return
 const db=g.save.profile.dispatch,focus=Number(d.id.split('=')[1])-1
 return {title:'火线来电 · 中央消防局',latin:'62 HILL STREET   /   AERIAL 42   /   '+badges(db)+' ★',
  detail:'E 出车。默认引导驾驶，转向即可接管，U 切回引导。到场后用鼠标或 WASD 瞄准，Q 找目标，按住左键或空格操作。',
  rows:Array.from({length:focus>=0?1:10},(_,j)=>{
   const n=focus>=0?focus:j,c=calls[n%5],score=db.scores[n]
   return {head:c.title+'  ·  '+c.district,tag:(n>=5?'季风':'常规')+(score?'  '+'★'.repeat(rankFor(score)):''),
    note:c.building+'  /  '+c.message,go:()=>new Ember(g,n)}
  })}
}
const rescueActor=[2,0,0,3,1,3]
const rescueKit=[4,0,6,2,3,5]
export class Ember extends Excursion{
 readonly retry=true
 readonly work:Response
 private camera=new T.PerspectiveCamera()
 private rotation=new T.Euler()
 private cast:Motion[]
 private result?:ServiceCard
 private priorSky?:()=>void
 private coat:number
 private splashing=0
 get quietRadar(){return !this.work.shift.driving}
 get truckPaint(){return [0xe72119,0x0c4579,0xcaa263][this.coat]??this.work.tint}
 constructor(g:Driver,id:number){
  super(g)
  this.coat=g.save.profile.dispatch.paint
  this.work=new Response(g.i,id,this.coat)
  this.cast=this.work.shift.call.seats.map(v=>new Motion(rescueActor[v.skin]??1))
 }
 start(){
  const {g,work}=this,{i}=g,{sky}=i,q=work.shift
  const {mode,hour,weather}=sky
  this.restore=i.borrow()
  this.priorSky=()=>{sky.setTime(mode,hour);sky.weather=weather;sky.step(i.p,0,Date.now(),true)}
  work.begin()
  sky.weather=q.storm?'storm':(['after','cloud','after','mist','rain'] as const)[q.call.id]
  sky.setTime('hold',q.call.time[0]);sky.step(i.p,0,Date.now(),true)
  this.cut()
 }
 leave(){this.work.end();super.leave();this.priorSky?.()}
 exit(){return watch}
 look(f:ControlFrame){
  const q=this.work.shift,{follow}=this.g.i
  if(q.driving){
   if(f.dx||f.dy)follow.look(f.dx,f.dy,false)
   if(f.scroll)follow.scroll(f.scroll)
  }else if(q.working&&(f.dx||f.dy))q.point(q.cursor.u+f.dx*10,q.cursor.y+f.dy*10)
 }
 key(k:string){
  const {g,work}=this,{p,follow}=g.i,q=work.shift
  if(q.ready&&['Enter','E','Space'].includes(k)){g.endTour();return}
  if(k==='E'||k==='Enter')q.use(p)
  if(k==='R'){
   work.reset()
   if(q.driving){follow.set(p.yaw,0);q.camera=0;this.cut()}
  }
  if(k==='Q')q.seek()
  if(k==='J')q.toggleSiren(p)
  if(k==='U')q.togglePilot(p)
  if(k==='V'){
   q.changeView()
   follow.set(p.yaw,q.driving?[0,2,1][q.camera]:0)
   g.warp++
  }
  if(k==='C'&&q.driving&&work.at<1){
   const book=g.save.profile.dispatch,stars=badges(book)
   const n=(book.paint+1)%3
   if(stars<requireStars[n])g.notify(liveries[n]+' · 需 '+requireStars[n]+' 星')
   else{book.paint=this.coat=q.paint=n;g.changes++;g.notify('雨燕 42 · '+liveries[n])}
  }
 }
 step(k:Input,dt:number){
  const {work,g}=this,q=work.shift,prev=q.stage,n=q.cooled
  work.tick({...k,fire:k.fire||k.attack||!!(this.buttons&2048),jump:false},dt)
  if(prev!==q.stage){
   if(prev==='drive')g.i.follow.set(g.i.p.yaw,0)
   g.warp++
   g.sound.effect(q.ready?'unlock':'latch2',.238,q.working?1.369:.84)
  }
  if(n!==q.cooled)g.sound.effect('swish',.272,1.548)
  this.splashing-=dt
  if(q.rig.flow>.31&&this.splashing<0){
   this.splashing=.371
   g.sound.effect('splash',.277,.928+.113*sin(q.clock*3.91))
  }
  if(q.ready&&!this.result){
   const db=g.save.profile,r=q.result(db.dispatch)
   if(r){this.result=r;db.money+=r.money;g.changes++}
  }
 }
 private near(){return dist2(this.g.i.p,this.work.shift.call.wall)<250**2}
 compose(a:Frame){
  const {g,work,camera:cam}=this,q=work.shift,p=g.i.p
  this.players.length=0
  a.motor?.deploy(q,p.yaw)
  if(this.near())for(const [j,v] of q.call.seats.entries()){
   if(v.skin===1)continue
   const t=rescuePosition(q,j),m=this.cast[j],b=m.actor.flex,clock=q.clock
   m.stand();m.reset()
   m.actor.group.position.set(t.x,t.y,t.z)
   m.actor.group.rotation.set(0,-t.yaw,0,'YXZ')
   m.actor.pose({street:true,clock,phase:t.step,speed:t.speed,crouch:t.duck,look:.197*sin(clock+v.skin),talk:t.wave?.3:0})
   const k=t.wave?.93+.061*cos(clock*3.417):0
   b[B.waist].rotation.x-=t.duck*.482
   b[B.armR].rotation.z+=1.069*k
   b[B.armR].rotation.x+=.522*k
   b[B.armR+1].rotation.z+=(1.704+.211*cos(7*clock))*k
   b[B.armR+1].rotation.x-=.185*k
   b[B.armR+2].rotation.y-=1.3*k
   b[B.crown].rotation.x+=t.wave?.184:.023
   this.players.push({model:m,kit:rescueKit[v.skin]??2})
  }
  if(q.driving){
   if(work.at>21||q.camera===1)return
   const f=smooth(0,19,work.at)
   const eye=atHill(-8.58-12.93*f,-12.06-5.04*f,1.927+4.221*f+2.21*(q.camera===2?1:0))
   this.aim(a,eye,eye.y,{x:p.x+2.28*sin(p.yaw),z:p.z-2.28*cos(p.yaw)},p.y+1.898,59+f*13+Math.max(0,1.2-g.camera.aspect)*17)
   g.i.follow.yaw=p.yaw
   return
  }
  if(q.ready){
   const target=receptionLine(q,2),w=q.call.wall
   const near={x:target.x+5.27*sin(w.yaw)+7.481*cos(w.yaw),z:target.z-5.27*cos(w.yaw)+7.481*sin(w.yaw)}
   this.aim(a,near,target.y+2.651,target,target.y+1.161,47)
   return
  }
  cam.aspect=g.camera.aspect
  ladderLens(cam,p,q)
  const {x,y,z}=cam.position,e=this.rotation.setFromQuaternion(cam.quaternion,'YXZ')
  lens(a,{x,y,z,yaw:-e.y,pitch:e.x,roll:e.z,fov:cam.fov})
 }

 props(s:SceneProps){
  if(!this.near())return
  const q=this.work.shift,c=q.call,w=c.wall,r=w.yaw
  s.put(41000,407+c.id,w,w.y,r)
  if(!q.driving){
   const f=q.floor
   const spot={x:f.x+1.33*sin(r)-.32*cos(r),z:f.z-1.33*cos(r)-.32*sin(r)}
   s.lamp(41978,spot,f.y+2.09,0xffe4b8,242,4.459,.361)
  }
  for(const [j,v] of c.seats.entries()){
   if(v.skin!==1)continue
   const t=rescuePosition(q,j)
   const cat=model('cat',{...t,y:t.y+t.jump},1.032,4,q.clock)
   cat.walk=clamp(t.speed/1.1);cat.step=t.step;cat.pounce=t.jump
   cat.tail=.347;cat.gaze=.288*sin(q.clock*2.36);cat.tilt=t.wave?.17*sin(4.69*q.clock):.03
   s.animals.unshift(cat)
  }
  for(let j=0;j<5;j++){
   const p=receptionLine(q,j)
   s.actor(41752+j*327,p,p.y,p.yaw,undefined,.119*cos(q.clock*.946+j))
  }
  for(const [j,h] of q.spots.entries()){
   const id=41010+12*j,u=onWall(w,h,.514)
   const size=h.size,burn=Math.sqrt(h.heat)
   s.put(id,414,u,u.y+.26,r,0,.093*cos(j),size*4.61,size*4.29,1,2)
   if(h.out>=0&&q.clock-h.out>2.43)continue
   const phase=6.869*q.clock+4.312*j,quiver=.917+.076*sin(phase)+.054*sin(3.748*phase)
   const life=h.heat>0?.684+.316*burn:1-smooth(0,2.43,q.clock-h.out)
   if(life>.001){
    const plume=onWall(w,{u:h.u+clamp(q.breeze,-5,5)*.126,y:h.y+1.859+life*1.441},.733+.081*sin(j))
    s.put(id+1,413,plume,plume.y,r,.132+.077*sin(phase*.186),-.046*q.breeze,(5.3+size)*life,8.32*life,1,2)
   }
   if(!burn)continue
   const a=onWall(w,h,.878),b=onWall(w,h,1.26)
   s.put(id+2,412,a,a.y+burn*.908,r,0,-.019*q.breeze,size*4.056*quiver,burn*5.38,1,2)
   s.put(id+3,412,b,b.y+burn*.153,r-.135*cos(j),.079,-.047*q.breeze,size*2.694,burn*3.68*quiver,1,2)
   s.lamp(id,b,b.y+.275,0xff7b26,1120*burn*quiver,6.718,.683)
   for(let k=0;k<5;k++){
    const f=(q.clock*.719+(k+j*.296)*.394)%1
    const point=onWall(w,{u:h.u+.72*cos(k*3.9+j)+f*q.breeze*.256,y:h.y+f*4.183},1.102+f*.67)
    const t=(1-f*.887)*burn
    s.put(id+4+k,421,point,point.y,r,.199,-.132*q.breeze,t,t,t,2)
   }
  }
  if(q.working){
   const cooling=q.stage==='wash',on=cooling?q.highlight>=0:q.aligned
   const cross=onWall(w,q.cursor,cooling?1.481:1.081)
   const k=cooling&&q.rig.overload?3:on?1:cooling?0:2
   s.put(41300,417+k,cross,cross.y,r,0,0,1,1,1,2)
  }
  let mist=0
  for(const [n,a] of q.water.shots.entries()){
   if(a.age<a.duration){
    const p=sampleJet(a,a.age),b=sampleJet(a,Math.min(a.duration,a.age+.0186))
    const dx=b.x-p.x,dy=b.y-p.y,dz=b.z-p.z
    const length=Math.hypot(dx,dy,dz)
    if(length<.0001)continue
    const t=Math.sqrt(a.size)*(1+.331*a.age)
    s.put(41400+n,416,p,p.y,Math.atan2(dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)),0,t,t,length,2)
   }else if(mist++%7===0){
    const f=clamp((a.age-a.duration)/.464),size=(1.66+f*1.776)*Math.sqrt(a.size)*(1-.584*f)
    const p={x:a.end.x+sin(r)*(.846+.68*f),z:a.end.z-cos(r)*(.846+.68*f)}
    s.put(41400+n,415,p,a.end.y-f*.866,r,0,f*3.62,size,size,1,2)
   }
  }
 }
 status(){
  const {work,result}=this,q=work.shift,c=q.call
  const header=(q.storm?'季风班':'雨燕 42')+'  /  '+c.district+'  ·  '+Math.floor(q.elapsed)+' 秒'
  const label=c.title+'  ·  '+c.building
  if(result)return {header,label:'全员安全  ·  '+result.score+' 分  '+'★'.repeat(result.stars),
   detail:'救出 '+result.success+'  ·  S$ '+result.money,body:c.reply,prompt:'E  回消防局'}
  if(q.driving){
   const launch=!q.guide.moving,auto=q.guide.assisted
   return {header,label,detail:Math.round(work.distance)+' m  ·  '+(auto?'引导驾驶':'手动驾驶'),
    body:launch?'C 车漆  ·  V 机位  ·  J 警笛  ·  转向接管':work.outOfLane?'R 返回引导路线':c.message,
    prompt:launch?'E  出车':q.guide.ready(this.g.i.p)?'E  泊车':auto?'U  手动驾驶':'U  引导驾驶',meter:clamp(work.at/work.line.length)}
  }
  if(q.working){
   const wash=q.stage==='wash',on=wash?q.highlight>=0:q.aligned
   return {header,label:wash?'灭火  ·  '+q.cooled+' / '+q.spots.length:'接应  ·  '+q.focus.name,
    detail:wash?(q.rig.overload?'回压中':'水压')+'  '+Math.round(q.rig.pressure*100)+' %':'距窗台 '+q.seatGap.toFixed(1)+' m',
    meter:wash?q.rig.pressure:q.approach,body:'鼠标或 WASD 瞄准  ·  Q 目标  ·  V 机位  ·  E 持续操作',
    prompt:!on?'Q  对准'+(wash?'火点':'窗台'):q.aimHold?'E  停止':wash?'Space  按住喷水':'Space  按住靠窗'}
  }
  const status={park:'自动泊车',set:'放下支腿',board:'请登上吊篮',down:'正在下降',street:'安全着陆',fold:'收回云梯'}
  return {header,label:status[q.stage as keyof typeof status]??label,detail:'已救出 '+q.saved+' / '+c.seats.length,body:c.message,prompt:'V  更换机位'}
 }
}


/** Deterministic in-engine captures. Advance the same controller at the normal fixed step. */
export function emberReel(g:Driver,j:number){
 const index=[0,1,2,3,4,0,1,2,3,4,5,6,7,8,9,2,3,3,0,4,1,2,1,0][j]
 const t=new Ember(g,index),q=t.work.shift
 g.board(t)
 if(j===0)return
 g.key('E')
 let pause=false
 for(let f=0;f<60*960&&!q.ready;f++){
  const k=neutral()
  if(q.working){
   if(q.stage==='wash'?q.highlight<0:!q.aligned)t.key('Q')
   if(q.rig.pressure<.071)pause=true
   if(q.rig.pressure>.88)pause=false
   if(q.age>.064&&!pause)k.fire=true
  }
  t.step(k,1/60)
  if(j===1&&t.work.at>8||j===2&&t.work.at>105||j===3&&t.work.distance<54||j===4&&q.stage==='set'&&q.age>2.213)break
  if(j>=5&&j<15&&q.stage==='wash'&&q.age>(j<10?.641:1.203))break
  if(j===15&&q.stage==='lift'&&q.age>1.43||j===16&&q.stage==='board'&&q.age>.363||j===17&&q.stage==='board'&&q.saved===1&&q.age>.613)break
  if((j===18||j===19)&&q.stage==='down'&&q.age>.868||j===20&&q.stage==='street'&&q.age>.994)break
  if(j===21&&q.stage==='fold'&&q.age>.923||j===22&&q.stage==='board'&&q.age>.93)break
 }
 if(j===3||j===9||j===13||j===19)t.key('V')
 if(j===8||j===11){t.key('V');t.key('V')}
 g.i.sync();g.i.populate();g.warp++
}

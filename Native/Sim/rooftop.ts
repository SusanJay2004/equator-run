import {Match} from './match'
import {Motor,type Input} from '../../src/motion'
import {Gelam,district,ladderAt,roofCards} from '../../src/sg/gelamCourse'
import {corner,onStreet,roofAngle,fromLane} from '../../src/sg/gelamTiles'
import {courier} from '../../src/sg/venues/courier'
import {byId,gelamSites,type Waypoint} from '../../src/sg/places'
import {clamp,cos,decay,dist,dist2,fmtTime,heading,lerp,sin,smooth,turn,wrap} from '../../src/math'
import {actionRange} from '../../src/ridgeRunner'
import type {Ticket} from './excursion'
import type {Driver,ControlFrame} from './driver'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'

export function roofTickets(g:Driver,d:Waypoint):Ticket|undefined{
 if(!d.id.startsWith('roofs'))return
 const entry=d.id==='roofs=2'?1:d.id==='roofs=3'?2:Math.max(0,ladderAt(g.i.p))
 const db=g.save.profile
 return {title:'屋脊电台',latin:'KAMPONG GELAM / HAJI LANE',detail:'按住 W 跟随路线，Shift 冲刺，空格跳跃，X 滑铲，E 抓索。Q 切换辅助，V 视角。',rows:
  district.rooftopRoutes.map((r,k)=>({head:r.title,note:r.sub,
   tag:k?db.roofBest[k-1]?fmtTime(db.roofBest[k-1]):'金牌 '+fmtTime(r.gold):db.roofCards.length+' / 8',
   go:()=>new Rooftop(g,k,entry)}))}
}
export class Rooftop extends Match{
 readonly retry=true
 readonly eyes=true
 readonly p:Motor
 readonly run:Gelam
 assist=true
 private camH:number
 private guide=0
 private yawTime=0
 private tapped=false
 private held=false
 constructor(g:Driver,t:number,entry=0){
  super(g,byId('roofs')!,{...corner,y:0},undefined,roofAngle)
  const r=this.run=new Gelam(t,g.save.profile.roofCards,entry,t===0)
  const p=this.p=new Motor(t?r.checkpoint:district.stairs[entry])
  this.camH=p.y;p.mode='foot'
 }
 start(){
  const i=this.g.i
  this.restore=i.borrow()
  i.p.mode='foot'
  this.sync()
  i.follow.set(i.p.yaw,0)
  this.cut()
 }
 exit(){
  const e=this.run.entry
  return e?{...gelamSites[e+1],title:'甘榜格南'}:this.door
 }
 private sync(){
  const a=this.g.i.p,p=this.p,c=cos(roofAngle),s=sin(roofAngle)
  Object.assign(a,onStreet(p))
  a.vx=p.vx*c-p.vz*s;a.vz=p.vz*c+p.vx*s;a.vy=p.vy
  a.step=p.step;a.stride=a.speed=p.speed;a.air=p.air||this.run.fromGround;a.grounded=!a.air
  a.duck=p.duck
 }
 private reset(){
  this.sync()
  this.g.i.follow.set(this.g.i.p.yaw)
  this.camH=this.p.y;this.yawTime=0
  this.g.warp++
 }
 look(f:ControlFrame){
  if(f.dx||f.dy){this.g.i.follow.look(f.dx,f.dy,true);this.yawTime=1.79}
  if(f.scroll)this.g.i.follow.scroll(f.scroll)
 }
 protected press(k:string){
  const r=this.run,f=this.g.i.follow
  if(r.free&&/^[1-8]$/.test(k)){r.select(+k-1);return}
  if(k==='R'&&!r.fromGround){r.reset(this.p);this.reset()}
  if(k==='E')r.request()
  if(k==='X')r.crouch()
  if(k==='Space')this.tapped=true
  if(k==='V'){f.change((f.mode+1)%3);this.g.warp++}
  if(k==='Q'){this.assist=!this.assist;this.g.notify(this.assist?'路线辅助已开启':'自主转向',1.54)}
 }
 protected play(k:Input,dt:number){
  const {p,g,run:r}=this,f=g.i.follow,db=g.save.profile
  const input={...k,view:wrap(f.yaw-roofAngle),jump:this.tapped||k.jump&&!this.held}
  this.held=k.jump;this.tapped=false
  const speed=!this.assist||db.roofBest[r.track-1]||k.boost?1:r.practiceRate(p)
  const e=r.update(p,input,dt*speed,this.assist)
  this.sync()
  this.yawTime=Math.max(0,this.yawTime-dt)
  if(e==='save'||e==='drop'||e==='lift')this.reset()
  else if(r.line||r.fromGround||!r.free&&this.assist&&this.yawTime===0){
   const yaw=r.fromGround?0:r.facing(p)
   f.yaw=turn(f.yaw,yaw+roofAngle,r.line?7.54:8.46,dt)
   f.tilt=decay(f.tilt,0,4.1,dt)
  }
  if(e==='street'){g.endTour();return}
  if(e==='zip'||e==='drop')this.sound('latch0',.312,e==='zip'?1.17:.746)
  else if(e==='jump'||e==='kick'||e==='slide')this.sound('swish',.238,e==='slide'?.617:1.07)
  else if(e==='bump'||e==='land'||e==='fall')this.sound('boot4',.274,e==='land'?.973:.603)
  else if(e==='goal')this.sound('latch2',.217,1.47)
  if(e==='tape'){
   const card=roofCards[r.card]
   db.money+=r.cards.length===8?1750:250;g.changes++
   g.notify(card.title+' · '+card.message,4.128);this.sound('unlock',.298,1.36)
  }
  if(e==='end'){
   const m=r.award,q=db.roofBest,old=q[r.track-1],best=!old||r.elapsed<old
   if(best)q[r.track-1]=r.elapsed
   const pay=r.path.pay+(m==='金'?600:m==='银'?300:0)+(r.falls?0:180)
   this.finish(r.path.title+' · '+m+'牌',fmtTime(r.elapsed)+(best?'  新纪录':''),
    '起跳 '+r.jumped+' 次  ·  滑铲 '+r.rolled+' 次  ·  滑索 '+r.grabbed+' 段  ·  复位 '+r.falls+' 次',pay)
  }else if(e==='time')this.finish('超出交接时间',r.path.title,'已通过 '+r.gate+' / '+r.path.gates.length+' 个检查点',0)
 }
 protected info(){
  const {p,run:r}=this
  const h=r.alert(p,r.free?p.yaw:r.facing(p))
  const q=r.free?r.route[0]:r.next
  const detail=r.free?(roofCards[r.destination]?.title??'街梯')+'  /  录音卡 '+r.cards.length+' / 8':
   fmtTime(r.elapsed)+'  /  '+r.gate+' / '+r.path.gates.length+' 门'
  const prompt=r.line||r.fromGround?'V  镜头':h?.kind==='wire'?'E  抓住滑索':h?.kind==='bar'?'X  滑铲':
   h?.kind==='fan'||h?.kind==='gap'?'Space  起跳':r.free&&r.nearLadder(p)>=0?'E  下楼':'W  向前'
  const action=h&&actionRange[h.kind]?h.d<actionRange[h.kind]?'现在':'前方 '+Math.ceil(h.d)+' 米':''
  const body=r.fromGround?'沿维修梯爬上屋顶':r.line?'滑索  /  '+Math.floor(r.timeOnLine*100)+' %':
   action?action+'  ·  '+(h?.kind==='wire'?'E 抓索':h?.kind==='bar'?'X 滑过管道':'空格跳过障碍'):
   r.free?'1 至 8 选卡  ·  '+(r.route[0]?.way??'屋脊')+' '+(q?Math.ceil(dist(q,p)):'')+' 米':
   (this.assist?'按住 W 跟随':'自主转向')+'  ·  Shift 冲刺  ·  R 复位'
  return {header:'甘榜格南  /  屋脊电台',label:r.path.title,detail,body,prompt,meter:r.free?r.cards.length/8:r.gate/r.path.gates.length}
 }

 protected pose(a:Frame,dt:number){
  const {p,run:r,g}=this,f=g.i.follow
  const actor=this.frame()
  actor.group.position.set(p.x,p.y,p.z);actor.group.rotation.set(0,-p.yaw,0)
  actor.pose({street:true,clock:r.clock,phase:p.step,speed:p.speed})
  courier(actor,p,r)
  const far=f.mode===1,head=f.mode===2
  const run=smooth(.3,9,p.speed),w=clamp(.93/this.cam.aspect,1,1.56)
  this.camH=decay(this.camH,p.y,r.fromGround?31.13:p.air?8.57:21,dt)
  this.guide=decay(this.guide,run,6.56,dt)
  const along=r.line&&!head?r.through:0
  const yaw=wrap(f.yaw-roofAngle-.348*along)
  const pitch=clamp((r.fromGround?.236:head?-.059:far?-.311:-.196)+f.tilt,-1.11,.924)
  const range=head?.015:(far?9.078:r.fromGround?3.82:4.493)*f.zoom*(1+(w-1)*.357)
  const sign=head?.018:r.fromGround?.391:.244+.352*along
  const x=p.x-range*sin(yaw)*cos(pitch)+sign*cos(yaw)
  const z=p.z+range*cos(yaw)*cos(pitch)+sign*sin(yaw)
  const h=head?1.583-.935*p.duck:r.fromGround?1.55:1.672-.912*p.duck+.207*this.guide-.227*along
  let y=(head?p.y:this.camH)+h-range*sin(pitch)
  if(!r.fromGround&&!head)y=Math.max(y,district.surface(x,z)+.517)
  const roll=r.line?.037*sin(Math.PI*r.timeOnLine):0
  this.cam.position.set(x,y,z)
  this.cam.rotation.set(pitch,-yaw,roll,'YXZ')
  this.cam.fov=(head?71:58)+this.guide*6.54+12*(w-1)
  a.hide=head
 }
 props(s:SceneProps){
  const {run:r,p}=this,t=r.clock,eye=this.cam.position
  const q=r.next||r.route[0]
  if(r.free)for(const [j,card] of roofCards.entries())if(!r.cards.includes(j)&&dist2(p,card)<95**2){
   s.put(32500+j,152,fromLane(card.x,card.z),card.y+1.019+.142*sin(2.8*t+j),
    roofAngle+heading(card,eye)-sin(.72*t+j)*.594,.13,-.21*sin(2.7*t))
  }
  if(r.line){
   const {from,to}=r.line,h=district.wire(from,to,r.timeOnLine)
   s.put(32510,155,fromLane(h.x,h.z),h.y,roofAngle+heading(from,to))
   return
  }
  if(!q||r.fromGround)return
  const finish=r.gate===r.path.gates.length-1
  if(!r.free&&q.line===undefined&&dist2(q,p)>1.21)
   s.put(32511,finish?154:153,fromLane(q.x,q.z),q.y+.112,roofAngle+heading(r.checkpoint,q))
  if(!this.assist||r.free&&r.route[0]?.way==='滑索')return
  const d=dist(p,q),yaw=heading(p,q)
  let j=0
  for(let u=2.54+t*1.614%1.983;u<Math.min(36,d-1.44)&&j<24;u+=1.983){
   const x=lerp(p.x,q.x,u/d),z=lerp(p.z,q.z,u/d),y=district.surface(x,z)
   if(y<2)continue
   s.put(32520+j++,156,fromLane(x,z),y+.201,roofAngle+yaw)
  }
 }
}


export function rooftopReel(g:Driver,j:number){
 const n=j<4?0:j<8?1:j<11?2:3
 const t=new Rooftop(g,n,n>1?n-1:0),{run:r,p}=t
 g.board(t)
 const limit=[47,101,127,175,31,118,220,344,389,598,955,418,825,1026,1322][j]
 const k=g.input(n?17:0)
 let at=-1,key='',prior={x:0,z:0}
 for(let h=0;h<limit&&!t.finished;h++){
  if(n>0&&!r.line&&!r.mantle&&!p.air&&!r.slide&&at<0){
   const a=r.alert(p,r.facing(p))
   if(a&&actionRange[a.kind]&&a.d<=actionRange[a.kind]&&dist(prior,a.at)>1){
    at=h+9;key=a.kind==='wire'?'E':a.kind==='bar'?'X':'Space';prior=a.at
   }
  }
  if(h===at){t.key(key);at=-1}
  t.step(k,1/60)
  if(h>limit-55||r.line){const a=g.step({dt:0,held:0,dx:0,dy:0,aspect:16/9});t.compose(a,1/60)}
  if((j===7||j===10)&&r.line&&r.timeOnLine>.44)break
 }
 if(j===6||j===11)t.key('V')
 if(j===5||j===14){t.key('V');t.key('V')}
 if(j===13||j===1||j===8||j===10){g.i.sky.weather='clear';g.i.sky.setTime('hold',j===13?20.25:18.624);g.i.sky.step(g.i.p,0,Date.now(),true)}
}

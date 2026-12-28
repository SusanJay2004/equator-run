import {Mesh,Vector3,Quaternion} from 'three'
import {Match,command} from './match'
import {Motion} from './actor'
import type {Driver} from './driver'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import type {Input} from '../../src/motion'
import type {Ticket} from './excursion'
import {katong,waterLine} from '../../src/sg/venues/basin'
import {guild} from '../../src/guild'
import {ring} from '../../src/sg/venues/rooftopGym'
import {baths} from '../../src/townPlan'
import {meets,mine,ShortCourse,swimTime} from '../../src/shortCourse'
import {freestyle,swimCamera,rallyCamera,shotCamera} from './sportPoses'
import {laneKits,laneField,boxAlt,rallyField} from './sportStyles'
import {basketGrounds,courts as halls} from '../../src/sg/venues/grounds'
import {castStyles} from '../../src/sg/costume'
import {byId,type Waypoint} from '../../src/sg/places'
import {CourtSession,courts} from '../../src/hoops'
import {shotPose} from '../../src/sg/venues/shotPose'
import {sin,cos,clamp,offset,smooth,turn,decay,heading} from '../../src/math'
import {Athlete} from '../../src/sg/venues/athlete'
import {kickPose} from '../../src/sg/venues/kickPose'
import {sparKeys,Sparring} from '../../src/spar'
import {Rally,meetings} from '../../src/rally'
import {courtFloor} from '../../src/shuttle'
import {courtPose} from '../../src/rallyPose'
import {rallyKey} from '../../src/rallyKeys'

export function sportTickets(g:Driver,d:Waypoint):Ticket|undefined{
 const db=g.save.profile
 if(d.id==='pool')return {title:d.title,latin:'KATONG / 25 M',detail:'第 3 道为你的泳道。发令后按空格入水，J K 交替划水，W 冲刺。',rows:meets.map((q,j)=>({
  head:q.label+' · '+q.name,tag:swimTime(db.aquatic.times[j]),note:q.tip,go:()=>new SwimMeet(g,j)
 }))}
 const n=basketGrounds.findIndex(t=>t.id===d.id)
 if(n>=0)return {title:d.title,latin:'COURTS / '+basketGrounds[n].en,detail:'A D 对准中心，按住空格蓄力，到达目标值时松开出手。也可以按两次 E。',rows:[{
  head:'十球挑战 · '+courts[n].label,tag:'最佳 '+db.baskets[n],note:'目标 '+courts[n].goal+' 分。'+(n===2?'注意侧风。':''),go:()=>new Hoops(g,n)
 }]}
 if(d.id==='spar')return {title:d.title,latin:'SOUTH FIST / SMITH ST',detail:'W S 进退，A D 绕步。J 冲拳，K 侧踢，Shift 闪身，空格格挡，E 双推掌。',rows:[
  {head:'南拳擂台 · 三场',tag:db.sparBest+' 分',go:()=>new Spar(g)}
 ]}
 const h=halls.findIndex(t=>t.id===d.id)
 if(h>=0)return {title:d.title,latin:'BADMINTON / '+halls[h].mark,detail:'J 高远球，K 吊球，L 扣杀。WASD 移动，Q 切换手动，V 视角。',rows:[
  {head:'对阵'+meetings[h].name,tag:db.swings.won[h]+' 胜',note:meetings[h].bio,go:()=>new Rackets(g,h,false)},
  {head:'同屏双人',tag:'7 分制',note:'一号 WASD 和 J K L。二号使用方向键和 1 2 3。',go:()=>new Rackets(g,h,true)}
 ]}
}
export class SwimMeet extends Match{
 readonly game:ShortCourse
 private field:Motion[]
 constructor(g:Driver,n:number){
  super(g,byId('pool')!,katong,baths)
  this.game=new ShortCourse(n)
  this.outfit=8
  this.field=laneField.map((id,j)=>j===mine?this.hero:new Motion(id))
 }
 override get immersion(){
  return this.game.waiting?0:Math.max(0,Math.min(1,(this.game.me.dive-.276)*4.831))
 }
 press(k:string){
  const v=this.game
  if(k==='V'){v.camera=(v.camera+1)%4;this.g.warp++}
  else if(['A','Left','J'].includes(k))v.hit('left')
  else if(['D','Right','K'].includes(k))v.hit('right')
  else if(['E','Space','Enter'].includes(k))v.hit('push')
  else if(['L','W','Up','Shift'].includes(k))v.boost()
 }
 play(_k:Input,dt:number){
  const v=this.game
  v.advance(dt)
  for(const q of v.cues){
   if(q==='set'||q==='go')this.sound('latch1',.392,q==='go'?1.61:1.04)
   else if(q==='miss')this.sound('swish',.194,.61)
   else this.sound('splash',q==='dive'?.594:.271,q==='catch'?1.65:1.012)
  }
  v.cues.length=0
  const r=v.result(this.g.save.profile.aquatic)
  if(r)this.finish(v.event.label+' · 第 '+r.rank+' 名',swimTime(r.time)+(r.record?'   PB ':'')+'   +S$ '+r.prize,
   '精准 '+r.perfect+' 桨　·　完美转身 '+r.walls+' 次　·　最长连击 '+r.best,r.prize)
 }
 pose(a:Frame){
  const v=this.game
  swimCamera(v,this.cam,this.g.motion>.5)
  for(const swimmer of v.field)freestyle(this.frame(this.field[swimmer.id],laneKits[swimmer.id]),swimmer,v.time,v.mode==='count')
  a.hide=v.camera===3
 }
 override props(s:SceneProps){
  for(const q of this.game.field){
   if(!q.ready||q.dive<.439||q.finish){s.wakes.push(0,0,0);continue}
   const u=this.point(q),k=30000+q.id*8
   const impact=sin(Math.PI*clamp((q.dive-.443)/.821))
   const f=Math.max(q.jet,impact,smooth(.666,.019,q.ageTurn))
   s.wakes.push(q.edge,q.direction,smooth(.436,.607,q.dive)*(.54+.516*f))
   if(f>.31){
    const size=.293+.525*f
    const jet={x:u.x+.122*sin(q.angle),z:u.z+q.direction*.53}
    s.put(k+4,128,jet,waterLine-.057,q.angle,0,0,size,size*f*1.76,size)
   }
  }
 }
 info(){
  const v=this.game,p=v.me
  const header='加东 · '+v.event.label
  if(v.mode==='stand')return {header,label:'第 3 道 · '+v.event.name,detail:'六人短池',body:'J K 交替划水　·　W 冲刺　·　V 视角　·　R 返回',prompt:'Space  各就位'}
  if(v.mode==='count')return {header,label:'预备　'+v.count,body:v.falseStart?'抢跳，延迟出发':'发令后再按空格起跳',detail:'第 3 道'}
  const wall=v.atWall&&!p.push,which=v.side==='left'?'J':'K',catching=p.catching&&v.next<.155
  return {header,label:Math.floor(p.path)+' / '+v.distance+' m　·　第 '+v.place+' 名',meter:p.energy,detail:swimTime(Math.max(0,v.time))+'　'+(v.effort?'冲刺':'巡航'),
   body:v.flash?v.last:'W 冲刺　·　V 视角　·　R 返回',prompt:p.finish?'已触壁':!p.ready?'Space  起跳':wall?'Space  翻转蹬壁':p.turn?'转身':which+'  '+(catching?'划水':Math.max(0,v.next).toFixed(2)+' s')}
 }
}

export class Hoops extends Match{
 readonly game:CourtSession
 constructor(g:Driver,n:number){
  super(g,byId(basketGrounds[n].id)!,basketGrounds[n],courts[n],basketGrounds[n].yaw)
  this.outfit=20+n
  this.game=new CourtSession(n)
 }
 press(k:string){if(k==='E')this.game.toggle()}
 play(k:Input,dt:number){
  const v=this.game,j=v.index,b=this.g.save.profile.baskets,n=v.turns
  v.update(k,dt,c=>this.sound(c==='rim'?'latch0':c==='net'||c==='shoot'?'swish':'blow3',c==='bounce'?.131:.268,c==='net'?1.591:1.03))
  if(v.turns!==n)this.g.warp++
  if(!v.done)return
  const record=b[j],ok=v.score>=v.court.goal
  b[j]=Math.max(record,v.score)
  const cup=record<v.court.goal&&ok&&courts.every((q,k)=>b[k]>=q.goal)
  const pay=v.score*39+v.clean*21+(ok?v.court.reward:0)+(cup?1500:0)
  this.finish(cup?'三场全胜':ok?'挑战成功':'十投结束',v.score+' 分　+S$ '+pay,
    '命中 '+v.made+' 球　·　空心 '+v.clean+' 球　·　最长连中 '+v.best+' 球',pay)
 }
 pose(){
  shotPose(this.frame(),this.game,this.g.i.clock)
  shotCamera(this.game,this.cam)
 }
 override props(s:SceneProps){
  const h=this.game,p=this.point(h.ball)
  s.put(30100,121,p,p.y,this.heading+h.pose.yaw,h.fly?-9.4*h.age:h.dribble*2,-.183)
  for(const j of [-1,1]){
   const spot=this.point({...offset(h.pose,h.pose.yaw,1.64,j*3.12),y:6.51})
   s.lamp(160+j,spot,spot.y,0xffd7af,276,9.3,.54)
  }
 }
 info(){
  const h=this.game,d=Math.round(Math.abs(h.aim)*100),aim=d<100*h.aimBand?'已对准':(h.aim>0?'A  向左':'D  向右')+' '+d
  const power=Math.round(100*h.power)+' / '+Math.round(h.sweet*100)
  return {header:this.door.title,label:'第 '+Math.min(h.turns+1,10)+' 球　'+h.score+' / '+h.court.goal+' 分',
   detail:h.fly?h.hint:aim+'　力度 '+power,meter:h.fly?0:h.power,body:'A D 对准　·　按住空格，达到目标值时松开　·　R 返回',
   prompt:h.fly?'':h.quality?'松开空格':h.charge?'蓄力  '+power:'Space  蓄力'}
 }
}
export class Rackets extends Match{
 readonly game:Rally
 private field:Athlete[]
 private opponent:Motion
 private bats=[new Mesh(),new Mesh()]
 private last=new Vector3()
 private spin=new Quaternion()
 constructor(g:Driver,n:number,pair:boolean){
  const hall=halls[n]
  super(g,byId(hall.id)!,hall,undefined,hall.angle)
  this.outfit=14;this.split=pair
  this.opponent=new Motion(rallyField[n])
  this.field=[new Athlete(this.hero.actor),new Athlete(this.opponent.actor)]
  this.game=new Rally(n+(pair?3:0),1+Math.floor(Math.random()*1e7),castStyles[g.i.active].name)
  this.game.skill={...this.game.skill,court:hall.name}
 }
 press(k:string){
  if(k==='B'){this.game.replayPoint();return}
  const flags:Record<string,number>={KeyD:8,KeyA:4,KeyW:1,KeyS:2,ArrowRight:524288,ArrowLeft:262144,ArrowUp:65536,ArrowDown:131072}
  rallyKey(this.game,command(k),s=>Number(!!(this.buttons&flags[s])))
  if(k==='V')this.g.warp++
 }
 play(k:Input,dt:number){
  const v=this.game
  v.setAxes(0,k.steer,k.gas)
  if(v.pair){
   const has=(flag:number)=>Number(!!(flag&this.buttons))
   v.setAxes(1,has(524288)-has(262144),has(65536)-has(131072))
  }
  v.advance(dt)
  for(const q of v.sounds){
   if(q==='serve'||q==='smash'||q==='clear'||q==='drop'){
    this.sound('swish',q==='smash'?.421:.24,1.321)
    this.sound('latch0',q==='smash'?.264:.163,1.77)
   }else if(q==='score'||q==='ace')this.sound('unlock',.27,1.417)
   else if(q==='bounce'||q==='hitNet')this.sound('floor4',.167,1.478)
  }
  v.sounds.length=0
  if(v.phase!=='done')return
  const r=v.result(this.g.save.profile.swings)
  if(!r)return
  this.finish((r.winner?v.opponent:r.pair?'玩家一':v.user)+'获胜',r.score.join('  –  ')+'   +S$ '+r.reward,
   '最长回合 '+r.longest+' 拍　·　精准 '+r.perfect+' 次　·　扣杀 '+r.smash+' km/h',r.reward)
 }
 pose(){
  const v=this.game
  this.frame();this.frame(this.opponent,15)
  const h=v.picture()
  for(const p of h.pair){
   const player=this.field[p.side],bat=this.bats[p.side],t=h.spin/31.317
   courtPose(player,bat,p,h,p.x,p.z,t,player.body.scale)
   player.solve(t,.059,bat,p.side*Math.PI)
  }
  rallyCamera(v,this.cam,this.g.motion>.5)
 }
 override props(s:SceneProps){
  const v=this.game,h=v.picture(),b=h.ball
  const event=v.phase==='point'&&v.cause==='下网'&&!v.replay&&v.age<.675
  const loose=event?(v.hitter?1:-1)*.127*sin(40.57*v.age)*Math.exp(-8.79*v.age):0
  const net=this.point({x:0,z:-.37*loose,y:0})
  s.put(30205,129,net,net.y,this.heading,loose*.338)
  for(const [j,t] of this.bats.entries())this.shape(s,30200+j,122+j,t.position,t.quaternion,t.scale.x)
  const point=new Vector3(b.x,courtFloor+b.y,b.z),change=point.clone().sub(this.last)
  if(change.lengthSq()>.000001){
   const up=new Vector3(0,1,0)
   this.spin.setFromUnitVectors(up,change.normalize()).multiply(new Quaternion().setFromAxisAngle(up,h.spin))
  }
  this.last.copy(point)
  this.shape(s,30202,124,point,this.spin,1.637)
  if(v.plan&&v.ready&&!v.replay){
   const q=this.point({...v.plan.end,y:courtFloor+.021}),size=.231+.114*clamp((v.plan.duration-v.age)*1.475)
   s.put(30203,v.plan.judge(v.hitter)==='in'?125:127,q,q.y,0,0,0,size,.524,size)
  }
  const q=this.point({...h.pair[v.receiver],y:courtFloor+.033})
  s.put(30204,v.receiver?127:126,q,q.y,0,0,0,.465,.411,.465)
  for(const j of [-1,1]){
   const q=this.point({x:0,z:3.31*j,y:6.51})
   s.lamp(176+j,q,q.y,0xd8efff,429,11.7,.61)
  }
 }
 info(){
  const v=this.game
  const player=(n:number)=>v.pair?'玩家'+(n+1):n===0?'你':v.opponent
  return {header:this.door.title,label:player(0)+'　'+v.score.join(' - ')+'　'+player(1),
   detail:v.replay?'慢动作回看':v.phase==='point'?v.cause:v.phase==='serve'?player(v.server)+'发球':'第 '+v.count+' 拍　'+Math.round(v.velocity)+' km/h',
   body:v.pair?'一号 WASD + J K L　·　二号方向键 + 1 2 3':'J 高远　K 吊球　L 扣杀　Q '+(v.manual?'自动跑位':'手动跑位')+'　V 视角',
   prompt:v.phase==='point'?'Enter  下一分　B  回放':v.phase==='serve'?(v.server?v.pair?'1  发球':'对方发球':'J  发球'):player(v.receiver)+'　'+(v.due>.26?v.due.toFixed(2)+' s':'击球')}
 }
}
export class Spar extends Match{
 readonly game=new Sparring()
 private enemy:Motion[]
 private field:Athlete[]
 private orbit=0
 private reach=0
 constructor(g:Driver){
  super(g,byId('spar')!,ring,guild,ring.yaw)
  this.outfit=16
  this.enemy=[1,2,3].map(id=>new Motion(id===g.i.active?boxAlt[id]:id))
  this.field=[this.hero,...this.enemy].map(m=>new Athlete(m.actor))
 }
 press(k:string){
  const a=sparKeys[command(k)]
  if(a)this.game.request(a)
 }
 play(k:Input,dt:number){
  const b=this.game,d=this.g.save.profile
  b.update(k,dt)
  for(const q of b.sounds){
   if(q==='guard'||q==='fist'||q==='foot'||q==='parry')this.sound(q==='parry'?'latch0':q==='foot'?'blow4':'blow0',q==='guard'?.33:.611,q==='foot'?.884:1.243)
   if(q==='cloth'||q==='chi')this.sound('swish',q==='cloth'?.277:.653,q==='cloth'?1.322:.685)
   if(q==='gong')this.sound('latch2',.414,.595)
  }
  b.sounds.length=0
  if(!b.done)return
  if(b.win){
   d.sparWins++;d.sparBest=Math.max(d.sparBest,b.score)
   d.parries=Math.max(d.parries,b.parries)
  }
  this.finish(b.win?'三战全胜':'切磋结束',b.score+' 分　+S$ '+b.reward,b.summary,b.reward)
 }
 pose(_a:Frame,dt:number){
  const s=this.game,a=s.me,b=s.foe,cam=this.cam,j=s.level
  const bow=sin(Math.PI*clamp((s.intro-.5)/.981)),t=s.elapsed-s.intro
  this.frame();this.frame(this.enemy[j],17+j)
  kickPose(this.field[0],a,t,bow);kickPose(this.field[1+j],b,t+.8,bow)
  const wide=clamp((cam.aspect-.54)/1.22)
  const far=3.769+Math.max(0,s.gap-1.49)*(.51+.952*(1-wide))+(1-wide)*1.312
  const target=heading(a,b)-Math.PI/2
  if(!this.reach){this.orbit=target;this.reach=far}
  this.orbit=turn(this.orbit,target,7.17,dt)
  this.reach=decay(this.reach,far+(s.intro>0?Math.min(1.67,s.intro*1.44):0),6.94,dt)
  const center={x:(a.x+b.x)*.5,z:(a.z+b.z)*.5}
  const f=s.impact,power=f?(1-clamp(f.age/.235))**2*f.force:0
  const kick=power*.052*this.g.motion
  const q=offset(center,this.orbit,-this.reach+.224*power)
  cam.position.set(q.x+sin(123*t)*kick,1.646+.034*sin(t*1.481)+.312*clamp(s.intro)+cos(114*t)*kick,q.z)
  cam.lookAt(center.x,1.069+.041*(1-wide),center.z)
  cam.fov=46.213+11.86*(1-wide)+3.2*smooth(2.33,4.76,s.gap)
 }
 override props(s:SceneProps){
  const f=this.game.impact
  if(f&&f.age<.249){
   const pos=this.point(f),u=f.age/.249
   const scale=(.046+.112*sin(Math.PI*u))*(f.parry?1.434:.882)
   s.put(30300,f.parry?118:117,pos,pos.y,u*5.332,0,0,scale,scale,scale)
  }
  for(const j of [-1,1]){
   const p=this.point({x:guild.x+2.349*j,y:3.6,z:guild.z-1.073*j})
   s.lamp(181+j,p,p.y,j<0?0xf4c39e:0x90caf3,116,5.83,.421)
  }
 }
 info(){
  const b=this.game,q=b.telegraph
  return {header:'瑞声会馆 · 第 '+(b.level+1)+' 场',label:'你 '+Math.ceil(b.me.hp)+'　'+b.opponent.name+' '+Math.ceil(b.foe.hp),
   detail:Math.ceil(b.time)+' s　体力 '+Math.round(b.me.stamina)+'　气 '+Math.round(b.me.charge),meter:clamp(b.me.hp/100),
   body:b.noticeTime>0?b.flash:'J 冲拳　K 侧踢　Shift 闪身　E 推掌　R 返回',
   prompt:q?'Space  格挡　'+q.text+'  '+q.left.toFixed(2)+'s':b.intro>0?'':'Space  格挡'}
 }
}

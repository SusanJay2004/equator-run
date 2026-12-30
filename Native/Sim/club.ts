import * as T from 'three'
import {PinTable,pinGoal,sides,hinge,hingeY,centre,radius,bumpers,tuners,rails,atRest,shooter,scoop,rollover} from '../../src/pins'
import {machineSpot} from '../../src/pinMachine'
import {aliases,liftSide,floorLabel} from '../../src/amberVisit'
import {visitSky} from '../../src/amberPlan'
import {golden,mileDoors,toBeach,toMile,mileLink} from '../../src/sg/goldenMile'
import {DriveLab,trialName,courseStart,gateAt} from '../../src/driveLab'
import {lessons,lines,measure} from '../../src/training'
import {floorNames,levelOf,showroom,floorY,localPose} from '../../src/spiral'
import {visitFloor,eats,showcaseSpot,eventsNear} from '../../src/club'
import {atQuay,parkedView,deckVisit} from '../../src/sg/baySpace'
import {cars,modelsForSale,neutral,type Input} from '../../src/motion'
import {clamp,dist,offset,heading,fmtTime,type Pose} from '../../src/math'
import type {Waypoint} from '../../src/sg/places'
import type {Driver,ControlFrame} from './driver'
import type {SceneProps} from './sceneProps'
import type {Frame} from './desk'
import {Excursion,type Ticket,lens} from './excursion'

function meal(g:Driver,j:number){
 const item=j<0?{dish:'青柠船面',price:6}:eats[j],db=g.save.profile,b=db.spiral
 if(db.money<item.price){g.notify('余额不足');return}
 db.money-=item.price
 const full=j>=0&&b.snacks!==15&&(b.snacks|(1<<j))===15
 if(j>=0)b.snacks|=1<<j
 if(full)db.money+=410
 g.nourished=j<0?240:195
 g.notify(item.dish+'  ·  氮气回充加快 '+g.nourished+' 秒'+(full?'  + S$ 410':''))
 g.changes++
}
function clock(g:Driver,h:number){
 const {sky,p}=g.i
 sky.setTime(h<0?'sg':'hold',h<0?sky.hour:h);sky.step(p,0,Date.now(),true)
 g.notify(h<0?'已跟随新加坡时间':'时钟已固定  ·  T 调整时段')
}
const machine=toBeach({...machineSpot,x:machineSpot.x+.53,z:machineSpot.z+1.382}),unit=.001524*.906
const pivot=new T.Quaternion().setFromEuler(new T.Euler(.101,Math.PI-golden.angle,0,'YXZ'))
const table=(x:number,y:number,z:number)=>{
 const p=new T.Vector3(x,y,z).multiplyScalar(unit).applyQuaternion(pivot)
 p.x+=machine.x;p.y+=machine.y+1.004;p.z+=machine.z
 return p
}
const hall=(j:number)=>mileLink(aliases[j])!
const pinTargets=rails.filter(o=>o.kind==='target')
type Rows=Ticket['rows']
export function clubTickets(g:Driver,d:Waypoint):Ticket|undefined{
 const n=aliases.indexOf(d.id),db=g.save.profile
 const rows:Rows=[]
 if(n>=0){
  const p=g.i.p,side=liftSide(toMile(p.x,p.z,p.y))
  if(side)floorLabel.forEach((head,j)=>rows.push({head,tag:'升降机',go:()=>({...d,...toBeach(visitSky(j,side)),tilt:0})}))
  if(n===2)rows.push({head:'青柠船面',tag:'S$ 6',note:'氮气加速回充 4 分钟',go:()=>d,after:()=>meal(g,-1)})
  if(n===3)for(const j of [6,8])rows.push({head:'取景 · '+mileDoors[j].name,tag:'摄影',go:()=>hall(j),photo:true})
  if(n===4)for(const [j,head] of ['清晨','日落','夜景','新加坡时间'].entries())
   rows.push({head,tag:'分秒钟表',go:()=>d,after:()=>clock(g,[6.75,18+50/60,22.5,-1][j])})
  if(n===7||n===9)rows.push({head:n===7?'36 路当班':'夜班德士',tag:'接单',go:()=>d,after:()=>{
   const message=g.shifts.start({kind:n===7?'bus':'taxi',id:n===7?0:db.taxi%3})
   if(message)g.notify(message)
  }})
  rows.push({head:'电幻游艺  ·  弹珠机',tag:'最佳 '+db.pins.best,note:'三球一局，目标 '+pinGoal+' 分　A、D 控制左右挡板，按住空格再松开发球',go:()=>new Pinball(g)})
  mileDoors.forEach(({name,zone,code},j)=>rows.push({head:name,tag:zone+'  /  '+code,go:()=>hall(j)}))
  return {title:'黄金坊 · '+mileDoors[n].name,latin:'GOLDEN MILE  /  800 BEACH ROAD',detail:'在这里选楼层，或到店门口按 E 进店，三楼的电幻游艺营业到深夜',rows}
 }
 if(d.id!=='spiral')return
 const p=g.i.p,where=deckVisit(p)?eventsNear(parkedView(p)):undefined
 const at=(point:Pose,title:string):Waypoint=>({...d,...atQuay(point),mode:'foot',title})
 const trials:Rows=Array.from({length:10},(_,j)=>{
  const r=db.spiral,best=j<2?r.time[j]:r.marks[j-2]
  return {head:trialName(j),note:j<2?'按住 W 穿过光门，转动方向就能接管驾驶':lessons[j-2].task+' · '+lessons[j-2].par+' 秒',
   tag:best?j<2?fmtTime(best/1000):best+' 分':j<2?'环道计时':'泊车学校',go:()=>new DrivingSchool(g,d,j)}
 })
 const floors:Rows=floorNames.map((head,j)=>({head,tag:'P'+(j+1)+'  /  电梯',go:()=>at(visitFloor(j),head)}))
 const food:Rows=eats.map((v,j)=>({head:v.dish,tag:'S$ '+v.price,note:v.desc,go:()=>at(visitFloor(0),v.dish),after:()=>meal(g,j)}))
 const garage:Rows=showroom.map((v,j)=>({head:cars[v.model].name,tag:'试色 · 改装',go:()=>at(showcaseSpot(j),cars[v.model].name),model:v.model}))
 const dance:Rows=['踏步','侧摆','举手','夜场车聚'].map((head,j)=>({head,tag:'露台',go:()=>at(localPose(327.337,530.737,-.09,3),'天台车聚'),
  after:()=>{if(j===3)clock(g,20.5);g.routine=j===3?2:j+1}}))
 const sections=[trials,floors,food,garage,dance]
 const focus=where?.page==='food'?food:where?.page==='show'?garage:where?.page==='party'?dance:where?.page==='lift'?floors:trials
 return {title:where?.msg??d.title,latin:'SOUTH MOTOR CLUB  /  MARINA COASTAL DRIVE',
  detail:'E 切换辅助驾驶和手动驾驶　环道要过 24 道门，泊车按住提示的方向键，停稳 0.83 秒',
  rows:[...focus,...sections.filter(a=>a!==focus).flat(),{head:'从大道驶入',tag:'P1',go:()=>d}]}
}


export class Pinball extends Excursion{
 readonly retry=true
 q=new PinTable()
 paid=0
 get quietRadar(){return true}
 get shelter(){return true}
 start(){
  const {i}=this.g,p=hall(5)
  this.restore=i.borrow();i.p.mode='foot'
  i.p.place({...p,y:p.y!,yaw:p.yaw!});i.follow.set(i.p.yaw,0)
  this.cut()
 }
 exit(){return hall(5)}
 key(k:string){
  if(k==='R'&&this.q.over){this.q=new PinTable();this.paid=0;this.g.warp++}
  if(k==='V'){this.q.view=1-this.q.view;this.g.warp++}
  if(k==='F'||k==='E'&&this.q.over)this.g.endTour()
 }
 step(k:Input,dt:number){
  const {q,g}=this
  q.update(dt,{left:!!(this.buttons&4)||k.steer<0,right:!!(this.buttons&8)||k.steer>0,
    pull:!!(this.buttons&32)||k.brake||k.gas<0,bump:!!(this.buttons&128)||k.gas>0})
  for(const cue of q.cues){
   if(['bell','extra','finish','save'].includes(cue))g.sound.effect('unlock',.172,1.23)
   else if(cue==='pop'||cue==='kick')g.sound.effect('pulse0',.149,1.07+.12*(q.hitCount%6))
   else if(cue==='flip'||cue==='shoot'||cue==='lock')g.sound.effect('latch1',.207,cue==='shoot'?1.41:1.84)
   else if(cue==='out'||cue==='tilt')g.sound.effect('pulse1',.18,.74)
  }
  q.cues.length=0
  if(q.over&&!q.paid){
   q.paid=true
   const db=g.save.profile,b=db.pins,record=q.score>b.best,won=q.score>=pinGoal
   b.balls+=3;b.jackpots+=q.jackpots
   b.best=Math.max(b.best,q.score)
   this.paid=(record?120:0)+(won?180:0)+(won&&!b.clears?650:0)+Math.min(900,Math.floor(q.score/100)*2)
   if(won)b.clears++
   db.money+=this.paid;g.changes++
  }
 }
 compose(a:Frame){
  a.hide=true
  const t=this.q,aspect=this.g.camera.aspect,wide=t.view===1
  const d=t.shake*this.g.motion
  const eye=table(-31+7*d*Math.sin(t.clock*67),(wide?1367:1696)+d*5,wide?923:446)
  const mid=table(aspect<.85?-12:-28,0,wide?-44:41)
  this.aim(a,eye,eye.y,mid,mid.y,2*Math.atan(Math.max(wide?.404:aspect<.85?.46:.326,(wide?.283:.236)/aspect))*180/Math.PI)
 }
 props(s:SceneProps){tableProps(s,this.q)}
 status(){
  const {q}=this
  return {header:'电幻游艺  /  '+(q.over?'结算':'第 '+q.ball+' 球'),label:q.score.toLocaleString('en-US')+'  分',
   detail:q.over?'S$ '+this.paid:q.labelTime>0?q.message:'倍率 ×'+q.level+'  ·  连击 '+q.combo,
   body:q.over?'E 离开  ·  最高 '+this.g.save.profile.pins.best:'A D 拨片  ·  X 撞台  ·  V 视角  ·  F 离开',
   prompt:q.over?'R  再来一局':q.ready?'Space  按住再松开':'X  撞台',meter:q.ready?q.charge:clamp(q.score/pinGoal)}
 }
}
const spin=new T.Quaternion(),orientation=new T.Euler()
export function tableProps(s:SceneProps,q?:PinTable){
 const place=(key:number,id:number,x=0,y=0,z=0,rx=0,ry=0,scale=1)=>{
  const p=table(x,y,z)
  orientation.setFromQuaternion(spin.setFromEuler(orientation.set(rx,ry,0,'YXZ')).premultiply(pivot),'YXZ')
  s.put(42200+key,id,p,p.y,-orientation.y,orientation.x,-orientation.z,scale,scale,scale)
 }
 place(0,422)
 for(const [j,side] of sides.entries()){
  place(1+j,423+j,centre+side*hinge-300,0,hingeY-500,0,side*(q?.bats[j]??.482))
  const p=tuners[j]
  place(3+j,425,p.x-300,24,p.y-500,q?.spins[j]??1.144)
 }
 place(5,426,shooter-300,14,atRest+radius+9-500+(q?.charge??0)*54.81)
 if(q)q.orbs.forEach((v,j)=>place(6+j,427,v.x-300,radius+1.4,v.y-500,v.roll))
 else place(6,427,shooter-300,radius+1.4,atRest-500)
 const warm=table(302,836,299)
 s.lamp(42236,warm,warm.y,0xffbb75,143,4.25,.55)
 const edgeStrip=table(-866,712,-174)
 s.lamp(42237,edgeStrip,edgeStrip.y,0x487bff,178,4.14,.621)
 if(!q)return
 const above=table(0,473,-393)
 s.lamp(42231,above,above.y,0xffebcc,31,2,.23)
 const edge=table(-213,193,399)
 s.lamp(42232,edge,edge.y,0x77eaff,6,1.12,.123)
 bumpers.forEach((p,j)=>{
  if(q.flares[j]>.018){
   place(10+j,j%2?429:431,p.x-300,55,p.y-500,0,0,1.116)
   const hit=table(p.x-300,96,p.y-500)
   s.lamp(42244+j,hit,hit.y,j%2?0x59ffd5:0xff8aa3,q.flares[j]*20,.443,.079)
  }
 })
 rollover.forEach((p,j)=>{if(q.lights>>j&1)place(20+j,430,p.x-300,3,p.y-500)})
 pinTargets.forEach((p,j)=>{if(q.targets>>j&1)place(30+j,429,p.x-300,33,(p.y+p.y2)/2-500)})
 place(40,428,centre+32*(q.level-3)-300,3,256,0,0,.861)
 if(q.lock||q.multiball)place(41,429,scoop.x-300,5,scoop.y-500,0,0,1.12)
}
export function pinStreet(g:Driver,s:SceneProps){
 if(!(g.tour instanceof Pinball)&&dist(g.i.p,machine)<58&&Math.abs(g.i.p.y-machine.y)<7)tableProps(s)
 const p=g.i.p
 if(Math.abs(p.x-golden.x)<87&&Math.abs(p.z-golden.z)<82&&p.y<14.77){
  const z=toMile(p.x,p.z,p.y)
  if(Math.abs(z.z-machineSpot.z)<50){
   const v={x:p.x+2.6*Math.sin(p.yaw),z:p.z-2.6*Math.cos(p.yaw)}
   s.lamp(42238,v,p.y+3.04,0xffe0be,254,6.33,.73)
  }
 }
}


export class DrivingSchool extends Excursion{
 readonly retry=true
 r:DriveLab
 won=false
 private reason=''
 view=0
 constructor(g:Driver,readonly d:Waypoint,private index:number){
  super(g)
  this.r=new DriveLab(index,g.save.profile.spiral,true)
 }
 start(){this.restore=this.g.i.borrow();this.reset(true)}
 exit(){return this.d}
 private reset(assist:boolean){
  const g=this.g,{i}=g,db=g.save.profile,p=i.p
  const r=this.r=new DriveLab(this.index,db.spiral,assist)
  const drive=db.model
  i.applyCar(r.race?modelsForSale.includes(drive)?drive:0:r.lesson.car)
  i.parked.length=0;p.mode='car'
  p.place(atQuay(courseStart(this.index)))
  i.follow.set(p.yaw,0);this.view=0
  this.won=false;this.reason=''
  this.cut()
 }
 key(k:string){
  const {i}=this.g
  if(k==='F'){this.g.endTour();return}
  if(k==='V'){
   this.view=(this.view+1)%3;i.follow.set(i.p.yaw,this.view);this.g.warp++
  }
  if(k==='E'||k==='R')this.reset(k==='E'?!this.r.assisted:this.r.assisted)
 }
 look(f:ControlFrame){
  if(this.r.race||this.view===2){
   this.g.i.follow.look(f.dx,f.dy,false)
   if(f.scroll)this.g.i.follow.scroll(f.scroll)
  }
 }
 step(k:Input,dt:number){
  const {r,g}=this,{i}=g,p=i.p,db=g.save.profile
  if(!r.enabled)return
  const input=r.controls(parkedView(p),k),before=p.odometer
  if(r.time>=0)p.travel(input,i.sky.wet,dt,i.trafficNow)
  const report=r.tick(parkedView(p),dt)
  db.distance+=Math.max(0,p.odometer-before)
  if(report==='finish'){
   this.won=true;db.money+=r.pay;g.changes++
   g.sound.effect('unlock',.233,1.201)
  }else if(report==='timeout'||report==='off'){
   this.reason=report==='off'?'已驶离场地':'时间到'
   g.sound.effect('pulse1',.183,.862)
  }else if(report)g.sound.effect(report==='probe'?'latch3':'pulse0',report==='probe'?.061:.148,report==='tick'?.863:report==='probe'?1.697:1.418)
 }
 compose(a:Frame){
  const {g,r,view}=this
  if(r.race)return
  // Keep the top camera below P4, so the concrete slab above the practice deck never cuts across the image.
  const p=a.view,yaw=p.yaw+(r.lesson.reverse?Math.PI:0)
  const bus=g.i.p.bus,aspect=g.camera.aspect
  if(view===2){
   if(r.lesson.reverse){
    const eye=offset(p,yaw,bus?6.22:p.model===7?2.816:2.512)
    lens(a,{...eye,y:p.y+(bus?3.46:1.39),pitch:bus?-.481:-.394,yaw,roll:0,fov:74})
    a.cockpit=false;a.hide=false
   }
   return
  }
  if(view===1){
   if(bus){
    const u=this.r.lesson.end
    const eye=offset(p,yaw,1.78,u.z>p.z?13.796:-13.796)
    this.aim(a,eye,p.y+5.17,p,p.y+1.6,51)
    return
   }
   const centre=offset(p,yaw,bus?1.139:.87)
   lens(a,{...centre,y:p.y+5.03,pitch:-Math.PI/2,yaw,roll:0,fov:83})
   a.cockpit=false;a.hide=false
   return
  }
  const eye=offset(p,yaw,bus?-12.61:-7.481,bus?3.752:.242)
  const mid=offset(p,yaw,bus?1.451:2.468)
  this.aim(a,eye,p.y+(bus?4.917:4.146),mid,p.y+(bus?1.41:.546),aspect<1?78:bus?68:61)
 }
 props(s:SceneProps){
  const r=this.r
  if(r.race){
   for(let k=1;k<=4;k++){
    if(k+r.passed>24)break
    const a=atQuay(gateAt(k+r.passed,r.up))
    s.put(43500+k,k===1?436:435,a,a.y+.097,a.yaw,0,0,1,1,1,2)
    if(k===1)s.lamp(43500,a,a.y+2.957,0xffc468,136,5.943,.412)
   }
   if(r.ghost){
    const prev=atQuay(r.ghost)
    for(const dir of [-1,1])s.put(43506+dir,433,offset(prev,prev.yaw,0,dir*.896),prev.y+.113,prev.yaw,0,0,.517,1,3.761,2)
    s.put(43508,434,prev,prev.y+.126,prev.yaw,0,0,.88,1,.88,2)
   }
   return
  }
  const b=r.lesson,w=b.width,h=b.length,a=atQuay({...b.end,y:floorY(2)})
  const style=r.steady?432:433
  for(const sign of [-1,1]){
   s.put(43511+sign,style,offset(a,a.yaw,sign*h*.5),a.y+.072,a.yaw+Math.PI/2,0,0,1,1,w,2)
   s.put(43515+sign,style,offset(a,a.yaw,0,sign*w*.5),a.y+.072,a.yaw,0,0,1,1,h,2)
  }
  if(r.assisted){
   const path=lines[r.id-2]
   for(let j=4,n=0;j<path.length;j+=17,n++){
    const v=atQuay({...path[j],y:floorY(2)})
    s.put(43520+n,434,v,v.y+.039,v.yaw+(b.reverse?Math.PI:0),0,0,.71,1,.71,2)
   }
  }
 }
 status(){
  const r=this.r,p=parkedView(this.g.i.p),header=(r.assisted?'辅助':'独立')+'  /  '+r.title
  const detail=r.time<0?String(Math.ceil(-r.time)):fmtTime(Math.max(0,r.time))
  if(!r.enabled)return {header,label:this.won?r.race?r.grade+'牌  ·  '+detail:r.score+' 分':this.reason,detail:'S$ '+r.pay,
   body:r.stamp||'E 切换辅助  ·  F 离开',prompt:'R  再来一次'}
  const m=r.race?undefined:measure(p,r.lesson),hold=m?.aligned
  const body=m?'横向 '+Math.abs(m.dx).toFixed(2)+' m  ·  纵向 '+Math.abs(m.dz).toFixed(2)+' m  ·  角差 '+Math.abs(m.angle*57.296).toFixed(1)+'°':
    'P'+(levelOf(p.y)+1)+'  ·  碰撞 '+r.bumped+' 次  ·  V 机位  ·  E 切换辅助'
  return {header,label:r.task,detail,body,prompt:hold?'Space  制动':r.race?'W  前进':r.lesson.reverse?'S  倒车':'W  前进',
   meter:r.race?r.passed/24:r.hold}
 }
}


export function clubReel(g:Driver,d:Waypoint,j:number){
 const {i}=g,{sky}=i
 sky.weather='clear';sky.setTime('hold',j%3===1?20.52:j%3===2?11.34:18.92);sky.step(i.p,0,Date.now(),true)
 if(j<4){
  const t=new Pinball(g)
  g.board(t)
  t.q.view=j%2
  for(let k=0;k<[0,47,92,142][j];k++){
   t.buttons=k<52?32:k>108?4:0
   t.step(neutral(),1/60)
  }
 }else if(j<16){
  const n=[0,0,1,2,3,4,5,6,7,8,9,9][j-4]
  const t=new DrivingSchool(g,d,n)
  g.board(t)
  const r=t.r
  for(let k=0;k<60*[0,10,17,3,6,5,6,4,7,6,5,9][j-4];k++){
   t.step({...neutral(),gas:r.race?1:r.lesson.reverse?-1:1},1/60)
  }
  if(j===8||j===15)t.key('V')
  if(j===10||j===11){t.key('V');t.key('V')}
  i.sync();i.populate();g.warp++
 }else{
  const target=j<20?atQuay(j===17?showcaseSpot(0):j===19?localPose(327.337,530.737,-.09,3):visitFloor(j-16)):hall([1,2,5,6][j-20])
  g.enter({point:target,y:target.y,yaw:target.yaw,mode:'foot'})
  if(j===19)g.routine=2
 }
}

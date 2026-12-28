import {fmtTime,heading,offset,dist,turn,decay,cos,sin,lerp,smooth,wrap,clamp,type Pose} from '../../src/math'
import type {Input} from '../../src/motion'
import {grade} from '../../src/aerodynamics'
import {lobbyStops,highStops,wingsuit,infinity} from '../../src/sg/skyPath'
import {acrossBay,waterFlights,freefall} from '../../src/sg/skyGlide'
import {beaches,burns,liftOff,monsoon,terraces} from '../../src/sg/airspace'
import {metres,type Waypoint} from '../../src/sg/places'
import {Excursion,lens,station,type Ticket} from './excursion'
import type {Driver,ControlFrame} from './driver'
import type {Frame} from './desk'
import type {SceneProps} from './sceneProps'
import {WindRig,animateHuman,gear} from './windRig'

export function airTickets(g:Driver,door:Waypoint):Ticket|undefined{
 const up=lobbyStops.findIndex(t=>t.id===door.id)
 const down=highStops.findIndex(t=>t.id===door.id)
 const ix=Math.max(up,down)
 const hop=(q:Waypoint,tag='电梯')=>({head:q.title,tag,note:q.en,go:()=>q})
 if(ix>=0){
  const rows=ix===0?
   [up>=0?hop(highStops[0],'207 m'):hop(lobbyStops[0],'地面'),hop(infinity,'207 m'),hop(wingsuit,'起跳台')]:
   [hop(up>=0?highStops[ix]:lobbyStops[ix],up>=0?'22 m':'地面')]
  return {title:door.title,latin:ix===0?'SANDS   /   TOWER 03':'OCBC SKYWAY',detail:'出电梯后可步行，在入口处按 E 返回。',rows}
 }
 const j=monsoon.findIndex((q,i)=>q.id===door.id||terraces[i].id===door.id)
 if(j>=0){
  const out=station(monsoon[j].id)!
  return {title:monsoon[j].name,latin:'SENTOSA    /    '+monsoon[j].en.toUpperCase(),
   detail:monsoon[j].tip,rows:[
    ...['教练领航','自主穿环','自由飞行'].map((head,k)=>({head,tag:k===2?'海岸线':beaches[j],go:()=>new Monsoon(g,j,k)})),
    door.id===out.id?hop(terraces[j]):hop(out,'地面')
   ]}
 }
 if(door.id!=='wing')return
 return {title:'翼装滑翔',latin:'SKYPARK   /   BASE',detail:'W 俯冲    S 抬头    空格开伞或拉平    V 视角    R 重飞    Esc 退出',
  rows:[...waterFlights.map((v,id)=>({head:v.name,tag:'目标 '+v.need+' 环',note:v.title+'     最高 '+g.save.profile.glides[id]+' 分',go:()=>new BayFall(g,id)})),
   hop(infinity,'步行'),hop(lobbyStops[0],'地面')]}
}

abstract class Descent extends Excursion{
 override readonly retry=true
 readonly rig:WindRig
 protected yaw=0
 protected tilt=0
 protected cutView=true
 constructor(g:Driver,readonly id:number){super(g);this.rig=new WindRig(id)}
 start(){
  this.restore=this.g.i.borrow()
  this.restart()
 }
 protected restart(){
  this.g.i.p.mode='foot'
  this.g.i.p.place(this.point())
  this.cutView=true
  this.cut()
 }
 protected abstract point():Pose
 protected move(air:boolean){
  const u=this.point(),p=this.g.i.p
  p.x=u.x;p.y=u.y;p.z=u.z;p.yaw=u.yaw;p.air=air
 }
 override props(s:SceneProps){this.rig.props(s)}
 override leave(){
  this.g.resolve().stand()
  super.leave()
 }
}

export class BayFall extends Descent{
 flight=freefall(this.id)
 private countdown=3
 private held=true
 private end=0
 done=false
 protected point(){
  const {p}=this.flight
  return {...acrossBay(p),y:p.y,yaw:p.yaw+Math.PI*.5}
 }
 key(k:string){
  const {f}=this.flight
  if(k==='V'){f.firstPerson=!f.firstPerson;this.cutView=true;this.g.warp++}
  if(k==='E'&&this.done){this.g.endTour();return}
  if(k==='E')f.action()
  if(k==='R'){
   this.flight=freefall(this.id);this.countdown=3;this.held=true;this.end=0;this.done=false
   this.restart()
  }
 }
 step(input:Input,dt:number){
  const {p,f}=this.flight
  if(this.done){this.end+=dt;return}
  if(this.countdown>0){
   this.countdown=input.gas>.32?0:Math.max(0,this.countdown-dt)
   this.held=!!input.jump
   return
  }
  const action=f.update(p,{...input,jump:!!input.jump&&!this.held},dt)
  this.held=!!input.jump
  if(action==='out'||action==='landed'){
   p.y=Math.max(p.y,f.plan.target.y)
   this.done=true
   if(f.win){
    const db=this.g.save.profile
    db.money+=f.payout
    db.glides[this.id]=Math.max(db.glides[this.id],f.score)
    this.g.changes++
   }
  }else if(action==='bull'||action==='ring')this.g.notify(action==='bull'?'命中靶心':'穿环成功',.81)
  this.move(!this.done)
 }
 compose(a:Frame,dt:number){
  const {p,f}=this.flight,t=f.time,at=this.point()
  const settle=smooth(0,1.24,this.end)
  const chute=smooth(.039,.992,f.inflate)
  const fly=smooth(.16,.949,t)*(1-settle)
  const open=chute*(1-smooth(.11,1,settle))
  const m=this.g.resolve(),helmet=f.firstPerson
  this.rig.fall(m,{...at,y:p.y+.051+.049*fly*sin(t*1.823)},at.yaw,f,settle)
  animateHuman(m,a)
  a.hide=helmet
  const adjust=f.final?Math.atan2(p.y-f.plan.target.y,dist(p,f.plan.target)+1.31):0
  const yaw=at.yaw+(helmet?0:clamp(wrap(heading(p,f.current)-p.yaw),-.471,.471)*.33)
  let pitch=lerp(.202,.146-p.pitch*.727,fly)
  if(f.final)pitch=lerp(pitch,clamp(adjust+.121,.194,.83),.169+chute*.711)
  this.yaw=this.cutView?yaw:turn(this.yaw,yaw,helmet?21:11,dt)
  this.tilt=this.cutView?pitch:decay(this.tilt,pitch,5.86,dt)
  this.cutView=false
  const vertical=clamp((1.26-this.g.camera.aspect)*1.12)
  const focus=helmet?lerp(1.645,1.18,fly*(1-chute)):lerp(1.194,1.412+1.863*chute,fly)
  const arm=helmet?0:(4.431+fly*(.407+8.417*open)+vertical*(3.415+open*6.44))
  const eye=offset(at,this.yaw,helmet?.213+fly*.864:-arm*cos(this.tilt))
  const y=p.y+focus+arm*sin(this.tilt)
  lens(a,{...eye,y:t<.675&&eye.x>997?Math.max(208.136,y):y,yaw:this.yaw,pitch:-this.tilt,
   roll:this.g.motion*f.bank*(helmet?.256:.101),fov:(helmet?83:57.89)+vertical*13+fly*(helmet?6:9)})
 }
 override props(s:SceneProps){
  super.props(s)
  const {f}=this.flight,q=f.plan.target
  s.put(820,gear.mat,acrossBay(q),q.y-.092,0,0,0,q.r,1,q.r)
  if(this.done)return
  for(let i=f.index;i<=f.index+4&&i<f.plan.gates.length;i++){
   const b=f.plan.gates[i],here=i===f.index
   s.put(821+i,gear.mark+Number(here),acrossBay(b),b.y,-Math.PI*.5,0,here?.256*f.time:0,b.r,b.r,b.r,1)
  }
 }
 status(){
  const {p,f}=this.flight
  const detail=Math.round(p.y)+' m     '+Math.round(p.speed*3.6)+' km/h     '+fmtTime(f.time)
  const help=this.countdown?'W 立即起跳     V 视角':f.instruction(p)
  return {header:'SKYPARK   /   '+f.plan.name,label:this.done?f.message:this.countdown?'出发    '+Math.ceil(this.countdown):
   (f.final?'水上浮台':'目标    第 '+(f.index+1)+' 环')+'    '+metres(dist(p,f.current)),
   detail:this.done?f.hits+' 环     '+f.score+' 分     S$ '+f.payout:detail,meter:f.index/f.plan.gates.length,
   body:this.done?'R 重飞     Esc 返回':help,prompt:this.done?'结束':f.used?'':f.ready?'开伞':f.opened?'拉平':''}
 }
 exit(){return wingsuit}
}


export class Monsoon extends Descent{
 flight:ReturnType<typeof liftOff>
 private stay=false
 private sway=0
 constructor(g:Driver,id:number,private kind:number){
  super(g,id)
  this.flight=liftOff(g.i.pavement,id,kind!==0,kind===2)
 }
 protected point(){return this.flight.body}
 key(k:string){
  const f=this.flight.game
  if(k==='V'){f.view=(f.view+1)%3;f.orbit=0;this.cutView=true;this.g.warp++}
  if(k==='E'){
   if(f.finished){this.stay=f.win;this.g.endTour();return}
   f.switchMode()
  }
  if(k==='R'){
   this.stay=false;this.sway=0
   this.flight=liftOff(this.g.i.pavement,this.id,this.kind!==0,this.kind===2)
   this.restart()
  }
 }
 override look({dx,dy}:ControlFrame){
  if(!dx&&!dy)return
  const {game:f}=this.flight
  f.orbit=5.8;f.angle=wrap(f.angle+dx);f.tilt=clamp(f.tilt-dy,-1.19,1.532)
 }
 step(input:Input,dt:number){
  const {game:f,body}=this.flight,db=this.g.save.profile
  const old=f.travel
  const v=f.update(this.g.i.pavement,body,input,dt)
  db.distance+=f.travel-old
  if(v==='land'){
   db.money+=f.settle(db.skies[this.id])
   this.g.changes++
  }
  this.move(f.go&&!f.finished)
 }
 compose(a:Frame,dt:number){
  const {body:p,game:f}=this.flight,helmet=f.view===1
  const m=this.g.resolve()
  this.rig.sail(m,p,f,this.g.i.clock)
  animateHuman(m,a);a.hide=helmet
  const side=f.view===2,orbit=f.orbit>0
  this.sway=decay(this.sway,f.roll*.911,3.69,dt)
  const speed=clamp((f.speed-12)/18)
  const course=f.free||!f.go||f.finished?p.yaw:p.yaw+clamp(wrap(heading(p,f.target)-p.yaw),-.41,.41)*.34
  const yaw=orbit?f.angle:side?p.yaw+1.216+.443*sin(.31*f.time):helmet?p.yaw:course
  const pitch=orbit?f.tilt:side?.096+.193*sin(f.time*.274+.77):helmet?.064-p.pitch*.776:
   f.go?.191-clamp(p.pitch,-.491,.284)*.548:.141
  this.yaw=this.cutView?yaw:turn(this.yaw,yaw,orbit?19:helmet?19:side?3.7:8.1,dt)
  this.tilt=this.cutView?pitch:decay(this.tilt,pitch,orbit?17:5.34,dt)
  this.cutView=false
  if(!orbit){f.angle=this.yaw;f.tilt=this.tilt}
  const slim=clamp((1.26-this.g.camera.aspect)*1.34)
  const arm=helmet?0:(side?18.51:11.643)+slim*9.15+speed*1.198
  const focus=helmet?1.64:3.889
  const eye=offset(p,this.yaw,-arm*cos(this.tilt))
  let h=p.y+focus+arm*sin(this.tilt)
  if(!helmet)h=Math.max(h,this.g.i.pavement.at(eye.x,eye.z)+1.89)
  const look=offset(p,this.yaw,helmet?12:0)
  this.aim(a,eye,h,look,p.y+focus-(helmet?12*Math.tan(this.tilt):.327),(side?48:helmet?84:59)+speed*6.53+slim*14,
    -this.sway*(helmet?.429:side?.077:.107)*this.g.motion)
 }
 override props(s:SceneProps){
  super.props(s)
  const {body:p,game:f}=this.flight
  if(f.finished)return
  if(!f.free){
   s.put(820,gear.signal+this.id,{x:0,z:0},0,0,0,0,1,1,1,1)
   for(let j=f.index;j<=f.index+4&&j<f.gates.length;j++){
    const q=f.gates[j],current=j===f.index
    const code=gear.mark+2*Number(!!q.up)+Number(current)
    s.put(821+j,code,q,q.y,q.yaw,0,q.up||!current?0:-.231*f.time,q.r,q.r,q.r,1)
   }
  }
  for(let i=0;i<f.thermal.length+(f.free?burns.length:0);i++){
   const q=f.thermal[i],v=burns[i-f.thermal.length]
   const b=q?offset(q,q.yaw,10):{x:v[0],z:v[1]}
   if(dist(p,b)>(f.free?501:329))continue
   const r=(q?q.r:18)*.774
   s.put(852+i,gear.stream,b,(q?q.y+14:109)+2.41*sin(f.time*1.28+i*.45),f.time*.689-i*.31,0,0,r,q?41:103,r,1)
  }
 }
 status(){
  const {game:f,body:p}=this.flight
  return {header:'季风   /   '+monsoon[this.id].name,
   label:f.finished?f.win?(f.free?'平稳着陆':grade(f.score)+'    '+f.score+' 分'):f.error:
    !f.go?'W 起飞     V 视角':f.combo||(f.free?'自由飞行':(f.pilot?'领航中':'自主穿环')+'    '+f.all+' / '+f.gates.length),
   detail:f.finished?(f.win?'S$ '+f.pay+'     ':'')+metres(f.travel)+'    '+fmtTime(f.time):
    Math.round(f.height)+' m     '+Math.round(p.speed*3.6)+' km/h     '+fmtTime(f.time),meter:f.energy/100,
   body:f.finished?'R 重飞     Esc 返回':'A D 转向    S 抬翼    Shift 加速    空格刹翼    R 重飞',
   prompt:f.finished?f.win?'留在海边':'结束':f.free?'':f.pilot?'转为自主飞行':'开启领航'}
 }
 exit():Waypoint{
  const p=this.flight.body
  return this.stay?{x:p.x,z:p.z,yaw:p.yaw,mode:'foot',title:'海岸',en:'Sentosa',id:'shore',group:'海岛'}:terraces[this.id]
 }
}

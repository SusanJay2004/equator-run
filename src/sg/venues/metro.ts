import {arrival,coachDoor,direction,goesFrom,headway,platformBounds,railNames,RailTrip,railViews,trackHeight,platformHeight} from '../../rail'
import {clamp,cos,dist,offset,sin,turn,wrap} from '../../math'
import type {Input} from '../../motion'
import {axleFrame,cabinLens} from '../expressFleet'
import {serviceList,stops,trainDoors,trainOrder} from '../expressLine'
import type {Interior} from './stage'
import type {Session} from '../client/main'
import {el,fill,ink,toast,visible} from '../client/dom'
import {entry,primary,slim,sub} from '../client/ui'
import {landing} from '../places'
import type {Exposure} from '../follow'

const deck=platformHeight-trackHeight
export const transitButton=(c:string,title:string,id='')=>'<button data-cmd="mrt-control|Key'+c+'"><kbd>'+c+'</kbd><span'+(id?' id="'+id+'"':'')+'>'+title+'</span></button>'
const key=transitButton
export class MetroVisit implements Interior{
 readonly id='train'
 ride:RailTrip
 time:number
 private list=false
 private hidden=false
 private restore:()=>void
 private x=0;private z=0
 private look=0;private tilt=0
 private lastKey=''
 private capture=false
 private finger=false
 get yaw(){return this.ride.aboard?this.a.point.yaw+this.ride.look:this.look}
 get fleet(){return this.a.r.v.express}
 constructor(readonly a:Session,spot:string,street:boolean){
  this.time=a.i.clock
  this.restore=a.i.borrow()
  const id=trainOrder.find(v=>trainDoors[v].spot.id===spot)??0
  this.ride=new RailTrip(id,direction(id),this.time,serviceList)
  if(street||spot==='train'||spot==='mrt')this.choose()
  else this.platform(this.ride)
 }
 private choose(){
  this.list=true
  const from=this.ride.id
  const group=(j:number)=>sub(railNames[j]+'  /  '+(j?'COAST':'EQUATOR')+' EXPRESS')+
   trainOrder.filter(i=>stops[i].line===j).map(i=>{
    const s=stops[i]
    return entry('mrt-stop|'+i,'train',s.name,s.english,i===from?'本站':s.code,i===from)
   }).join('')
  fill('lobby','<article class="drawer"><header><small class="overline">MRT　 /　 2070</small><h2>'+stops[from].name+'站</h2></header>'+
   '<div class="sheet" data-wheel><p>选择车站直达站台，或从本站乘坐高架列车。两条线路为 2070 年构想。</p>'+group(0)+group(1)+'</div>'+
   '<footer class="opposite">'+slim('mrt-leave','返回街面','back')+primary('mrt-stop|'+from,'进站','train')+'</footer></article>')
  visible('lobby',true)
 }
 private platform(r:RailTrip){
  const {i,r:runtime}=this.a
  this.list=false;visible('lobby',false)
  this.fleet.trip=this.ride=r
  const b=stops[r.id],s=trainDoors[r.id]
  const sign=Math.sign(s.dx)
  this.x=sign*16.61;this.z=-r.dir*7.11
  this.look=b.angle-sign*1.57-sign*r.dir*.36
  this.tilt=.101;this.hidden=false
  const p=i.p
  p.mode='foot'
  p.place({...offset(b,b.angle+Math.PI/2,this.x,this.z),yaw:this.look,y:b.y+deck})
  this.fleet.clock=this.time
  this.a.controls.clear()
  i.sync()
  runtime.d.invalidate()
  this.lastKey=''
  this.info()
 }
 private info(){
  const r=this.ride,t=r.train,aboard=r.aboard,touch=this.a.touch
  const keyId=[aboard,touch,r.id,r.dir,r.waiting,r.view,r.request,t.stop>=0,t.next].join(':')
  if(this.lastKey!==keyId){
   this.lastKey=keyId
   const p=stops[r.id],station=stops[aboard?t.stop>=0?t.stop:t.next:r.id]??p
   this.finger=touch
   const from=r.service.order.indexOf(r.id)
   const buttons=key('E','','mrt-action')+(aboard?key('V',railViews[r.view]):goesFrom(r.id,r.dir===1?-1:1)?key('F','换站台'):'')+
    key('X',aboard?'快进到站':'跳过等待')+key('R','出站')
   const rail=r.service.order.map((v,j)=>'<i class="'+(v===station.id?'now':j<=from?'past':'')+'"><b></b>'+stops[v].name+'</i>').join('')
   el('mrt-ui').className=(touch?'hand ':'')+(aboard?'boarding ':'')+(p.line?'coast':'')
   fill('mrt-ui','<section><header><small>'+station.code+'　/　'+(aboard?t.stop>=0?'到站':'下一站':railNames[p.line])+'</small><span id="mrt-speed"></span></header>'+
    '<strong>'+station.name+'</strong><em>'+station.english+'</em>'+
    '<div id="mrt-rail">'+rail+'</div><div id="mrt-next"></div></section>'+
    '<nav>'+key('P','拍照')+key('H','隐藏')+'</nav>'+
    (!aboard&&touch?'<div class="move" data-hold="move"><i></i></div>':'')+
    '<footer>'+buttons+'</footer>')
  }
  visible('mrt-ui',!this.hidden)
  if(this.hidden)return
  const target=stops[t.next]
  const ending=t.stop===r.id&&t.holding>4.93
  ink('mrt-speed',aboard?Math.round(t.speed*3.6)+' km/h':ending?'即将关门':r.waitingTime)
  ink('mrt-action',aboard&&t.stop>=0&&coachDoor(t,t.stop)?'下车':r.prompt)
  ink('mrt-next',!aboard?r.label+(r.waiting?'　·　自动上车':'　·　站台'):(t.stop>=0?'开往'+target?.name+'　·　'+(t.holding>5.5?'即将关门':'停靠中'):
   r.label+'　·　约 '+Math.ceil(t.eta)+' 秒')+(r.request?'　已预约':''))
 }
 private move(dt:number,k:Input){
  const p=this.a.point,r=this.ride,b=stops[r.id]
  const force=Math.hypot(k.steer,k.gas)
  const yaw=this.look+Math.atan2(k.steer,k.gas)
  const inc=(k.boost?4.37:2.16)*Math.min(1,force)*dt
  const local={x:r.station.cx+this.x+sin(yaw-b.angle)*inc,z:r.station.cz+this.z-cos(yaw-b.angle)*inc}
  platformBounds(local,r.id,r.dir)
  const old={x:this.x,z:this.z}
  this.x=local.x-r.station.cx;this.z=local.z-r.station.cz
  const moved=dist(old,{x:this.x,z:this.z})
  p.stride=p.speed=moved/dt
  p.step+=moved*3.81
  if(force>.06)p.yaw=turn(p.yaw,yaw,17,dt)
  Object.assign(p,offset(b,b.angle+Math.PI/2,this.x,this.z))
 }
 private update(){
  const r=this.ride
  const event=r.update(this.time)
  this.fleet.clock=this.time
  if(event==='terminal'||event==='alight'){this.alight();return}
  if(event==='board'||event==='arrive'){
   this.a.r.d.invalidate()
   this.a.controls.clear()
  }
  if(r.aboard){
   const p=this.a.point,f=axleFrame(r.train,0)
   p.x=f.x;p.y=f.y+deck;p.z=f.z;p.yaw=f.yaw;p.stride=p.speed=0
  }
 }
 private alight(){
  this.platform(this.ride.alight(this.time))
  toast(stops[this.ride.id].name+'　/　'+stops[this.ride.id].english)
 }
 tick(k:Input,dt:number){
  if(this.list)return
  this.time+=dt
  this.update()
  if(!this.ride.aboard)this.move(dt,k)
 }
 private platformView():Exposure{
  const p=this.a.point,b=stops[this.ride.id]
  const d=this.look-b.angle,side=-this.ride.dir
  const c=offset({x:this.x,z:this.z},d,-2.961,.251)
  const z=clamp(c.z*side,4.04,9.063)*side
  const eye=offset(b,b.angle+Math.PI/2,clamp(c.x,-33.62,33.62),z)
  const height=p.y+1.81+2.955*sin(this.tilt)
  return {...eye,y:height,yaw:this.look,pitch:-this.tilt-.079,roll:0,fov:this.a.r.d.camera.aspect<.92?77:68}
 }
 draw(dt:number){
  const a=this.a,r=this.ride
  if(this.list){a.r.render(dt,{steady:true});return}
  const pose=r.aboard?cabinLens(r,this.time,a.r.d.camera.aspect):this.platformView()
  a.r.render(dt,{steady:true,pose,hide:r.aboard})
  this.info()
  if(this.capture){
   this.capture=false
   const link=document.createElement('a')
   link.href=a.r.d.r.domElement.toDataURL('image/png')
   link.download='Equator-2070-'+stops[r.id].code+'-'+Date.now()+'.png'
   link.click()
  }
 }
 drag(x:number,y:number){
  if(this.list)return
  const r=this.ride
  if(r.aboard){
   r.look=wrap(r.look+x*.00367)
   r.tilt=clamp(r.tilt+y*.00339,-.878,.93)
  }else{
   this.look=wrap(this.look+x*.00357)
   this.tilt=clamp(this.tilt+y*.00339,-.611,.73)
  }
 }
 command(id:string){
  if(id.startsWith('mrt-control|')){this.key(id.split('|')[1]);return}
  if(id==='mrt-leave')this.a.rooms.exit()
  if(id.startsWith('mrt-stop|')&&this.list){
   const i=Number(id.split('|')[1])
   if(stops[i])this.platform(new RailTrip(i,direction(i),this.time,serviceList))
  }
 }
 key(k:string){
  const r=this.ride
  if(this.list){
   if(k==='Escape'||k==='KeyR'){this.a.rooms.exit();return}
   if(k==='Enter'||k==='Space'||k==='KeyE'){
    const b=document.activeElement
    if(b instanceof HTMLButtonElement&&el('lobby').contains(b))b.click()
    else this.platform(r)
   }
   return
  }
  if(k==='KeyH'){this.hidden=this.a.touch?false:!this.hidden;this.info();return}
  if(this.hidden&&(this.finger||k==='Escape')){this.hidden=false;this.info();return}
  if(k==='Escape'||k==='KeyR'||k==='Tab'){this.a.rooms.exit();return}
  if(k==='KeyP')this.capture=true
  if(!r.aboard){
   if(k==='KeyF'){
    const d=r.dir===1?-1:1
    if(goesFrom(r.id,d))this.platform(new RailTrip(r.id,d,this.time,serviceList))
    else toast('这里是终点站，只有一个出发方向')
   }else if(k==='KeyE'){r.waiting=!r.waiting;this.update()}
   else if(k==='KeyX'){
    // Leave enough of the dwell window to react. In the last seconds of
    // an open door skip to the next opening instead of the closing frame.
    this.time+=r.wait<=.1&&r.train.holding>3.2?headway-r.train.holding+1.14:r.wait+.04
    this.update()
   }
  }else if(k==='KeyV'){
   r.look=r.tilt=0;r.view=(r.view+1)%4
   this.a.r.d.invalidate()
  }else if(k==='KeyE'){
   if(r.train.stop>=0&&coachDoor(r.train,r.train.stop))this.alight()
   else r.request=!r.request
  }else if(k==='KeyX'&&r.train.next>=0){
   this.time=arrival(r.service,r.run!,r.train.next)+1.13
   this.update()
   this.a.i.traffic.clear();this.a.i.crowd.clear()
   this.a.i.sync()
  }
  this.info()
 }
 close(){
  visible('mrt-ui',false);fill('mrt-ui','')
  visible('lobby',false);fill('lobby','')
  this.fleet.trip=undefined;this.fleet.clock=undefined
  const t=trainDoors[this.ride.id].spot,i=this.a.i
  this.restore()
  const v=landing(t)
  if(!this.list){
   this.a.r.v.prepare(t)
   const landing=i.access.plaza(t,t.yaw,undefined,8)
   if(landing){
    i.p.mode='foot';i.p.place(landing)
    i.crowd.clear();i.traffic.clear();i.sync()
   }else i.visit(v)
  }
 }
}

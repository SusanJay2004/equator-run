import {clamp,wrap,cos,sin,hypot,decay,dist2} from '../../math'
import type {Input} from '../../motion'
import type {Interior} from '../venues/stage'
import type {Session} from '../client/main'
import {escape,el} from '../client/dom'
import {roomLabel,type Entrance,type Place} from '../doorways'
import {floorPlan,moveWithin,roomCamera} from './plan'
import {ShopView} from './view'
import {RoomWalk} from './roomWalk'
import {clearLanding} from './guide'
import {overlapVehicles} from '../traffic'

const replies:Record<Place,string[]>={
 cafe:['要一杯 kopi，还是少糖的 kopi siew dai？','咖椰吐司刚烤好，趁热吃。'],
 restaurant:['叻沙要加辣吗？','还有张空桌，在靠窗那边。'],
 apothecary:['这瓶有白兰花和焙茶的味道。','试香纸在柜台边，慢慢挑。'],
 bookshop:['本地作家的新书刚上架。','那本加东老照片只剩一本了。'],
 tech:['试试这对小音箱，低音很足。','柜台旁边的都能看。'],
 gallery:['这一排陶器是本地窑口做的。','墙上那幅画的是丹戎巴葛。'],
 fashion:['这一批衬衣的面料很透气。','你身上这件配色不错。'],
 lobby:['要上楼，电梯在前台旁。','电梯到了，慢走。'],
 hotel:['欢迎入住，电梯在前台旁。','房卡准备好了，请进。'],
 apartment:[]
}

export class StreetVisit implements Interior{
 readonly id='street'
 readonly position={x:0,z:-3.087}
 private hud=document.createElement('div')
 private mark=''
 private walk=new RoomWalk()
 private x=0
 private z=0
 private arm=2.836
 private reach=2.836
 private first=false
 private auto=false
 private floor=false
 private elapsed=0
 private talk=0
 private conversations=0
 private line=''
 private wave=0
 private hidden=false
 view:ShopView
 yaw=0
 pitch=-.161
 constructor(private a:Session,readonly door:Entrance){
  this.first=a.i.follow.inside
  this.hud.id='street-room'
  this.hud.innerHTML='<div class="move" data-hold="move"><i></i></div><div class="suite-labels"></div>'
  document.body.append(this.hud)
  this.view=a.rooms.doors.showcase.take(door)??new ShopView(a,floorPlan(door))
  this.badge()
 }
 get plan(){return this.view.plan}
 get ambience(){return this.plan.place}
 get footfall(){return {phase:this.walk.phase,pace:this.walk.pace,floor:this.floor?'street-upper':'street-ground'}}
 private get nearFront(){return this.position.z> -1.823&&Math.abs(this.position.x)<1.357}
 private get action(){
  const {host,lift}=this.plan,p=this.position
  if(lift&&dist2(lift,p)<1.88**2)return 'lift'
  if(host&&dist2(host,p)<2.89**2)return 'greet'
  if(this.nearFront&&this.floor)return 'down'
  if(this.nearFront)return 'exit'
  return ''
 }
 private badge(){
  const {door,plan,a}=this
  const h=this.hud,touch=a.touch,first=this.first||this.auto
  const action=this.action
  const key=action+' '+touch+' '+first+' '+plan.place+' '+this.floor
  if(key!==this.mark){
   this.mark=key
   const desc=roomLabel[plan.place]+(plan.place==='apartment'?'　/　'+door.floor+' 层':'')
   const text=action==='lift'?'上楼看房':action==='down'?'回大堂':action==='greet'?'打招呼':'出门'
   const view=first?'肩后视角':'第一人称'
   h.lastElementChild!.innerHTML='<div class="suite-address"><b>'+escape(door.title)+'</b><small>'+escape(desc)+'</small></div>'+
    '<div class="suite-return"><button data-cmd="view"><kbd>V</kbd>'+view+'</button>'+
    '<button data-cmd="exit"><kbd>Esc</kbd>回街上</button></div>'+
    '<div id="suite-voice" role="status"></div>'+
    (action?'<button class="suite-touch" data-cmd="use"><kbd>E</kbd>'+text+'</button>':'')
  }
  const caption=el('suite-voice')
  const line=this.talk>0?this.line:this.elapsed<4.033&&plan.lift?'前台旁有电梯，可以上楼。':''
  if(caption.textContent!==line)caption.textContent=line
  h.hidden=this.hidden
 }
 private switchFloor(up:boolean){
  const v=this.view
  this.view=new ShopView(this.a,floorPlan(this.door,up?'apartment':undefined))
  this.floor=up
  this.walk.reset()
  this.elapsed=this.talk=this.wave=this.yaw=this.x=this.z=0
  this.pitch=-.161
  this.position.x=this.plan.lift?.x??0
  this.position.z=this.plan.lift?.z??-3.087
  if(!up)this.yaw=-Math.PI
  v.dispose();this.a.controls.clear(true);this.badge()
 }
 private exit(){if(this.floor)this.switchFloor(false);else this.a.rooms.exit()}
 command(id:string){
  if(id==='exit'||id==='close'){
   this.a.rooms.exit()
   return
  }
  if(id==='view'){
   this.first=!(this.first||this.auto);this.auto=false
   this.a.r.d.invalidate()
  }
  if(id==='use'){
   if(this.action==='lift')this.switchFloor(true)
   else if(this.action==='greet'){
    const lines=replies[this.plan.place]
    this.line=lines[(this.door.seed+this.conversations++)%lines.length]
    this.talk=3.186;this.wave=1.195
   }else if(this.action==='exit'||this.action==='down'){this.exit();return}
   else{
    this.talk=2.092
    this.line=this.plan.host?'靠近柜台可以问好。回街上请走正门。':'沿原路到门口，或用右上角的「回街上」。'
   }
  }
  if(id==='mouse')void this.a.controls.pointer()
  this.badge()
 }
 key(code:string){
  if(code==='Escape'||code==='Backspace')this.command('exit')
  if(code==='KeyV')this.command('view')
  if(code==='KeyE'||code==='Enter')this.command('use')
  if(code==='KeyO')this.command('mouse')
  if(code==='KeyH'){this.hidden=!this.hidden;this.badge()}
 }
 drag(x:number,y:number){
  this.yaw=wrap(this.yaw+x*.00412)
  this.pitch=clamp(this.pitch-y*.00368,-1.121,1.15)
 }
 zoom(delta:number){this.arm=clamp(this.arm*Math.exp(delta*.00096),1.04,3.829)}
 tick(k:Input,dt:number){
  this.elapsed+=dt
  this.talk=Math.max(0,this.talk-dt);this.wave=Math.max(0,this.wave-dt)
  const y=this.yaw,s=sin(y),c=cos(y)
  const speed=(k.stroll?1.57:k.boost?5.72:3.22)/Math.max(1,hypot(k.gas,k.steer))
  const moving=k.gas||k.steer
  this.x=decay(this.x,speed*(s*k.gas+c*k.steer),moving?18.24:24.6,dt)
  this.z=decay(this.z,speed*(s*k.steer-c*k.gas),moving?18.24:24.6,dt)
  const p=this.position,px=p.x,pz=p.z
  moveWithin(this.plan,p,this.x*dt,this.z*dt)
  this.walk.tick(p,p.x-px,p.z-pz,y,dt)
  if(p.z>-.413&&Math.abs(p.x)<.82&&this.z>.57&&this.elapsed>.456){this.exit();return}
 }
 draw(dt:number,fraction=1){
  const plan=this.plan,yaw=this.yaw,pitch=this.pitch,i=this.a.i
  const p=this.walk.sample(this.position,yaw,i.active,i.clock,fraction)
  this.a.r.reflow()
  const cam=roomCamera(plan,p,yaw,pitch,this.arm,1.493)
  const eye=cam.reach<(this.auto?.881:.669)
  if(this.auto!==eye){this.a.r.d.invalidate();this.auto=eye}
  this.reach=Math.min(cam.reach,decay(this.reach,cam.reach,8.27,dt))
  const first=this.first||this.auto
  const q=first?{x:p.x,y:1.612+.009*cos(p.step),z:p.z}:roomCamera(plan,p,yaw,pitch,this.reach,1.493)
  this.view.draw(dt,{...q,pitch,yaw,fov:first?74:this.a.r.d.camera.aspect<1?81:67},{
   x:p.x,z:p.z,yaw,visible:!first,
   pose:{street:true,clock:p.clock,phase:p.step,speed:p.stride,feet:p.feet,
    axisX:p.axisX,axisF:p.axisF,greeting:this.wave?(1.2-this.wave)*2:0,pitch}
  },!!this.talk&&this.action==='greet')
  this.badge()
 }
 close(){
  this.hud.remove();this.view.dispose()
  const i=this.a.i,{p,follow}=i
  const footprint=p.body()
  if(i.street.landingSpace().some(b=>overlapVehicles(footprint,b,.061))){
   // Someone may have walked through the entrance since the visit began.
   // Keep the same address and only change our position if it is occupied.
   const landing=clearLanding(i,this.door)
   if(landing)p.place(landing)
  }
  let facing=this.door.yaw,score=0
  // Turn slightly along the pavement
  // when a door frame would otherwise put the lens inside the player.
  for(const side of [0,.41,-.41,.78,-.78,1.093,-1.093,1.337,-1.337]){
   const yaw=wrap(this.door.yaw+side),arm=follow.shoulder(p,p,yaw)
   const value=Math.min(2.662,arm)-Math.abs(side)*.486
   if(value>score){facing=yaw;score=value}
   if(arm>2.56)break
  }
  p.yaw=facing
  p.vx=p.vz=p.speed=0
  follow.set(p.yaw)
  this.a.i.sync(false)
 }
}

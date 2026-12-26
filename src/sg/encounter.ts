import {clamp,cos,dist,dist2,heading,lerp,P,Pose,sin,smooth,turn,wrap} from '../math'
import type {Input} from '../motion'
import {rememberWalk} from './inbetween'
import {StreetHands} from './streetHands'
import type {Body} from './traffic'
import type {Walker} from './parade'
import type {Visitor} from './pedestrians'
import type {Island} from './island'
import {unitHash} from './atlas'
import {clearMotor,deflect,moveBystander,rejoin} from './escapePath'

export type Cause='collision'|'strike'|'shot'|'fire'|'patrol'
export type ResponseKind='hello'|'flee'|'fall'|'return'|'chase'
export type Response={
 kind:ResponseKind;age:number;duration:number;delay:number
 home:Pose;source:P;direction:number;turn:number;power:number
 distance:number;air:number;lift:number;vx:number;vz:number
 impactYaw?:number;slopeX?:number;slopeZ?:number;stepX?:number;stepZ?:number
 oldYaw?:number;oldAge?:number
 wait:number;speed:number;look:number;umbrella?:boolean;phone?:boolean
}
export type TraceMark=Pose&{origin:Pose;age:number;seed:number;size:number;fall:Walker}
export type Impact={person:Walker;velocity:number;cause:Cause;point:Pose}
const radius=.229
const range=48

// Sample a moving, rotating OBB in the pedestrian's local neighbourhood.
// The distance between successive samples is less than the foot radius,
// including the arc of the outer bumper during a spin or a tight turn.
export function sweepPerson(a:Pose,b:Body,p:Pose){
 const dx=b.x-a.x,dz=b.z-a.z
 const reach=b.half+b.width+radius
 if(p.x<Math.min(a.x,b.x)-reach||p.x>Math.max(a.x,b.x)+reach||
    p.z<Math.min(a.z,b.z)-reach||p.z>Math.max(a.z,b.z)+reach)return
 const yaw=wrap(b.yaw-a.yaw),travel=Math.sqrt(dx*dx+dz*dz)
 const n=clamp(Math.ceil((travel+Math.abs(yaw)*reach)/.159),1,160)
 for(let j=0;j<=n;j++){
  const t=j/n,x=p.x-a.x-dx*t,z=p.z-a.z-dz*t,y=p.y-lerp(a.y,b.y,t)
  if(y>1.35||y< -1.62)continue
  const angle=a.yaw+yaw*t,s=sin(angle),c=cos(angle)
  const ax=x*c+z*s,az=x*s-z*c
  const rx=ax-clamp(ax,-b.width,b.width),rz=az-clamp(az,-b.half,b.half)
  const d=rx*rx+rz*rz
  if(d>radius*radius)continue
  const direction=travel>.0001?Math.atan2(dx,-dz):angle+(b.speed<0?Math.PI:0)
  const contact=d>.00001?angle+Math.atan2(rx,rz):az>=0?angle:angle+Math.PI
  if(!j&&cos(direction-contact)<-.018)return
  // Refine the instant of contact, not the whole sweep. A whole 30 Hz
  // frame can contain more than a wheelbase of relative travel.
  let first=t
  if(j){
   let lo=t-1/n
   for(let step=0;step<7;step++){
    const h=(lo+first)*.5,u=x+(t-h)*dx,v=z+(t-h)*dz
    const a0=a.yaw+yaw*h,c0=cos(a0),s0=sin(a0)
    const gapX=Math.max(0,Math.abs(u*c0+v*s0)-b.width)
    const gapZ=Math.max(0,Math.abs(u*s0-v*c0)-b.half)
    if(gapX*gapX+gapZ*gapZ<=radius*radius)first=h
    else lo=h
   }
  }
  return {direction,contact,side:ax,along:az,t:first,depth:radius-Math.sqrt(d)}
 }
}
function visible(i:Island,p:Pose,q:Pose){
 const from={x:p.x,z:p.z,y:p.y+1.16}
 const to={x:q.x,z:q.z,y:q.y+1.19}
 const length=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
 return length<.22||i.mesh.trace(from,to,.035)>length-.07
}
const isVisitor=(w:Walker):w is Visitor=>'trail' in w
const replies=[
 '早啊，今天出门挺早。','嗨，要一起去吃点东西吗？','在等朋友呢。','借过，快赶不上车了。','嗨，路上小心。','你好！今天风真舒服。',
 '你也听见上面那架飞行器了吗？','刚才那辆车是你的吗？','这边走过去就有地方坐。','刚好，雨停了就能走。'
]
export class StreetEncounter{
 readonly hands=new StreetHands(this)
 hosts?:Set<Walker[]>
 report?:(severity:number,cause:Cause)=>void
 impact?:(event:Impact)=>void
 startled?:(person:Walker,delay:number)=>void
 readonly marks:TraceMark[]=[]
 readonly near:Walker[]=[]
 private active=new Set<Walker>()
 private last:P={x:Infinity,z:Infinity}
 private talking=0
 reply=''
 wave=0
 waveSide=1
 private speaker?:Walker
 get gaze(){
  const w=this.speaker,p=this.i.p
  if(!this.talking||w?.response?.kind!=='hello'||p.mode!=='foot')return 0
  return clamp(wrap(heading(p,w)-p.yaw),-.9,.9)
 }
 get conversation(){
  const w=this.speaker,p=this.i.p
  if(!this.talking||w?.response?.kind!=='hello'||p.mode!=='foot'||this.hands.drawn)return 0
  const turn=Math.abs(wrap(heading(p,w)-p.yaw)),walk=1-smooth(.43,3.09,p.stride)
  const fade=smooth(0,.37,2.37-this.talking)*smooth(0,.47,this.talking)
  return -this.waveSide*fade*walk*(1-smooth(.414,.986,turn))
 }
 constructor(readonly i:Island){}
 // On foot the radio only carries the last point somebody actually
 // observed. The street officer must still reach the player to stop them.
 readonly responders:Walker[]=[]
 private serial=0
 standDown(){
  for(const c of this.i.traffic.cars)if(c.model===6)c.siren=false
  for(const w of this.active)if(w.response?.kind==='chase')this.react(w,'return',w,18)
 }
 pursue(heat:number,cars:readonly Body[],signal:boolean){
  const i=this.i,p=i.p
  let closest=Infinity,count=0
  for(const c of i.traffic.cars)if(c.model===6)c.siren=heat>0
  for(const w of this.near){
   if(!w.officer||w.response?.kind==='fall')continue
   const d=dist(w,p)
   const seen=signal&&d<35+heat*1.82&&Math.abs(p.y-w.y)<2.12+d*.075&&visible(i,w,p)
   if(seen){
    const r=w.response?.kind==='chase'?w.response:this.react(w,'chase',p,6)
    r.source.x=p.x;r.source.z=p.z;r.age=0
    closest=Math.min(closest,d)
   }
   if(w.response?.kind==='chase')count++
  }
  const goal=Math.min(3,1+Math.floor(heat/2))
  if(!signal||p.mode!=='foot'||count>=goal||this.responders.length>=4)return closest
  for(const car of cars){
   const d=dist(p,car)
   if(d>39||Math.abs(p.y-car.y)>3.6||Math.abs(car.speed)>3.67||
      this.responders.some(w=>dist2(w.response?.home??w,car)<6**2))continue
   const door=i.access.exit(car,this.landingSpace(car))
   if(!door||this.near.some(w=>dist2(w,door)<.61**2)||dist2(door,p)<2.76**2)continue
   const w:Walker={...door,seed:907321+this.serial++,yaw:heading(door,p),speed:0,
    phase:0,look:0,officer:true,role:'security',style:this.serial%3===0?15:8}
   this.responders.push(w);this.near.push(w)
   if(visible(i,w,p))this.react(w,'chase',p,6)
   break
  }
  return closest
 }
 // Only a subset of pedestrians is an obstacle to traffic. At a car
 // door or shop entrance any occupant needs space, including stationary
 // hosts and officers. Avoid the length of a fallen body during recovery.
 landingSpace(at:P=this.i.p){
  const bodies=this.i.trafficNow
  const append=(w:Walker)=>{
   if(w.swim||dist2(at,w)>28**2)return
   const half=w.response?.kind==='fall'?.918:w.seat!==undefined?.418:.268
   bodies.push({x:w.x,y:w.y,z:w.z,yaw:w.yaw,speed:0,half,width:.284})
  }
  for(const w of this.i.crowd.people)append(w)
  for(const w of this.responders)append(w)
  if(this.hosts)for(const group of this.hosts)for(const w of group)append(w)
  return bodies
 }
 private collect(){
  const {i,near}=this
  near.length=0
  const visit=(w:Walker)=>{
   if(!w.swim&&!w.routine&&Math.abs(w.y-i.p.y)<6&&dist2(w,i.p)<range**2)near.push(w)
  }
  for(const w of i.crowd.people)visit(w)
  for(let j=this.responders.length-1;j>=0;j--){
   const w=this.responders[j]
   if(dist2(w,i.p)>52**2)this.responders.splice(j,1)
   else visit(w)
  }
  if(this.hosts)for(const group of this.hosts)for(const w of group)visit(w)
 }
 clear(){
  this.hands.clear()
  for(const w of this.active)this.release(w,true)
  this.responders.length=this.near.length=this.marks.length=0
  this.wave=this.talking=0;this.reply=''
  this.last.x=this.last.z=Infinity
 }
 private release(w:Walker,reset=false){
  const r=w.response
  if(!r)return
  if(reset||!isVisitor(w))Object.assign(w,r.home)
  w.speed=r.speed;w.look=r.look
  w.phone=r.phone;w.umbrella=r.umbrella
  if(isVisitor(w)){
   w.wait=reset?r.wait:0
   w.blocked=w.delay=0
   w.pause=Math.max(w.pause,1.6)
  }
  w.response=undefined
  this.active.delete(w)
 }
 react(w:Walker,kind:ResponseKind,source:P,duration:number){
  const prev=w.response
  const r:Response={
   kind,age:0,duration,delay:0,
   home:prev?.home??{x:w.x,y:w.y,z:w.z,yaw:w.yaw},source:{x:source.x,z:source.z},
   direction:heading(source,w),turn:unitHash(w.seed+219)>.5?1:-1,
   power:0,distance:0,air:0,lift:0,vx:0,vz:0,
   wait:prev?.wait??(isVisitor(w)?w.wait:0),speed:prev?.speed??w.speed,look:prev?.look??w.look,
   umbrella:prev?prev.umbrella:w.umbrella,phone:prev?prev.phone:w.phone
  }
  w.response=r;this.active.add(w)
  w.phone=w.umbrella=false
  return r
 }
 neighbour(){
  const a=this.i.p
  if(a.mode!=='foot'||a.air||a.swim>.1)return
  let best=3.16,who:Walker|undefined
  for(const w of this.near){
   if(w.response&&w.response.kind!=='hello'||Math.abs(w.y-a.y)>.98)continue
   const distance=dist(w,a),off=cos(heading(a,w)-a.yaw)
   const score=distance+.782*(1-off)
   if(off<-.26&&distance>1.14||score>best||!visible(this.i,a,w))continue
   best=score;who=w
  }
  return who
 }
 greet(){
  const w=this.neighbour()
  if(!w)return false
  if(this.talking>.81)return true
  if(this.hands.drawn)this.hands.toggle()
  this.react(w,'hello',this.i.p,2.43)
  this.speaker=w
  this.waveSide=sin(heading(this.i.p,w)-this.i.p.yaw)<-.013?1:-1
  this.wave=1.57;this.talking=2.37
  const hour=this.i.sky.hour
  this.reply=w.role==='security'?'你好，请留意来车。':w.role==='clerk'?'欢迎光临。':w.role==='delivery'?'你好，赶着送货，回见！':
   this.i.sky.rain>.22?'带伞了吗？前边有地方躲雨。':replies[1+w.seed%(replies.length-3)]
  if(!w.role&&w.seed%7===1)this.reply=hour<11?'早啊，吃过早餐了吗？':hour<18?'下午好！':'晚上好，散步呢？'
  return true
 }
 // Witnesses turn, flinch and break away at different times. Sound may
 // carry round a corner up close, but cannot jump to a different floor.
 alarm(where:Pose,radius:number,except?:Walker){
  let closest=26**2,delay=0,witness:Walker|undefined
  for(const w of this.near){
   if(w===except||w.officer||w.role==='security'||w.response?.kind==='fall'||w.response?.kind==='chase')continue
   const d=dist(where,w)
   if(d>radius||Math.abs(w.y-where.y)>1.84||d>4.7&&!visible(this.i,w,where))continue
   if(w.response?.kind==='flee'&&w.response.age<1.73)continue
   const r=this.react(w,'flee',where,2.118+unitHash(w.seed+317)*2.487)
   r.delay=.064+.179*unitHash(w.seed+85)+d*.012
   r.power=3.571+unitHash(w.seed+81)*1.351
   r.direction+=.371*(unitHash(w.seed+9391)-.5)
   const ear=dist2(w,this.i.p)
   if(ear<closest){closest=ear;witness=w;delay=r.delay}
  }
  if(witness)this.startled?.(witness,delay)
 }
 knock(w:Walker,cause:Cause,dir:number,power:number,blame=true){
  if(w.response?.kind==='fall')return false
  const force=clamp(power,0,1)
  const car=cause==='collision',fire=cause==='shot'
  const duration=(fire?8.12:car?4.67+force*3.86:3.14)+.77*unitHash(w.seed+62)
  const r=this.react(w,'fall',this.i.p,duration)
  r.power=force;r.direction=dir;r.impactYaw=w.yaw
  const v=car?3.237+force*10.47:fire?3.348:2.76
  r.vx=v*sin(dir);r.vz=-v*cos(dir)
  r.lift=car?.112+1.191*force:0
  w.speed=0
  this.wave=this.talking=0;this.reply=''
  this.alarm(w,fire?21:car?15:10,w)
  const point={x:w.x,y:w.y,z:w.z,yaw:dir}
  if(this.marks.length>=32)this.marks.shift()
  this.marks.push({...point,origin:point,age:0,seed:w.seed,size:(car?.293:fire?.278:.169)*(.776+.53*force),fall:w})
  this.impact?.({person:w,point,velocity:v,cause})
  if(blame)this.report?.(w.role==='security'?3:car&&power>.39||fire?2:1,w.role==='security'?'patrol':cause)
  return true
 }
 contact(old:Pose,b:Body,blame:boolean){
  const travelled=dist2(old,b)
  if(Math.abs(b.speed)<.12||travelled>24**2||travelled<1e-10&&Math.abs(wrap(old.yaw-b.yaw))<.0001)return
  if(!this.near.length)this.collect()
  const velocity=Math.abs(b.speed)
  let hits=0
  for(const w of this.near){
   if(w.seat!==undefined)continue
   if(w.response?.kind==='fall'){
    clearMotor(this.i,w,w.response,b)
    continue
   }
   const touch=sweepPerson(old,b,w)
   if(!touch||!visible(this.i,b,w))continue
   if(velocity<1.62){
    if(w.response?.kind!=='flee'){
     const r=this.react(w,'flee',b,1.312)
     r.delay=0;r.power=2.78;r.direction=touch.contact
    }
    continue
   }
   const side=Math.abs(touch.side)<.031?unitHash(w.seed+219)>.5?1:-1:Math.sign(touch.side)
   const yaw=touch.direction+side*(.245+.418*clamp(Math.abs(touch.side)/b.width))*Math.sign(b.speed)
   if(this.knock(w,'collision',yaw,clamp((velocity-1.62)/22),blame)){
    const r=w.response!
    deflect(w,r,b,side)
    const residual=Math.min(1/25,Math.sqrt(travelled)*(1-touch.t)/velocity)
    if(residual>0)this.advance(w,r,residual)
    clearMotor(this.i,w,r,b,side)
    hits++
   }
  }
  if(hits&&blame){
   const p=this.i.p,keep=Math.pow(p.bike||p.bicycle?.789:p.large?.986:.937,hits)
   p.vx*=keep;p.vz*=keep;p.speed*=keep
  }
 }
 private walkContact(){
  const {p,mesh}=this.i
  for(const w of this.near){
   if(w.response?.kind==='fall'||dist2(w,p)>.5**2||p.y-w.y>1.48||w.y-p.y>1.54)continue
   const d=dist(w,p),x=d>.0001?(p.x-w.x)/d:-sin(p.yaw),z=d>.0001?(p.z-w.z)/d:cos(p.yaw)
   const speed=Math.min(0,p.vx*x+p.vz*z)
   p.vx-=speed*x;p.vz-=speed*z
   p.x+=x*(.501-d);p.z+=z*(.501-d)
   const obstacle=mesh.bump(p.x,p.y,p.z,.246,.346,1.71)
   p.x+=obstacle.x*obstacle.push;p.z+=obstacle.z*obstacle.push
  }
 }
 private advance(w:Walker,r:Response,dt:number){
  const i=this.i
  r.age+=dt
  w.look*=Math.exp(-9*dt)
  if(r.kind==='hello'){
   w.speed*=Math.exp(-17*dt)
   if(w.seat===undefined)w.yaw=turn(w.yaw,heading(w,i.p),7.33,dt)
   w.look=clamp(w.yaw-heading(w,i.p),-.28,.28)
   if(r.age>r.duration||dist2(w,i.p)>5.12**2)this.release(w)
  }else if(r.kind==='fall'){
   w.speed=0
   const startX=w.x,startZ=w.z
   r.oldYaw=w.yaw;r.oldAge=r.age-dt
   const slide=.53+.32*r.power
   r.air=r.lift*Math.max(0,4*r.age/slide*(1-r.age/slide))
   const a=smooth(.037,.478,r.age)
   const bearing=r.impactYaw??r.home.yaw
   w.yaw=bearing+wrap(r.direction+Math.PI-bearing)*a+r.turn*.21*a
   if(r.age-dt<1.32){
    // Split the exact decay integral where the trajectory meets the
    // sidewalk. Otherwise a different tick rate changes the stopping point.
    const air=clamp(slide-r.age+dt,0,dt)
    const ground=Math.max(0,Math.min(r.age,1.32)-r.age+dt-air)
    const first=Math.exp(-2.663*air),second=Math.exp(-8.64*ground)
    moveBystander(i,w,r,(1-first)/2.663+first*(1-second)/8.64)
    r.vx*=first*second;r.vz*=first*second
    if(r.age>.18&&Math.floor(r.age*12)!==Math.floor((r.age-dt)*12)){
     // Sample only during the slide and ignore changes of floor. The
     // fitted tangent is also used by the shadow and cloth contact.
     const {x,y,z}=w,at=(x:number,z:number)=>i.pavement.at(x,z,y,.216,.49)
     const dx=clamp((at(x+.396,z)-at(x-.396,z))/.792,-.162,.162)
     const dz=clamp((at(x,z+.396)-at(x,z-.396))/.792,-.162,.162)
     r.slopeX=lerp(r.slopeX??dx,dx,.694)
     r.slopeZ=lerp(r.slopeZ??dz,dz,.694)
    }
   }
   r.stepX=w.x-startX;r.stepZ=w.z-startZ
   if(r.age>=r.duration){
    const q=this.react(w,'flee',r.source,2.66)
    q.direction=r.direction;q.power=3.89
   }
  }else if(r.kind==='flee'){
   if(r.age<r.delay){w.speed*=Math.exp(-8*dt);return}
   if(w.seat===undefined)moveBystander(i,w,r,dt)
   if(r.age>=r.duration)this.react(w,'return',r.source,15)
  }else if(r.kind==='chase'){
   const d=dist(r.source,w)
   // Step to the player's side when approaching from the camera.
   const face=heading(w,r.source),relative=face-i.p.yaw
   const across=cos(relative)>.474&&(d<3.81)&&i.p.mode==='foot'&&r.age<.34
   const side=Math.abs(sin(relative))>.01?Math.sign(sin(relative)):r.turn
   r.direction=face-(across?side*1.191:0)
   r.power=clamp((d-(across?.19:.953))*3.24,0,5.732+unitHash(w.seed)*.866)
   moveBystander(i,w,r,dt)
   if(r.age>=r.duration)this.react(w,'return',r.source,18)
  }else if(r.kind==='return'){
   if(w.seat!==undefined||rejoin(i,w,r,dt))this.release(w)
  }
 }
 step(dt:number,old?:Pose,interactive=true,input?:Input){
  const {i}=this,p=i.p
  if(Number.isFinite(this.last.x)&&dist2(this.last,p)>54**2)this.clear()
  this.last.x=p.x;this.last.z=p.z
  this.collect()
  this.wave=Math.max(0,this.wave-dt)
  this.talking=Math.max(0,this.talking-dt)
  if(!this.talking){this.reply='';this.speaker=undefined}
  for(let j=this.marks.length-1;j>=0;j--){
   const a=this.marks[j],w=a.fall
   a.age+=dt
   if(a.age<.616&&w.response?.kind==='fall'){
    a.x=w.x;a.z=w.z;a.y=w.y
   }
   if(a.age>23||dist2(a,p)>105**2)this.marks.splice(j,1)
  }
  for(const w of this.active){
   if(!this.near.includes(w)){this.release(w,true);continue}
   rememberWalk(w,i.clock,dt)
   this.advance(w,w.response!,dt)
  }
  this.hands.step(dt,input,interactive)
  if(!interactive||!this.near.length)return
  if(p.mode==='foot'&&p.swim<.16)this.walkContact()
  else if(p.mode==='car'&&old&&Math.abs(p.speed)>.115)this.contact(old,p.body(),true)
  for(const c of i.traffic.cars){
   if(c.lifetime>dt&&c.speed>1.62&&dist2(c,p)<24**2)this.contact(c.old,c,false)
  }
 }
}

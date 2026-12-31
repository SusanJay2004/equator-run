import {clamp,cos,dist,dist2,heading,lerp,offset,P,Pose,sin,smooth,turn,wrap} from '../math'
import type {Input} from '../motion'
import {type CabinTransfer,carMoved,cabinSide,extractionDoor,transferPoint} from './cabinAid'
import {casualtyRange,MedicalService} from './medical'
import {rememberWalk} from './inbetween'
import {StreetHands,unobstructed} from './streetHands'
import {contactAt,flinchTime} from './counter'
import type {Body,TrafficPose} from './traffic'
import {passengerLook,seatOutfit,type Seat} from './trafficSeats'
import type {Walker} from './parade'
import type {Visitor} from './pedestrians'
import type {Island} from './island'
import {unitHash} from './atlas'
import {clearMotor,deflect,moveBystander,rejoin,sidestep} from './escapePath'

export type Cause='collision'|'strike'|'shot'|'fire'|'patrol'
export type ResponseKind='hello'|'flee'|'fall'|'return'|'chase'
export type Response={
 kind:ResponseKind;protest?:boolean;age:number;duration:number;delay:number
 home:Pose;source:P;direction:number;turn:number;power:number
 distance:number;air:number;lift:number;vx:number;vz:number
 impactYaw?:number;slopeX?:number;slopeZ?:number;stepX?:number;stepZ?:number
 oldYaw?:number;oldAge?:number;backup?:boolean;cover?:number
 brushed?:boolean;outcome?:'recover'|'critical'|'dead'
 cabin?:CabinTransfer;guided?:boolean;retaliate?:boolean;lastBlow?:number;blowYaw?:number;blows?:number
 wait:number;speed:number;look:number;umbrella?:boolean;phone?:boolean
}
export type TraceMark=Pose&{origin:Pose;age:number;seed:number;size:number;fall:Walker}
export type Impact={person:Walker;velocity:number;cause:Cause;point:Pose}
export type Wallet=Pose&{id:number;age:number;amount:number}
export function walletValue(w:Walker){
 const means=w.means??(unitHash(w.seed+21571)<.085?'executive':'resident')
 const [low,high]=w.officer?[50,119]:w.role==='delivery'?[12,39]:w.role==='security'?[32,69]:
  w.role==='clerk'?[23,55]:means==='executive'?[157,530]:[8,78]
 return low+Math.floor((high-low+1)*unitHash(w.seed+773))
}
const radius=.229
const range=48

// Sample a moving, rotating OBB in the pedestrian's local neighbourhood.
// The distance between successive samples is less than the foot radius,
// including the arc of the outer bumper during a spin or a tight turn.
export function sweepPerson(a:Pose,b:Body,p:Pose,passing=false){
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
  // A rider can turn away while the bars still sweep over the same
  // passing pedestrian. Finish the sidestep before ending the contact.
  if(!j&&!passing&&cos(direction-contact)<-.018)return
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
 '这么早就出来啦？','嗨，要一起去吃点东西吗？','等朋友呢，说好在这儿碰头','借过一下，我快赶不上车了！','嗨，慢点走啊','今天有风，走走挺舒服的',
 '哎，我们是不是在哪儿见过？','刚下班啊？','走累了？前面找个地方坐坐吧','等雨小一点再走吧'
]
export class StreetEncounter{
 readonly hands=new StreetHands(this)
 readonly wallets:Wallet[]=[]
 readonly medical:MedicalService
 readonly casualties:Walker[]=[]
 private aboard:{car:TrafficPose;seat:Seat;age:number;patient?:Walker}[]=[]
 private injuries=new WeakMap<Walker,number>()
 private walletId=0
 private grumble=0
 collectCash?:(amount:number)=>void
 remark?:(text:string)=>void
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
 constructor(readonly i:Island){this.medical=new MedicalService(i)}
 // On foot the radio only carries the last point somebody actually
 // observed. The street officer must still reach the player to stop them.
 readonly responders:Walker[]=[]
 readonly displaced:Walker[]=[]
 private serial=0
 standDown(){
  for(const c of this.i.traffic.cars)if(c.model===6)c.siren=false
  for(const w of this.active)if(w.response?.kind==='chase')this.react(w,'return',w,18)
 }
 pursue(heat:number,cars:readonly Body[],signal:boolean,goal=1+heat){
  const i=this.i,p=i.p
  let closest=Infinity,count=0,first:Response|undefined
  for(const c of i.traffic.cars)if(c.model===6)c.siren=heat>0
  for(const w of this.near){
   if(!w.officer||w.response?.kind==='fall')continue
   const d=dist(w,p)
   const seen=signal&&d<35+heat*1.82&&Math.abs(p.y-w.y)<2.12+d*.075&&visible(i,w,p)
   if(seen){
    const r=w.response?.kind==='chase'?w.response:this.react(w,'chase',p,6)
    // Refresh the last sighting without restarting the voice and pose
    // clocks on every radio update. Only one officer gives the signal.
    r.source.x=p.x;r.source.z=p.z;r.duration=r.age+6
    r.backup=true
    if(d<closest){first=r;closest=d}
   }
   if(w.response?.kind==='chase')count++
  }
  if(first)first.backup=false
  if(!signal||p.mode!=='foot'||count>=goal||this.responders.filter(w=>!w.removed&&w.response?.kind!=='fall').length>=goal)return closest
  for(const car of cars){
   const d=dist(p,car)
   if(car.damage?.wounded||d>39||Math.abs(p.y-car.y)>3.6||Math.abs(car.speed)>3.67||
      this.responders.filter(w=>!w.removed&&w.response?.kind!=='fall'&&dist2(w.response?.home??w,car)<6**2).length>=2)continue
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
   if(w.removed||w.swim||dist2(at,w)>28**2)return
   const half=w.response?.kind==='fall'?.918:w.seat!==undefined?.418:.268
   bodies.push({x:w.x,y:w.y,z:w.z,yaw:w.yaw,speed:0,half,width:.284})
  }
  for(const w of this.i.crowd.people)append(w)
  for(const w of this.responders)append(w)
  for(const w of this.displaced)append(w)
  for(const w of this.casualties)if(!w.response?.cabin)append(w)
  if(this.hosts)for(const group of this.hosts)for(const w of group)append(w)
  return bodies
 }
 private collect(){
  const {i,near}=this
  near.length=0
  const visit=(w:Walker)=>{
   if(!w.removed&&!w.swim&&!w.routine&&Math.abs(w.y-i.p.y)<6&&dist2(w,i.p)<range**2)near.push(w)
  }
  for(const w of i.crowd.people)visit(w)
  for(const w of this.casualties)if(!w.response?.cabin)visit(w)
  for(let j=this.displaced.length-1;j>=0;j--){
   const w=this.displaced[j]
   if(w.removed||dist2(w,i.p)>58**2)this.displaced.splice(j,1)
   else visit(w)
  }
  for(let j=this.responders.length-1;j>=0;j--){
   const w=this.responders[j]
   if(dist2(w,i.p)>52**2)this.responders.splice(j,1)
   else visit(w)
  }
  if(this.hosts)for(const group of this.hosts)for(const w of group)visit(w)
 }
 clear(){
  this.hands.clear()
  this.medical.clear()
  this.aboard.length=this.casualties.length=0
  this.wallets.length=0;this.grumble=0
  for(const w of this.active)this.release(w,true)
  this.injuries=new WeakMap()
  this.displaced.length=this.responders.length=this.near.length=this.marks.length=0
  this.wave=this.talking=0;this.reply=''
  this.last.x=this.last.z=Infinity
 }
 private release(w:Walker,reset=false){
  const r=w.response
  if(!r)return
  if(r.outcome==='dead'||r.outcome==='critical')w.removed=true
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
  this.reply=w.role==='security'?'过马路当心车':w.role==='clerk'?'进来看看？':w.role==='delivery'?'你好，赶着送货，回见！':
   this.i.sky.rain>.22?w.seed%2?replies[9]:'带伞没？前头能避雨':replies[1+Math.abs(w.seed|0)%(replies.length-2)]
  if(!w.role&&w.seed%7===1)this.reply=hour<6?replies[0]:hour<11?'早啊，吃过早餐了吗？':hour<18?'下午好！':'晚上好，散步呢？'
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
  const last=w.response?.kind==='fall'?w.response:undefined
  if(w.removed||last?.outcome==='dead'||last&&cause==='collision')return false
  const force=clamp(power,0,1)
  const car=cause==='collision',fire=cause==='shot'
  const damage=(this.injuries.get(w)??0)+(fire?68:car?12+force*33:35)
  this.injuries.set(w,damage)
  const outcome=damage>=100?'dead':fire||last?.outcome==='critical'?'critical':'recover'
  const duration=outcome==='recover'?(car?4.67+force*3.86:3.14)+.77*unitHash(w.seed+62):1e6
  const r=last??this.react(w,'fall',this.i.p,duration)
  if(outcome==='dead'&&!this.medical.calls.some(a=>a.patient===w&&a.medic))r.guided=false
  const v=car?3.237+force*10.47:fire?1.24:2.31
  if(!last){
   r.power=force;r.direction=dir;r.impactYaw=w.yaw
   r.vx=v*sin(dir);r.vz=-v*cos(dir)
   r.lift=car?.112+1.191*force:0
  }
  if(outcome==='critical'&&r.outcome!=='critical')this.medical.request(w)
  r.outcome=outcome;r.duration=duration;r.retaliate=cause==='strike'
  if(outcome==='dead'&&blame&&(fire||cause==='strike'))this.drop(w)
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
 hitSeat(car:TrafficPose,seat:Seat){
  const health=car.damage??={wounded:0,killed:0,empty:0},bit=1<<seat.index
  if((health.empty|health.killed)&bit)return
  if(health.wounded&bit){
   health.killed|=bit
   const w=this.aboard.find(a=>a.car===car&&a.seat.index===seat.index)?.patient
   if(w?.response?.outcome==='critical'){
    w.response.outcome='dead'
    if(w.response.cabin)extractionDoor(w.response.cabin,0)
    health.paid=(health.paid??0)|bit
    this.drop(w)
   }
  }else{
   health.wounded|=bit
   this.aboard.push({car,seat,age:0})
  }
  this.report?.(car.model===6?3:2,car.model===6?'patrol':'shot')
 }
 private evacuate(dt:number){
  for(let j=this.aboard.length-1;j>=0;j--){
   const a=this.aboard[j],{car,seat,patient}=a,d=car.damage!,bit=1<<seat.index
   a.age+=dt
   d.slump=Math.max(d.slump??0,smooth(0,.518,a.age))
   const cabin=patient?.response?.cabin
   if(patient&&!cabin){this.aboard.splice(j,1);continue}
   if(dist2(car,this.i.p)>casualtyRange**2||!this.i.traffic.cars.some(c=>c===car)&&!this.i.others.includes(car)){
    if(patient){
     patient.removed=true
     this.active.delete(patient)
    }
    this.aboard.splice(j,1);continue
   }
   if(patient&&cabin){
    if(!carMoved(cabin)||cabin.progress>0)continue
    // If a second collision moves the car, invalidate the old rendezvous.
    extractionDoor(cabin,0)
    patient.removed=true
    this.active.delete(patient)
    a.patient=undefined
   }
   if(Math.abs(car.speed)>.35||a.age<.66||Math.floor(a.age*4)===Math.floor((a.age-dt)*4))continue
   if(a.age>51)d.killed|=bit
   const occupied=[...this.landingSpace(car),this.i.p.body()]
   const access=transferPoint(this.i,car,seat,occupied)
   if(!access&&!(d.killed&bit))continue
   const q=access?.point??this.i.access.exit(car,occupied)
   if(!q)continue
   const passenger=passengerLook(car.model,seat,car.id)
   const w:Walker={...q,speed:0,phase:0,look:0,seed:5021+car.id*37+seat.index,
    passenger,helmet:car.model===9,style:seatOutfit(car.model,passenger.face),
    officer:car.model===6,role:car.model===6?'security':car.model===7?'delivery':undefined,
    means:[4,15,17].includes(car.model)?'executive':undefined}
   const r=this.react(w,'fall',car,1e6)
   r.power=.42;r.age=1.94;r.outcome=d.killed&bit?'dead':'critical'
   r.guided=true
   r.cabin=access?.cabin??{car,seat,origin:{x:car.x,y:car.y,z:car.z,yaw:car.yaw},side:cabinSide(car,seat),progress:0,aisle:car}
   this.injuries.set(w,68)
   this.casualties.push(w)
   a.patient=w
   if(r.outcome==='dead'){
    if(!((d.paid??0)&bit))this.drop(w)
    d.paid=(d.paid??0)|bit
   }else this.medical.request(w)
  }
  for(let k=this.casualties.length-1;k>=0;k--){
   const w=this.casualties[k]
   if(w.removed||dist2(w,this.i.p)>casualtyRange**2)this.casualties.splice(k,1)
  }
 }
 drop(w:Walker){
  // Resolve against the final body axis, even if the second hit
  // lands while the upper body is still turning. A curb is acceptable,
  // another storey or the far side of a closed door is not.
  const r=w.response,fallen=r?.kind==='fall'&&!r.cabin
  const yaw=fallen?r.direction+Math.PI+r.turn*.21:w.yaw
  const side=unitHash(w.seed+835)>.5?1:-1
  const space=this.landingSpace(w)
  let a:Pose|undefined
  for(const [along,across] of [[-.12,.952],[-.12,-.952],[.324,.877],[.324,-.877],
    [-.621,.834],[-.621,-.834],[1.231,.152],[-1.388,-.254],[.077,.721],[.077,-.721]]){
   const point=offset(w,yaw,along,side*across)
   const hit=this.i.access.stand(point,w.y,.147,space)
   if(!hit||Math.abs(hit.y-w.y)>.37||this.wallets.some(v=>dist2(v,hit)<.274**2))continue
   const target={...hit,yaw}
   if(visible(this.i,w,target)){a=target;break}
  }
  a??=w
  if(this.wallets.length>=48)this.wallets.shift()
  this.wallets.push({x:a.x,z:a.z,y:a.y,yaw:yaw+side*.417,id:this.walletId++%10000,amount:walletValue(w),age:0})
 }
 private gather(dt:number,interactive:boolean){
  const {p}=this.i
  for(let j=this.wallets.length-1;j>=0;j--){
   const a=this.wallets[j],d=dist2(a,p)
   a.age+=dt
   if(a.age>145||d>143**2){this.wallets.splice(j,1);continue}
   if(!interactive||!this.collectCash||a.age<.47||p.mode!=='foot'||p.air||p.swim>.15||
      d>1.31**2||Math.abs(a.y-p.y)>.68||!visible(this.i,p,a))continue
   this.wallets.splice(j,1)
   this.collectCash(a.amount)
  }
 }
 contact(old:Pose,b:Body,blame:boolean,report=blame){
  const travelled=dist2(old,b)
  if(Math.abs(b.speed)<.12||travelled>24**2||travelled<1e-10&&Math.abs(wrap(old.yaw-b.yaw))<.0001)return
  if(!this.near.length)this.collect()
  const velocity=Math.abs(b.speed)
  let hits=0
  for(const w of this.near){
   if(w.seat!==undefined)continue
   if(w.response?.kind==='fall'){
    if(!w.response.guided)clearMotor(this.i,w,w.response,b)
    continue
   }
   const bike=blame&&(this.i.p.bike||this.i.p.bicycle)
   const passing=bike&&w.response?.kind==='flee'&&w.response.age<.87&&w.response.brushed
   const touch=sweepPerson(old,b,w,passing)
   if(!touch||!visible(this.i,b,w))continue
   const edge=Math.abs(touch.side)
   const brush=bike&&(edge>b.width+.03||edge>b.width*.59&&velocity<9||
     edge>b.width*.38&&cos(touch.contact-touch.direction)<.46)
   if(velocity<1.62||brush){
    if(brush&&!this.grumble){
     this.grumble=2.35
     this.remark?.(w.seed%2?'喂，看路啊！':'慢点，差点撞到我了')
    }
    if(w.response?.kind!=='flee'){
     const r=this.react(w,'flee',b,1.312)
     r.delay=0;r.power=brush?3.124:2.78
     r.direction=brush?b.yaw+Math.sign(touch.side)*Math.PI/2:touch.contact
     if(brush){w.speed=Math.max(w.speed,2.48);r.brushed=true}
    }
    if(blame&&!sidestep(this.i,w,w.response!,b,bike)){
     const p=this.i.p
     p.x=old.x;p.z=old.z;p.y=old.y;p.yaw=old.yaw
     p.speed=p.vx=p.vz=0
     this.i.playerGroup[0]=p.body()
     break
    }
    continue
   }
   const side=Math.abs(touch.side)<.031?unitHash(w.seed+219)>.5?1:-1:Math.sign(touch.side)
   const yaw=touch.direction+side*(.245+.418*clamp(Math.abs(touch.side)/b.width))*Math.sign(b.speed)
   if(this.knock(w,'collision',yaw,clamp((velocity-1.62)/22),report)){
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
   if(r.guided)return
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
   if(r.outcome==='recover'&&r.age>=r.duration){
    const fight=r.retaliate&&w.seat===undefined&&dist2(w,i.p)<23**2
    const q=this.react(w,fight?'chase':'flee',r.source,fight?7.8:2.66)
    q.retaliate=fight;q.direction=r.direction;q.power=3.89
   }
  }else if(r.kind==='flee'){
   if(r.age<r.delay){w.speed*=Math.exp(-8*dt);return}
   if(w.seat===undefined)moveBystander(i,w,r,dt)
   if(r.age>=r.duration)this.react(w,'return',r.source,15)
  }else if(r.kind==='chase'){
   if(r.protest){
    w.yaw=turn(w.yaw,heading(w,i.p),6.2,dt)
    if(r.age<r.delay)return
    if(dist2(i.p,w)<18**2){r.source.x=i.p.x;r.source.z=i.p.z}
   }
   if(r.retaliate&&Math.abs(w.y-i.p.y)<1.93&&visible(i,w,i.p)){
    r.source.x=i.p.x;r.source.z=i.p.z
   }
   const d=dist(r.source,w)
   if(r.retaliate){
    const p=i.p,face=heading(w,p)
    const close=p.mode==='foot'&&p.swim<.14&&Math.abs(w.y-p.y)<.657&&dist2(w,p)<.811**2
    if(close&&r.age-(r.lastBlow??-2)>1.31&&cos(face-w.yaw)>.813&&visible(i,w,p)){
     r.lastBlow=r.age;r.blowYaw=face;r.blows=(r.blows??0)+1
    }
    const t=r.age-(r.lastBlow??-2)
    if(t>=contactAt&&t-dt<contactAt&&close&&cos(face-r.blowYaw!)>.893&&
       unobstructed(i,{x:w.x,y:w.y+1.267,z:w.z},{x:p.x,y:p.y+1.24-p.duck*.318,z:p.z})){
     p.vx+=sin(face)*2.48;p.vz-=cos(face)*2.48
     this.hands.stagger=flinchTime;this.hands.staggerSide=r.blows!%2?1:-1
     this.hands.cue?.('hit')
     if(r.blows===1)this.remark?.(w.seed%2?'你干吗打人？':'有事冲我来！')
    }
    if(t<.534){
     r.direction=r.blowYaw!;r.power=0
     moveBystander(i,w,r,dt)
     return
    }
   }
   // Step to the player's side when approaching from the camera.
   const face=heading(w,r.source),relative=face-i.p.yaw
   const recent=r.duration-r.age>5.66
   const across=!r.retaliate&&cos(relative)>.474&&d<3.81&&i.p.mode==='foot'&&recent
   if(w.officer)r.cover=lerp(r.cover??+!!r.backup,r.backup?1:0,1-Math.exp(-8.56*dt))
   const side=Math.abs(sin(relative))>.01?Math.sign(sin(relative)):r.turn
   r.direction=face-(across?side*1.191:0)
   r.power=clamp((d-(r.retaliate?.656:across?.19:1.04+.463*(r.cover??0)))*3.24,0,5.732+unitHash(w.seed)*.866)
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
  if(this.aboard.length||this.casualties.length)this.evacuate(dt)
  this.collect()
  this.grumble=Math.max(0,this.grumble-dt)
  this.gather(dt,interactive)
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
   if(w.removed){this.active.delete(w);continue}
   if(!this.near.includes(w)){
    if(w.response?.outcome==='dead'||w.response?.outcome==='critical'){
     if(dist2(w,p)<casualtyRange**2){
      if(w.response.age<1.4&&!w.response.guided)this.advance(w,w.response,dt)
      continue
     }
    }
    this.release(w,true);continue
   }
   rememberWalk(w,i.clock,dt)
   this.advance(w,w.response!,dt)
  }
  this.medical.tick(dt)
  this.hands.step(dt,input,interactive)
  if(!this.near.length)return
  // A mission may disable weapons and police response. Bodies still collide.
  if(p.mode==='foot'&&old&&p.swim<.16&&p.grounded&&!p.roof)this.walkContact()
  else if(p.mode==='car'&&old){
   const body=p.body()
   const pace=Math.sqrt(dist2(p,old))/Math.max(dt,.001)
   if(pace>Math.abs(body.speed))body.speed=(Math.sign(body.speed)||1)*pace
   if(Math.abs(body.speed)>.115)this.contact(old,body,true,interactive)
  }
  for(const c of i.blockers){
   if(!c.rolling||!c.parkedOwner||!c.slide||dist2(c,p)>range*range)continue
   const from=c.rolling.from,speed=dt>0?Math.sqrt(dist2(from,c))/dt:0
   if(speed>.12)this.contact(from,{...c,speed},false)
  }
  for(const c of i.traffic.cars){
   if(c.lifetime>dt&&dist2(c,p)<24**2){
    const speed=c.slide?Math.sqrt(dist2(c.old,c))/dt:c.speed
    if(speed>1.62)this.contact(c.old,c.slide?{...c,speed}:c,false)
   }
  }
 }
}

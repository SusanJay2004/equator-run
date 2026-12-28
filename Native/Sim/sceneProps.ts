import {BayPoints,LightStream} from './luminary'
import {pinStreet} from './club'
import {Wildlife} from './wildlife'
import type {Beast} from '../../src/habitats'
import {renderExpress} from './expressModels'
import {Prop,type Fixture} from './setPieces'
import {cos,sin,heading,dist,offset,smooth,lerp,type P} from '../../src/math'
import {roof105} from '../../src/sg/venues/terrace'
import type {Driver} from './driver'
import type {Walker} from '../../src/sg/parade'
import {AirRescue,Strait} from '../../src/sg/life/strait'
import {Bus} from '../../src/sg/life/service'
import {Race} from '../../src/sg/life/race'
import {NightCab} from '../../src/sg/life/nightCab'
import {Flyover} from '../../src/sg/life/flyover'
import {WestPort} from '../../src/sg/life/yard'
import {berthPoint,paving,exhibitsAt} from '../../src/sg/tuasPlan'

const degrees=180/Math.PI
type Pin=P&{y?:number,yaw?:number}
type Cable=Pin&{y:number}
const round=(d:number)=>Math.round(100*d)/100
const sea=-1.37
export class SceneProps {
 private readonly nature=new Wildlife()
 readonly lights=new LightStream()
 readonly show=new BayPoints(this.lights)
 readonly animals:Beast[]=[]
 readonly wakes:number[]=[]
 readonly lamps:number[]=[]
 lamp(key:number,p:P,y:number,colour:number,lumens:number,radius:number,size=.24){
  if(this.lamps.length>=8*54)return
  this.lamps.push(key,-p.z*100,p.x*100,y*100,colour,lumens,radius*100,size*100)
 }
 readonly occupants:Walker[]=[]
 readonly pieces:number[]=[]
 readonly fan:number[]=[]
 private cast=new Map<number,Walker>()
 actor(seed:number,p:P,y:number,yaw:number,seat?:number,look=0,role?:Walker['role']){
  let w=this.cast.get(seed)
  if(!w){w={seed,phase:0,speed:0,x:0,y:0,z:0,yaw:0,look:0};this.cast.set(seed,w)}
  w.x=p.x;w.y=y;w.z=p.z;w.yaw=yaw;w.look=look;w.seat=seat;w.role=role
  w.speed=w.phase=0
  this.occupants.push(w)
  return w
 }
 put(key:number,id:number,p:P,y:number,yaw=0,pitch=0,roll=0,width=1,height=1,length=1,flags=0){
  if(this.pieces.length>=12*610)return
  this.pieces.push(key,id,round(-p.z*100),round(p.x*100),round(y*100),round(yaw*degrees),round(pitch*degrees),
    round(roll*degrees),length,width,height,flags)
 }
 private road(key:number,p:Pin,g:Driver,style:Fixture,scale=1){
  const {pavement}=g.i
  const yaw=p.yaw??0
  const floor=p.y??pavement.at(p.x,p.z,g.i.p.y,2.33,6.)
  const h=(q:P)=>pavement.at(q.x,q.z,floor,.81,1.1)
  const pitch=Math.atan((h(offset(p,yaw,1.1))-h(offset(p,yaw,-1.1)))/2.2)
  const roll=Math.atan((h(offset(p,yaw,0,-.85))-h(offset(p,yaw,0,.85)))/1.7)
  this.put(key,style,p,floor+.046,yaw,Math.abs(pitch)<.246?pitch:0,Math.abs(roll)<.22?roll:0,scale,1,scale,1)
 }
 private navigation(g:Driver){
  const {i,nav}=g,{p}=i,r=g.shifts.run
  const goal:Pin|undefined=nav.goal
  if(!goal)return
  const d=dist(p,goal)
  if(d<153&&!(r instanceof Strait)&&!(r instanceof Flyover)){
   if(r instanceof NightCab||r instanceof Bus){
    this.road(3,goal,g,Prop.bay)
   }else if(p.mode==='foot'||p.mode==='car'){
    this.road(3,goal,g,Prop.destination,p.mode==='foot'?1.574:3.93)
   }
  }
  if(p.mode==='boat'||p.mode==='heli'||r instanceof Flyover)return
  const path=nav.final?undefined:nav.route?.path
  if(!path||path.length<=nav.index+1)return
  const stride=p.mode==='foot'?4.41:11.71
  let s=stride*.82,n=0,from=nav.snap
  // Lay dashes along path chainage, including the last short link in a turn.
  for(let j=nav.index+1;j<path.length&&n<9;j++){
   const end=path[j],len=dist(from,end)
   if(len<.001){from=end;continue}
   while(s<len&&n<9){
    const f=s/len
    const q={x:lerp(from.x,end.x,f),z:lerp(from.z,end.z,f),yaw:heading(from,end)}
    if(dist(p,q)<125&&dist(p,q)>1.27)this.road(9+n,q,g,r instanceof NightCab?Prop.orange:Prop.chevron,p.mode==='foot'?.517:.916)
    n++;s+=stride
   }
   s-=len;from=end
  }
 }
 private hoist(r:AirRescue,t:number){
  const {rig,p}=r
  for(let j=0;j<2;j++){
   const a=r.stops[j]
   if(dist(p,a)>1700)continue
   const y=sea+.117+.173*sin(1.365*t+j*4.91),yaw=(a.yaw||0)+.067*sin(.209*t)
   this.put(117+j,Prop.raft,a,y,yaw,.057*sin(1.92*t),.081*cos(1.46*t))
   if(j>rig.saved||j===rig.saved&&!rig.attached)this.actor(9009+j*17,offset(a,yaw,-.433,.225),y+.127,yaw,.281,0,'delivery')
  }
  if(rig.active&&rig.fraction>.016&&!rig.home){
   const h=rig.hook,a=offset(h,p.yaw,0,(1-rig.fraction)*1.52)
   this.put(129,Prop.basket,a,h.y,p.yaw-.1*sin(.86*t),-rig.swing.z*.099,rig.swing.x*.099)
   if(rig.attached)this.actor(9009+17*rig.saved,a,h.y+.032,p.yaw,.088,0,'delivery')
   const anchor: Cable={...offset(p,p.yaw,0,1.546),y:p.y+.669}
   const rise=anchor.y-h.y-2.21,flat=dist(anchor,a)
   if(rise>1.07)this.put(130,Prop.cable,{x:(a.x+anchor.x)/2,z:(a.z+anchor.z)/2},anchor.y-rise/2,
    heading(anchor,a),Math.atan2(flat,rise),0,1,Math.hypot(rise,flat),1)
  }
 }

 frame(g:Driver,stage=false){
  const {i}=g,r=g.shifts.run,p=i.p,t=i.clock
  this.animals.length=this.occupants.length=this.pieces.length=this.fan.length=this.wakes.length=this.lamps.length=0
  this.lights.clear()
  if(stage||g.room)return
  if(!g.tour?.studio&&(p.x-roof105.x)**2+(p.z-roof105.z)**2<1110**2)this.put(36111,294,roof105,roof105.y)
  this.nature.collect(g,this,g.tour?.wildlife)
  renderExpress(this,g)
  if(g.tour){g.tour.props(this);return}
  this.show.paint(g)
  pinStreet(g,this)
  this.navigation(g)
  if(!r)return
  if(r instanceof Race){
   for(let j=r.gate;j<Math.min(r.gate+3,r.stops.length);j++){
    const q=r.stops[j]
    if(dist(q,p)>482.)continue
    const dir=j===0?heading(r.start,q):heading(r.stops[j-1],q)
    this.put(30+j,j===r.stops.length-1?Prop.final:Prop.gate,q,q.y??i.pavement.at(q.x,q.z),q.yaw??dir,0,0,1.255)
   }
  }else if(r instanceof Flyover){
   r.round.ramps.forEach((ramp,j)=>{
    if(dist(p,ramp)<515)this.put(90+j,Prop.launch,ramp,ramp.y,ramp.yaw)
   })
   r.round.gates.forEach((q,j)=>{
    if(dist(p,q)>466||j+2<r.round.index)return
    const style=q.type==='soar'?Prop.soar:q.type==='finish'?Prop.final:
     q.type==='lean'||q.type==='launch'?Prop.parkway:Prop.gate
    this.put(40+j,style,q,q.y,q.yaw,0,0,(q.r+.46)*.2,q.type==='soar'?2.21:1)
   })
  }else if(r instanceof Strait){
   for(let j=0;j<r.stops.length;j++){
    const q=r.stops[j]
    if(dist(p,q)>880.)continue
    for(const s of [-1,1]){
     const u=offset(q,q.yaw,0,s*q.radius),v=t*1.52+j*3.73+s*1.805
     this.put(41+j*2+(s>0?1:0),s===1?Prop.buoyR:Prop.buoyL,u,sea+.156*sin(v),q.yaw,.068*sin(v*.932),.064*cos(v*.77))
    }
   }
   for(const [j,v] of r.rivals.entries()){
    const q=v.body
    this.actor(4252+j*532,offset(q,q.yaw,.443,.521),q.y+1.175,q.yaw,.456)
   }
  }else if(r instanceof AirRescue)this.hoist(r,t)
  else if(r instanceof NightCab){
   const q=r.trip.passenger(p)
   if(dist(p,q)<145&&!(q.seat>.94&&i.follow.hide)){
    const dy=i.pavement.at(q.x,q.z,q.y,.52),k=q.fold
    const y=!q.seat&&Math.abs(dy-q.y)<.62?lerp(dy,q.y,k):q.y
    const pos=offset(q,p.yaw,-.076*smooth(.67,1,q.seat),.159*q.reach*(1-k)*(1-r.trip.door))
    const a=this.actor(360072+r.trip.n,pos,y+(.288+p.heave)*k,q.yaw,k>.54?.47:undefined,q.gaze)
    a.speed=q.speed;a.phase=q.step
    a.style=r.trip.n+3
   }
  }else if(r instanceof WestPort&&!r.moving){
   for(const [j,v] of r.yard.guards.entries()){
    const a=berthPoint(v)
    if(dist(p,a)>201.)continue
    this.put(180+j,Prop.scanner,a,v.y+paving+.063,v.yaw,-.032+.041*sin(t*3+j),v.stun?.627*sin(t*7.71):.073*cos(v.progress*.38))
    if(!v.stun){
     const points=r.yard.fan(v,21).map(berthPoint)
     for(const q of points)this.fan.push(round(-a.z*100),round(a.x*100),round(100*(v.y+paving)),round(-100*q.z),round(100*q.x),10)
    }
   }
   if(r.gate<exhibitsAt.length)this.put(160,Prop.evidence,exhibitsAt[r.gate],paving)
  }
 }
}
